/**
 * Restored main-branch styled 建立人设 studio page.
 *
 * Single-column workspace fusing five curated persona cards, the live editable
 * persona draft/profile, an inline history timeline and a local AI skill area.
 * The working draft is autosaved through the host-injected `useStudioHistory`
 * storage, AI skills go through `context.execution.submit`, and candidates only
 * reach editable modules after explicit adoption. Nothing here writes the
 * knowledge base, MyBrain or a formal profile.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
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
  StudioCloseButton,
  StudioDataTable,
  StudioFormField,
  StudioSection,
  StudioSteps,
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
  RestoredSelect,
  RestoredTopbarButton,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import type {
  MemoryAttemptKeys,
  MemoryEntityCandidate,
  MemoryProposalSummary,
  ModuleDrafts,
  ModuleId,
  ModuleValues,
  PackagingId,
  PersonaAiCandidate,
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
  ACCOUNT_GOALS,
  ADVANCED_STEPS,
  ADVANTAGE_FIELDS,
  AUDIENCE_FIELDS,
  INTRO_FIELD_LABELS,
  INTRO_GROUPS,
  INTRO_SOURCE_FROM_USER,
  INTRO_SOURCE_SUGGESTED,
  INTRO_TEXT_MAX,
  MODULE_DEFS,
  MODULE_VALUE_MAX,
  PACKAGING_IDS,
  PACKAGING_FIELDS,
  PACKAGING_LABELS,
  PAID_STATUS_OPTIONS,
  PERSONA_MEMORY_ENTITY_NAME_MAX,
  PERSONA_PROPOSAL_BODY_MAX,
  PERSONA_PROPOSAL_TITLE_MAX,
  POSITIONING_IDS,
  POSITIONING_FIELDS,
  POSITIONING_LABELS,
  PROFILE_TEXT_MAX,
  REDLINE_FIELDS,
  SIMPLE_STEPS,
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
import { parsePersonaSkillCandidates } from './persona/candidates.ts'
import {
  buildPersonaArchiveMarkdown,
  composeModuleMarkdown,
  moduleTitle,
  moduleValuesText,
  personaArchiveDefaultName,
  personaCardProgress,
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
import { IconArrowRight, IconChevronDown, IconPlus, IconSparkles } from './persona/components/icons.tsx'
import { FieldShell } from './persona/components/fields.tsx'
import { ReferenceBlock } from './persona/components/reference-blocks.tsx'
import type { PreviewField } from './persona/components/PersonaPreviewCard.tsx'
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

function isTabKey(event: ReactKeyboardEvent<HTMLElement>): boolean {
  return event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End'
}

function handleTabKeys<T extends string>(
  event: ReactKeyboardEvent<HTMLElement>,
  values: readonly T[],
  current: T,
  onSelect: (value: T) => void,
): void {
  if (!isTabKey(event)) return
  event.preventDefault()
  const index = Math.max(0, values.indexOf(current))
  let next = index
  if (event.key === 'ArrowLeft') next = (index - 1 + values.length) % values.length
  else if (event.key === 'ArrowRight') next = (index + 1) % values.length
  else if (event.key === 'Home') next = 0
  else next = values.length - 1
  onSelect(values[next])
  const list = event.currentTarget.closest('[role="tablist"]')
  const buttons = list?.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])')
  const target = buttons?.[next]
  if (target && typeof target.focus === 'function') target.focus()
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
  const [simpleStep, setSimpleStep] = useState(0)
  const [advancedStep, setAdvancedStep] = useState(0)
  const [injectOn, setInjectOn] = useState(false)
  const [previewCollapsed, setPreviewCollapsed] = useState(false)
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
  const [chatOpen, setChatOpen] = useState(false)
  const [personaRefId, setPersonaRefId] = useState<string>(() => initPersonaRef(context))
  const [productRefId, setProductRefId] = useState<string>(() => initProductRef(context))
  const [materialIds, setMaterialIds] = useState<string[]>(() => initMaterialIds(context))

  const [selectedPositioning, setSelectedPositioning] = useState<PositioningId | ''>('')
  const [selectedPackaging, setSelectedPackaging] = useState<PackagingId | ''>('')

  const [moduleValues, setModuleValues] = useState<ModuleValues>(() => emptyModuleValues())
  const [editingModule, setEditingModule] = useState<ModuleId | null>(null)
  const [globalEditing, setGlobalEditing] = useState(false)
  const [moduleDrafts, setModuleDrafts] = useState<ModuleDrafts>({})
  const moduleDraftsRef = useRef(moduleDrafts)
  moduleDraftsRef.current = moduleDrafts
  const [activeSection, setActiveSection] = useState<ModuleId>('advantages')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [alert, setAlert] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [aiState, setAiState] = useState<PersonaAiState>('idle')
  const [aiMessage, setAiMessage] = useState('')
  const [aiCandidates, setAiCandidates] = useState<PersonaAiCandidate[]>([])
  const [composing, setComposing] = useState(false)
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
  const memoryAttemptRef = useRef<MemoryAttemptKeys | null>(null)
  const mountedRef = useRef(true)
  const catalogRequestRef = useRef(0)
  const actionsRef = useRef(actions)
  actionsRef.current = actions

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
    candidates: aiCandidates,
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
    aiCandidates,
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
    setAiCandidates(next.candidates)
    setKnowledgeDoc(next.knowledgeDoc ?? null)
    setDocumentDraft(next.documentDraft ?? null)
    setMemoryReceipt(next.memoryProposal ?? null)
    setIntroText(next.intro ?? '')
    setIntroConfirmed(next.introConfirmed ? [...next.introConfirmed] : Array(12).fill(false))
    setIntroSource(next.introSource ? [...next.introSource] : Array(12).fill(''))
    setModuleDrafts({})
    setEditingModule(null)
    setGlobalEditing(false)
    setAiState(next.candidates.length > 0 ? 'completed' : 'idle')
    setAiMessage(next.candidates.length > 0 ? `已恢复 ${next.candidates.length} 条候选建议；尚未写入模块，请确认后采用。` : '')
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
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const simplePanelId = `${uid}-work-panel`
  const historyPanelId = `${uid}-history-panel`
  const personas = context?.personas ?? []
  const products = context?.products ?? []
  const materials = context?.materials ?? []
  const personaRef = findRef(personas, personaRefId)
  const productRef = findRef(products, productRefId)
  const selectedMaterialCount = materialIds.filter((id) => materials.some((ref) => ref.id === id)).length
  const isDefaultRef = Boolean(personaRef && context?.defaultPersonaId === personaRef.id)
  const canHandoff = Boolean(actions?.bringToConversation)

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
      setChatOpen(false)
      notify(actions, `已把模板「${template.title}」复制为新的本地角色草稿；知识库原模板未修改。编辑后请通过「更多」保存到知识库，归档回读成功后才成为正式角色。`, 'ok')
    } catch (error) {
      notify(actions, error instanceof Error && error.message ? error.message : '复制模板失败，请稍后重试。', 'error')
    } finally {
      if (mountedRef.current) setPersonaActionBusy(false)
    }
  }

  function updateField<K extends keyof PersonaProfile>(key: K, value: PersonaProfile[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
    if (errors[key as string]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key as string]
        return next
      })
    }
    if (handoffState === 'done' || handoffState === 'error') setHandoffState('idle')
  }

  function selectPersonaRef(id: string) {
    setPersonaRefId(id)
    const ref = findRef(personas, id)
    if (ref && !draft.publicName.trim()) updateField('publicName', ref.label)
  }

  function toggleMaterial(id: string) {
    setMaterialIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  function goToStep(step: number) {
    if (mode === 'simple') {
      if (step > simpleStep) {
        const nextErrors: Record<string, string> = {}
        if (simpleStep === 0) {
          if (!draft.industry.trim()) nextErrors.industry = '请填写所属行业'
          if (!draft.role.trim()) nextErrors.role = '请填写职业身份'
        }
        if (simpleStep === 1) {
          if (!draft.primaryBusiness.trim()) nextErrors.primaryBusiness = '请填写主要业务'
          if (!draft.targetClients.trim()) nextErrors.targetClients = '请填写目标客户'
        }
        if (Object.keys(nextErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...nextErrors }))
          return
        }
      }
      setSimpleStep(Math.min(Math.max(step, 0), SIMPLE_STEPS.length - 1))
      return
    }
    setAdvancedStep(Math.min(Math.max(step, 0), ADVANCED_STEPS.length - 1))
  }

  function hasDraftContent(): boolean {
    if (documentDraft?.content.trim()) return true
    return Object.entries(draft).some(([key, value]) => {
      if (key === 'accountGoals') return Array.isArray(value) && value.length > 0
      if (typeof value === 'boolean') return value
      return typeof value === 'string' && value.trim().length > 0
    })
  }

  function buildHandoffText(): string {
    const modeLabel = mode === 'simple' ? '简易版' : '高级版'
    const selectedItems: string[] = []
    if (personaRef) selectedItems.push(`人设：${formatRef(personaRef)}`)
    if (productRef) selectedItems.push(`产品：${formatRef(productRef)}`)
    const selectedMaterials = materials.filter((ref) => materialIds.includes(ref.id))
    if (selectedMaterials.length > 0) {
      selectedItems.push(`资料：${selectedMaterials.map((ref) => formatRef(ref)).join('；')}`)
    }
    const lines: string[] = [
      '【人设账号卡 · 创作草稿交接】',
      `填写模式：${modeLabel}`,
      `人设草稿引用：${injectOn ? '本次请求附带本页草稿/所选人设作为上下文（不是长期记忆注入）' : '未附带本页草稿引用'}`,
      `当前阶段：${phase === 'questionnaire' ? '问卷' : phase === 'select' ? '选方案' : '档案结构预览'}`,
    ]
    if (selectedItems.length > 0) {
      lines.push('引用资料：', ...selectedItems.map((item) => `- ${item}`))
    } else {
      lines.push('引用资料：无（仅使用本页手写内容）')
    }
    if (selectedPositioning || selectedPackaging) {
      lines.push(
        `意向组合：${selectedPositioning ? `方案 ${selectedPositioning} · ${POSITIONING_LABELS[selectedPositioning]}` : '未选定位'} / ${
          selectedPackaging ? PACKAGING_LABELS[selectedPackaging] : '未选包装'
        }`,
      )
    }
    lines.push('', '—— 已填写内容 ——')
    for (const [label, value] of profilePairs(draft)) {
      if (value.trim()) lines.push(`- ${label}：${value.trim()}`)
    }
    return lines.join('\n')
  }

  async function handleHandoff() {
    if (!hasDraftContent()) {
      const message = '请至少填写一项资料后再带到 AI 对话。'
      setAlert(message)
      notify(actions, message, 'error')
      return
    }
    if (!actions?.bringToConversation) {
      setAlert('当前宿主未接入「带到 AI 对话」。')
      return
    }
    setAlert('')
    setHandoffState('sending')
    const selectedItemIds: string[] = []
    if (personaRef) selectedItemIds.push(personaRef.id)
    if (productRef) selectedItemIds.push(productRef.id)
    for (const ref of materials) if (materialIds.includes(ref.id)) selectedItemIds.push(ref.id)
    const ok = await handoffDraft(actions, {
      pageId: 'persona',
      methodId: mode === 'simple' ? 'persona-simple' : 'persona-questionnaire',
      title: '人设账号卡',
      draftText: buildHandoffText(),
      context,
      selectedItemIds,
      mode: 'generate',
    })
    if (ok) {
      setHandoffState('done')
      notify(actions, '已将草稿带到 AI 对话，请在官方会话中确认发送。', 'ok')
    } else {
      setHandoffState('error')
      setAlert('带入 AI 对话失败，请稍后重试。')
      notify(actions, '带入 AI 对话失败，请稍后重试。', 'error')
    }
  }

  /**
   * Calls the real registered `persona:build` (简易版) / `persona:profile`
   * (档案版) Skills through the host execution adapter and turns the returned
   * conversation/draft content into structured candidates for explicit adoption.
   */
  async function runPersonaSkill(kind: 'build' | 'profile') {
    if (aiState === 'running') return
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      const message = adapter?.status().reason || '当前宿主未提供可用的 AI 执行入口；可继续在右侧官方会话中对话补全。'
      setAlert(message)
      notify(actions, message, 'warning')
      return
    }
    const isBuild = kind === 'build'
    const actionId = isBuild ? 'persona:build' : 'persona:profile'
    const goalLabel = isBuild ? '简易版人设结构化补全' : '档案版人设结构化补全'
    const title = personaTitleOf(snapshot)
    const platform = draft.platforms.trim() || context?.prefill?.platform || '通用'
    const filledProfile = Object.fromEntries(
      profilePairs(draft).filter(([, value]) => value.trim()).map(([label, value]) => [label, value.trim()]),
    )
    const params: Record<string, string> = {
      mode: isBuild ? 'simple' : 'advanced',
      profile: JSON.stringify(filledProfile),
      modules: moduleValuesText(moduleValues),
      guidance: '结合右侧人设助手对话内容与当前草稿，补全结构化人设字段；只返回候选，不自动写入正式档案或知识库。',
      ...(selectedPositioning ? { selectedPositioning } : {}),
      ...(selectedPackaging ? { selectedPackaging } : {}),
    }
    const executionForm: StudioFormState = {
      topic: title,
      productRefId: productRef?.id ?? '',
      productText: productRef ? formatRef(productRef) : '',
      personaRefId: personaRef?.id ?? '',
      personaText: personaRef ? formatRef(personaRef) : '',
      goal: goalLabel,
      platform,
      params,
    }
    const selectedMaterials = materials.filter((ref) => materialIds.includes(ref.id))
    const input: StudioExecutionInput = {
      pageId: 'persona',
      actionId,
      methodId: isBuild ? 'persona-simple' : 'persona-questionnaire',
      mode: 'generate',
      form: executionForm,
      product: productRef ?? null,
      persona: personaRef ?? null,
      ...(selectedMaterials.length > 0 ? { materials: selectedMaterials } : {}),
      goal: isBuild ? 'build-persona' : 'profile-persona',
      goalLabel,
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    const controller = new AbortController()
    abortRef.current = controller
    setAiState('running')
    setAiMessage(`正在通过「${actionId}」把人设对话与草稿整理为结构化候选字段…`)
    setAlert('')
    setHandoffState('idle')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次执行；现有草稿与候选保持不变。')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        setAiState('pending')
        setAiMessage(outcome.message || outcome.error || '官方会话仍在处理中，请查看右侧人设助手对话；当前模块未被修改。')
        notify(actions, '官方执行尚未完成回填，请查看右侧人设助手对话；当前模块未被修改。', 'info')
        return
      }
      if (outcome.status === 'cancelled') {
        setAiState('cancelled')
        setAiMessage(outcome.message || outcome.error || '本次执行已取消；现有草稿未改变。')
        return
      }
      if (outcome.status !== 'completed') {
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        const message = failed
          ? `${goalLabel}失败：${outcome.error || outcome.message || '请查看右侧会话。'}`
          : (outcome.message || outcome.error || '官方执行尚未完成回填，请查看右侧会话。')
        setAiState('error')
        setAiMessage(message)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      const parsed = parsePersonaSkillCandidates(outcome)
      if (parsed.length === 0) {
        const message = '官方会话已完成，但没有可解析的人设字段建议；现有模块与候选未改变。'
        setAiState('error')
        setAiMessage(message)
        notify(actions, message, 'error')
        return
      }
      const stamp = Date.now()
      const nextCandidates: PersonaAiCandidate[] = parsed.map((candidate, index) => ({
        id: `persona-skill-${stamp}-${index}`,
        moduleId: candidate.moduleId,
        field: candidate.field,
        text: candidate.text.slice(0, MODULE_VALUE_MAX),
        selected: true,
        note: goalLabel,
      }))
      setMode(isBuild ? 'simple' : 'advanced')
      setPhase(isBuild ? 'questionnaire' : 'profile')
      setAiCandidates(nextCandidates)
      const baseMessage = `${goalLabel}返回 ${nextCandidates.length} 条结构化候选；尚未写入模块，请逐项确认后点击「采用所选」。`
      setAiState('completed')
      setAiMessage(baseMessage)
      const aiSnapshot = normalizePersonaDraft({ ...snapshot, candidates: nextCandidates }, context)
      const saved = await historyRef.current.save(
        `${title} · ${goalLabel}候选`,
        aiSnapshot,
        `${nextCandidates.length} 条结构化候选人设字段（未写入模块）`,
        personaAiSourceOf(outcome),
      )
      const savedNote = saved
        ? (context?.studioStorage ? '候选版本已记入历史。' : '候选已暂记在当前页面历史（未连接业务存储）。')
        : '候选版本记入历史失败，当前候选仍保留在页面。'
      setAiMessage(`${baseMessage}${savedNote}`)
      notify(actions, `${baseMessage}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次执行；现有草稿与候选保持不变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setAiState('error')
        setAiMessage(`执行失败：${message}。现有模块未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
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
    const title = draft.publicName.trim() || draft.role.trim() || intro.slice(0, 40)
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
    const controller = new AbortController()
    abortRef.current = controller
    setAiState('running')
    setAiMessage('正在通过「persona:intro」根据你的一句话生成 12 项人设档案…')
    setAlert('')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次生成；现有人设档案保持不变。')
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
      const texts = (outcome.items ?? []).map((item) => (item.text ?? '').trim()).filter(Boolean)
      const raw = texts.length > 0 ? texts.join('\n') : (outcome.text ?? '')
      let generated: Record<string, unknown> | null = null
      try {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) generated = parsed as Record<string, unknown>
      } catch { /* 产物不是严格 JSON，不伪造字段 */ }
      if (!generated) {
        const message = '官方会话已返回，但不是可解析的 12 项人设 JSON；现有人设档案保持不变。'
        setAiState('error')
        setAiMessage(message)
        notify(actions, message, 'error')
        return
      }
      const patch: Partial<PersonaProfile> = {}
      const sources: string[] = []
      const confirmed: boolean[] = []
      for (const { label, key } of INTRO_GROUPS.flatMap((group) => group.fields)) {
        const value = typeof generated[label] === 'string'
          ? (generated[label] as string).trim().slice(0, PROFILE_TEXT_MAX)
          : ''
        ;(patch as Record<string, string>)[key] = value
        const isPending = !value || value.startsWith('待补充')
        sources.push(isPending ? INTRO_SOURCE_SUGGESTED : INTRO_SOURCE_FROM_USER)
        confirmed.push(false)
      }
      setDraft((previous) => ({ ...previous, ...patch }))
      setIntroSource(sources)
      setIntroConfirmed(confirmed)
      setIntroTab(0)
      const baseMessage = `已生成 12 项人设档案候选；请逐项核对并确认，采用前不会写入知识库或正式资料。`
      setAiState('completed')
      setAiMessage(baseMessage)
      const nextSnapshot = normalizePersonaDraft(
        { ...snapshot, ...patch, intro, introSource: sources, introConfirmed: confirmed },
        context,
      )
      const saved = await historyRef.current.save(
        `${title} · 一句话生成人设卡`,
        nextSnapshot,
        intro.slice(0, 160),
        personaAiSourceOf(outcome),
      )
      notify(actions, saved ? `${baseMessage}已记入历史。` : baseMessage, saved ? 'ok' : 'info')
    } catch (error) {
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

  async function runPersonaAi(kind: 'analyze' | 'rewrite', targetModule?: ModuleId) {
    if (aiState === 'running') return
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      const message = adapter?.status().reason || '当前宿主未提供可用的 AI 执行入口；可先手写模块或仅带到 AI 对话。'
      setAlert(message)
      notify(actions, message, 'warning')
      return
    }
    if (kind === 'analyze' && !hasDraftContent() && !moduleValuesText(moduleValues)) {
      const message = '请先填写至少一项人设资料后再让 AI 分析。'
      setAlert(message)
      notify(actions, message, 'warning')
      return
    }
    if (kind === 'rewrite' && !targetModule) return
    const targetDef = targetModule ? MODULE_DEFS.find((def) => def.id === targetModule) : undefined
    const sourceFields = targetDef ? (moduleDrafts[targetDef.id] ?? moduleValues[targetDef.id]) : {}
    const targets = targetDef
      ? targetDef.fields.filter(field => sourceFields[field]?.trim()).map(field => ({ moduleId: targetDef.id, field }))
      : MODULE_DEFS.map((def, index) => ({
          moduleId: def.id, field: ['可放大的竞争力', '核心客户', '一句话专业定位', '账号简介', '内容红线'][index]!,
        }))
    if (targets.length === 0 || globalEditing || (editingModule && editingModule !== targetModule)) {
      setAlert('请先填写并保存模块内容，再提交分析或改写。')
      return
    }
    const title = draft.publicName.trim() || draft.role.trim() || draft.industry.trim() || '人设账号卡草稿'
    const goal = kind === 'rewrite' ? 'rewrite-module' : 'analyze'
    const goalLabel = kind === 'rewrite' && targetDef
      ? `局部改写「${targetDef.title}」模块`
      : (mode === 'simple' ? '整理人设账号卡（简易版问卷）' : '整理人设账号卡（高级版问卷）')
    const platform = draft.platforms.trim() || context?.prefill?.platform || '通用'
    const filledProfile = Object.fromEntries(
      profilePairs(draft)
        .filter(([, value]) => value.trim())
        .map(([label, value]) => [label, value.trim()]),
    )
    const modulesText = moduleValuesText(moduleValues)
    const selectedMaterials = materials.filter((ref) => materialIds.includes(ref.id))
    const params: Record<string, string> = {
      mode,
      profile: JSON.stringify(filledProfile),
      modules: modulesText,
      ...(selectedPositioning ? { selectedPositioning } : {}),
      ...(selectedPackaging ? { selectedPackaging } : {}),
    }
    const personaText = personaRef ? formatRef(personaRef) : ''
    const executionForm: StudioFormState = {
      topic: title,
      productRefId: productRef?.id ?? '',
      productText: productRef ? formatRef(productRef) : '',
      personaRefId: personaRef?.id ?? '',
      personaText,
      goal: goalLabel,
      platform,
      params,
    }
    const input: StudioExecutionInput = {
      pageId: 'persona',
      actionId: kind === 'rewrite' ? 'persona:rewrite' : 'persona:generate',
      methodId: mode === 'simple' ? 'persona-simple' : 'persona-questionnaire',
      mode: kind === 'rewrite' ? 'rewrite' : 'generate',
      form: executionForm,
      product: productRef ?? null,
      persona: personaRef ?? null,
      ...(selectedMaterials.length > 0 ? { materials: selectedMaterials } : {}),
      goal,
      goalLabel,
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
      ...(kind === 'rewrite' && targetModule
        ? {
            targetItemId: targetModule,
            targetText: JSON.stringify(Object.fromEntries(targets.map(({field}) => [field, sourceFields[field]]))),
          }
        : {}),
    }
    const controller = new AbortController()
    abortRef.current = controller
    setAiState('running')
    setAiMessage(
      kind === 'rewrite' && targetDef
        ? `正在改写「${targetDef.title}」模块，结果只进入候选区…`
        : '正在创建官方会话并分析人设资料，结果只进入候选区…',
    )
    setAlert('')
    setHandoffState('idle')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次执行；现有草稿与候选保持不变。')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        const message = outcome.message || outcome.error || '官方会话仍在处理中，尚未回填；请查看右侧会话。'
        setAiState('pending')
        setAiMessage(message)
        notify(actions, '官方执行尚未完成回填，请查看右侧会话；当前模块未被修改。', 'info')
        return
      }
      if (outcome.status === 'cancelled') {
        setAiState('cancelled')
        setAiMessage(outcome.message || outcome.error || '本次执行已取消；现有草稿未改变。')
        return
      }
      if (outcome.status !== 'completed') {
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        const message = failed
          ? `执行失败：${outcome.error || outcome.message || '请查看右侧会话。'}`
          : (outcome.message || outcome.error || '官方执行尚未完成回填，请查看右侧会话。')
        setAiState('error')
        setAiMessage(message)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      if (snapshotJson !== JSON.stringify(snapshotRef.current) || moduleDraftsRef.current !== moduleDrafts) {
        throw Error('分析期间人设内容已变化，未替换候选')
      }
      const parsed = (outcome.items ?? []).map((item, index) => ({ ...targets[index]!, text: item.text ?? '' }))
      if (parsed.length !== targets.length || parsed.some(item => !item.text?.trim())) {
        const message = '官方会话已完成，但没有可解析的模块建议；现有模块与候选未改变。'
        setAiState('error')
        setAiMessage(message)
        notify(actions, message, 'error')
        return
      }
      const stamp = Date.now()
      const nextCandidates: PersonaAiCandidate[] = parsed.map((candidate, index) => ({
        id: `persona-ai-${stamp}-${index}`,
        moduleId: candidate.moduleId,
        field: candidate.field,
        text: candidate.text,
        selected: true,
        note: kind === 'rewrite' ? '模块改写建议' : '人设定位建议',
      }))
      setAiCandidates(nextCandidates)
      if (kind === 'rewrite') setPhase('profile')
      const baseMessage = `AI 已返回 ${nextCandidates.length} 条候选建议；尚未写入模块，请在下方逐项确认后点击「采用所选」。`
      setAiState('completed')
      setAiMessage(baseMessage)
      const aiSnapshot = normalizePersonaDraft({ ...snapshot, candidates: nextCandidates }, context)
      const saved = await historyRef.current.save(
        `${personaTitleOf(aiSnapshot)} · AI 候选建议`,
        aiSnapshot,
        `${nextCandidates.length} 条 AI 候选建议（未写入模块）`,
        personaAiSourceOf(outcome),
      )
      const savedNote = saved
        ? (context?.studioStorage ? '候选版本已记入历史。' : '候选已暂记在当前页面历史（未连接业务存储）。')
        : '候选版本记入历史失败，当前候选仍保留在页面。'
      setAiMessage(`${baseMessage}${savedNote}`)
      notify(actions, `${baseMessage}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次执行；现有草稿与候选保持不变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setAiState('error')
        setAiMessage(`执行失败：${message}。现有模块未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  function cancelPersonaAi() {
    if (!abortRef.current) return
    abortRef.current.abort()
    setAiState('cancelled')
    setAiMessage('已取消本次执行；现有草稿与候选保持不变。')
  }

  function updateAiCandidate(
    id: string,
    patch: Partial<Pick<PersonaAiCandidate, 'text' | 'field' | 'selected'>>,
  ) {
    setAiCandidates((prev) => prev.map((candidate) => (candidate.id === id ? { ...candidate, ...patch } : candidate)))
  }

  function changeAiCandidateModule(id: string, value: string) {
    const moduleId = MODULE_DEFS.some((def) => def.id === value) ? (value as ModuleId) : ''
    const def = MODULE_DEFS.find((entry) => entry.id === moduleId)
    setAiCandidates((prev) => prev.map((candidate) =>
      candidate.id === id
        ? { ...candidate, moduleId, field: def ? def.fields[0] ?? '' : '' }
        : candidate,
    ))
  }

  async function adoptPersonaCandidates() {
    if (historyRef.current.saving || savePendingRef.current || historyRef.current.conflict) {
      notify(actions, '请等待当前保存完成或解决草稿冲突后再采用。', 'warning')
      return
    }
    if (globalEditing || editingModule) {
      notify(actions, '请先保存或取消正在进行的模块编辑，再采用候选。', 'warning')
      return
    }
    const picked = aiCandidates.filter((candidate) =>
      candidate.selected && candidate.text.trim() && candidate.moduleId && candidate.field,
    )
    if (picked.length === 0) {
      const message = '请先勾选至少一条已指定归属模块与字段的候选建议。'
      notify(actions, message, 'warning')
      return
    }
    const nextModules = {} as ModuleValues
    for (const def of MODULE_DEFS) nextModules[def.id] = { ...(moduleValues[def.id] ?? {}) }
    const appliedFields: Array<{ moduleId: ModuleId; field: string; text: string }> = []
    for (const candidate of picked) {
      const def = MODULE_DEFS.find((entry) => entry.id === candidate.moduleId)
      if (!def || !def.fields.includes(candidate.field)) continue
      const text = candidate.text.trim().slice(0, MODULE_VALUE_MAX)
      if (!text) continue
      nextModules[def.id] = { ...nextModules[def.id], [candidate.field]: text }
      appliedFields.push({ moduleId: def.id, field: candidate.field, text })
    }
    if (appliedFields.length === 0) {
      notify(actions, '候选缺少有效的模块/字段归属，未写入任何模块。', 'warning')
      return
    }
    const replacements = appliedFields.filter(({moduleId, field}) => moduleValues[moduleId][field]?.trim())
    if (replacements.length && !window.confirm(`采用后将替换已填字段：${replacements.map(item => item.field).join('、')}。确认继续？`)) return
    setModuleValues(nextModules)
    const pickedIds = new Set(picked.map((candidate) => candidate.id))
    const remaining = aiCandidates.filter((candidate) => !pickedIds.has(candidate.id))
    const original = historyRef.current.entries.find(entry=>entry.source?.kind==='ai' &&
      picked.every(item=>entry.data.candidates?.some(candidate=>candidate.id===item.id)))
    const edited = picked.some(item=>!original?.data.candidates.some(candidate=>candidate.id===item.id &&
      candidate.moduleId===item.moduleId && candidate.field===item.field && candidate.text===item.text))
    const source: StudioHistoryEntry<PersonaDraft>['source'] = {...original?.source,kind:edited?'manual':'ai'}
    setAiCandidates(remaining)
    const message = `已采用 ${appliedFields.length} 条建议到模块；未选中的建议未写入。${remaining.length > 0 ? `其余 ${remaining.length} 条候选仍保留。` : ''}`
    setAiState('completed')
    setAiMessage(message)
    notify(actions, message, 'ok')
    if (context?.studioStorage) {
      const next = normalizePersonaDraft({...snapshot, modules:nextModules, candidates:remaining},context)
      const ok = await persistSnapshot(JSON.stringify(next), next, source)
      const version = await historyRef.current.save(personaTitleOf(next), next, `采用 ${appliedFields.length} 条人设建议`, source)
      if (!ok || !version) notify(actions, '建议已回填，但草稿或版本未保存完整，请保留当前内容。', 'error')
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

  function startEditModule(id: ModuleId) {
    const current = moduleValues[id] ?? {}
    const draftCopy: Record<string, string> = {}
    for (const field of MODULE_DEFS.find((def) => def.id === id)?.fields ?? []) {
      draftCopy[field] = current[field] ?? ''
    }
    setModuleDrafts((prev) => ({ ...prev, [id]: draftCopy }))
    setEditingModule(id)
    setGlobalEditing(false)
  }

  function updateModuleDraft(id: ModuleId, label: string, value: string) {
    setModuleDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? {}), [label]: value },
    }))
  }

  function saveModule(id: ModuleId) {
    const values = moduleDrafts[id] ?? {}
    setModuleValues((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), ...values } }))
    setEditingModule(null)
    setModuleDrafts((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    notify(actions, '已更新本模块创作草稿（会自动暂存；不写入知识库或正式档案）。', 'ok')
  }

  function cancelEdit() {
    setEditingModule(null)
    setGlobalEditing(false)
    setModuleDrafts({})
  }

  function toggleGlobalEdit() {
    if (globalEditing) {
      cancelEdit()
      return
    }
    const allDrafts: ModuleDrafts = {}
    for (const def of MODULE_DEFS) {
      const copy: Record<string, string> = {}
      for (const label of def.fields) copy[label] = moduleValues[def.id]?.[label] ?? ''
      allDrafts[def.id] = copy
    }
    setModuleDrafts(allDrafts)
    setEditingModule(null)
    setGlobalEditing(true)
  }

  function saveGlobalEdit() {
    setModuleValues((prev) => {
      const next: ModuleValues = { ...prev }
      for (const def of MODULE_DEFS) {
        next[def.id] = { ...(prev[def.id] ?? {}), ...(moduleDrafts[def.id] ?? {}) }
      }
      return next
    })
    setModuleDrafts({})
    setGlobalEditing(false)
    notify(actions, '已更新全部模块的创作草稿（会自动暂存；不写入知识库或正式档案）。', 'ok')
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
    setDraft(emptyDraft())
    setPersonaRefId('')
    setProductRefId('')
    setMaterialIds([])
    setInjectOn(false)
    setSelectedPositioning('')
    setSelectedPackaging('')
    setModuleValues(emptyModuleValues())
    setModuleDrafts({})
    setEditingModule(null)
    setGlobalEditing(false)
    setSimpleStep(0)
    setAdvancedStep(0)
    setPhase('questionnaire')
    setHistoryDetailOpen(false)
    setErrors({})
    setAlert('')
    setHandoffState('idle')
    setAiCandidates([])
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

  /* Preview fields / progress depend on mode. */
  const previewFields: PreviewField[] = useMemo(() => {
    if (mode === 'simple') {
      return [
        { id: 'industry', label: '行业', value: draft.industry },
        { id: 'role', label: '身份', value: draft.role },
        { id: 'primaryBusiness', label: '主要业务', value: draft.primaryBusiness },
        { id: 'targetClients', label: '目标客户', value: draft.targetClients },
        { id: 'clientPainPoints', label: '客户困扰', value: draft.clientPainPoints },
        { id: 'desiredImage', label: '希望建立的形象', value: draft.desiredImage },
        { id: 'additionalInfo', label: '补充资料', value: draft.additionalInfo },
      ]
    }
    return [
      { id: 'publicName', label: '姓名/昵称', value: draft.publicName },
      { id: 'occupation', label: '职业身份', value: draft.occupation },
      { id: 'audiences', label: '目标人群', value: draft.audiences || draft.targetClients },
      { id: 'products', label: '产品/服务', value: draft.products || draft.primaryBusiness },
      { id: 'differentiation', label: '真实差异', value: draft.differentiation },
      { id: 'platforms', label: '经营平台', value: draft.platforms },
      { id: 'contentThemes', label: '内容主题', value: draft.contentThemes },
    ]
  }, [mode, draft])
  const filledPreview = previewFields.filter((field) => field.value.trim()).length
  const stepHint =
    mode === 'simple'
      ? SIMPLE_STEPS[simpleStep]?.label ?? ''
      : ADVANCED_STEPS[advancedStep]?.label ?? ''
  const summaryTitle =
    draft.publicName.trim() || draft.role.trim() || draft.industry.trim() || '你的职业身份'
  const summaryTag =
    draft.industry.trim() || (mode === 'simple' ? '所在行业' : '职业身份')
  const refLabel = personaRef ? personaRef.label : null

  const handoffLabel = !canHandoff
    ? '待接入人设助手'
    : handoffState === 'sending'
      ? '正在带入对话…'
      : '继续与人设助手对话'

  const handoffButton = (variant: 'primary' | 'ghost') => (
    <button
      type="button"
      className={`persona-btn ${variant === 'primary' ? 'persona-btn--primary' : 'persona-btn--outline'} persona-btn--sm`}
      disabled={!canHandoff || handoffState === 'sending'}
      onClick={() => void handleHandoff()}
      title={canHandoff ? '把当前草稿带入右侧官方人设助手对话（不会自动发送）' : '当前宿主未接入官方人设助手对话'}
    >
      <IconSparkles size={15} />
      <span>{handoffLabel}</span>
    </button>
  )

  const studioReady = context?.execution?.status().state === 'ready'
  const analyzeLabel = !studioReady
    ? '整理草稿字段（未接入）'
    : aiState === 'running'
      ? '整理中…'
      : '整理当前草稿字段'
  const analyzeButton = (
    <button
      type="button"
      className="persona-btn persona-btn--outline persona-btn--sm"
      disabled={!studioReady || aiState === 'running'}
      onClick={() => void runPersonaAi('analyze')}
      title={studioReady ? '按当前草稿整理候选建议；只有采用后才会写入模块' : (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')}
    >
      <IconSparkles size={15} />
      <span>{analyzeLabel}</span>
    </button>
  )
  const skillButtons = (
    <div className="persona-skill-buttons" role="group" aria-label="真实人设结构化 Skill">
      <button
        type="button"
        className="persona-btn persona-btn--outline persona-btn--sm"
        data-persona-skill="persona:build"
        disabled={!studioReady || aiState === 'running'}
        title={studioReady ? '通过 persona:build（简易版）把对话与草稿整理为候选人设字段，采用后才写入' : (context?.execution?.status().reason || '当前宿主未提供可用 AI 执行入口')}
        onClick={() => void runPersonaSkill('build')}
      >
        <span>简易版结构化补全</span>
      </button>
      <button
        type="button"
        className="persona-btn persona-btn--outline persona-btn--sm"
        data-persona-skill="persona:profile"
        disabled={!studioReady || aiState === 'running'}
        title={studioReady ? '通过 persona:profile（档案版）把对话与草稿整理为候选人设字段，采用后才写入' : (context?.execution?.status().reason || '当前宿主未提供可用 AI 执行入口')}
        onClick={() => void runPersonaSkill('profile')}
      >
        <span>档案版结构化补全</span>
      </button>
    </div>
  )
  const aiStateLabel = aiState === 'running'
    ? '执行中'
    : aiState === 'pending'
      ? '等待处理'
      : aiState === 'cancelled'
        ? '已取消'
        : aiState === 'error'
          ? '未完成'
          : aiState === 'completed'
            ? (aiCandidates.length > 0 ? `${aiCandidates.length} 条候选` : '待采用')
            : '空闲'

  function renderAiPanel() {
    if (aiState === 'idle' && aiCandidates.length === 0 && !aiMessage) return null
    const selectedCount = aiCandidates.filter((candidate) => candidate.selected).length
    return (
      <div className="persona-ai-panel" aria-label="AI 建议候选">
        <header className="persona-ai-panel__head">
          <div className="persona-ai-panel__title">
            <IconSparkles size={15} />
            <strong>AI 建议候选</strong>
          </div>
          <div className="persona-ai-panel__tools">
            {aiCandidates.length > 0 && aiState !== 'running' ? (
              <button
                type="button"
                className="persona-btn persona-btn--ghost persona-btn--sm"
                onClick={() => {
                  setAiCandidates([])
                  setAiState('idle')
                  setAiMessage('已清空候选建议；现有模块未改变。')
                }}
              >
                清空候选
              </button>
            ) : null}
            {aiCandidates.length === 0 && aiState !== 'running' ? (
              <StudioCloseButton
                onClick={() => {
                  setAiState('idle')
                  setAiMessage('')
                }}
                label="关闭 AI 建议面板"
              />
            ) : null}
          </div>
        </header>
        {aiMessage ? (
          <p
            role={aiState === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`persona-ai-panel__message${aiState === 'error' ? ' is-error' : ''}`}
          >
            {aiMessage}
          </p>
        ) : null}
        {aiCandidates.length > 0 ? (
          <>
            <p className="persona-ai-panel__hint">
              以下仅为候选建议，尚未写入下方模块。可修改内容、指定归属模块与字段；只有勾选并点击「采用所选」才会更新模块。
            </p>
            <div className="persona-ai-candidates">
              {aiCandidates.map((candidate, index) => {
                const def = candidate.moduleId
                  ? MODULE_DEFS.find((entry) => entry.id === candidate.moduleId)
                  : undefined
                return (
                  <article
                    key={candidate.id}
                    className="persona-ai-candidate"
                    data-persona-candidate={candidate.id}
                  >
                    <div className="persona-ai-candidate__head">
                      <label className="persona-ai-candidate__pick">
                        <input
                          type="checkbox"
                          checked={candidate.selected}
                          aria-label={`选择 AI 建议 ${index + 1}`}
                          onChange={() => updateAiCandidate(candidate.id, { selected: !candidate.selected })}
                        />
                        <span>采用第 {index + 1} 条</span>
                      </label>
                      {candidate.note ? (
                        <span className="persona-badge persona-badge--mode">{candidate.note}</span>
                      ) : null}
                      <div className="persona-ai-candidate__assign">
                        <div className="persona-ai-candidate__select">
                          <RestoredSelect
                            variant="field"
                            ariaLabel={`AI 建议 ${index + 1} 归属模块`}
                            value={candidate.moduleId}
                            options={[
                              { value: '', label: '选择归属模块' },
                              ...MODULE_DEFS.map((entry) => ({ value: entry.id, label: `${entry.num} ${entry.title}` })),
                            ]}
                            onChange={(value) => changeAiCandidateModule(candidate.id, value)}
                          />
                        </div>
                        {def ? (
                          <div className="persona-ai-candidate__select">
                            <RestoredSelect
                              variant="field"
                              ariaLabel={`AI 建议 ${index + 1} 目标字段`}
                              value={candidate.field}
                              options={def.fields.map((label) => ({ value: label, label }))}
                              onChange={(value) => updateAiCandidate(candidate.id, { field: value })}
                            />
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <textarea
                      className="persona-textarea"
                      rows={Math.min(6, Math.max(2, Math.ceil(candidate.text.length / 60)))}
                      value={candidate.text}
                      aria-label={`AI 建议 ${index + 1} 内容`}
                      placeholder="在此编辑候选内容"
                      onCompositionStart={() => setComposing(true)}
                      onCompositionEnd={() => setComposing(false)}
                      onChange={(event) => updateAiCandidate(candidate.id, { text: event.target.value })}
                    />
                  </article>
                )
              })}
            </div>
            <StudioActionBar className="persona-ai-panel__bar">
              <button
                type="button"
                className="persona-btn persona-btn--primary persona-btn--sm"
                disabled={selectedCount === 0}
                onClick={adoptPersonaCandidates}
              >
                采用所选（{selectedCount}）
              </button>
            </StudioActionBar>
          </>
        ) : null}
      </div>
    )
  }

  /* ---- Questionnaire ---- */
  function renderSimpleStep() {
    if (simpleStep === 0) {
      const industryId = `${uid}-industry`
      const roleId = `${uid}-role`
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{SIMPLE_STEPS[0].title}</h3>
            <p>{SIMPLE_STEPS[0].lead}</p>
          </div>
          <div className="persona-form-core">
            <FieldShell
              id={`${uid}-identity`}
              label="一句话介绍自己"
              hint="行业和身份为必填项，填写后即可继续；所有内容只来自你的输入。"
            >
              <p className="persona-identity-sentence">
                <span>我是一名</span>
                <span className="persona-identity-field">
                  <label className="persona-sr-only" htmlFor={industryId}>
                    所属行业
                  </label>
                  <input
                    id={industryId}
                    className="persona-identity-field__input"
                    type="text"
                    value={draft.industry}
                    placeholder="所在行业"
                    aria-invalid={errors.industry ? 'true' : undefined}
                    aria-describedby={errors.industry ? `${uid}-industry-error` : undefined}
                    onChange={(event) => updateField('industry', event.target.value)}
                  />
                </span>
                <span>领域的</span>
                <span className="persona-identity-field">
                  <label className="persona-sr-only" htmlFor={roleId}>
                    职业身份
                  </label>
                  <input
                    id={roleId}
                    className="persona-identity-field__input"
                    type="text"
                    value={draft.role}
                    placeholder="你的职业身份"
                    aria-invalid={errors.role ? 'true' : undefined}
                    aria-describedby={errors.role ? `${uid}-role-error` : undefined}
                    onChange={(event) => updateField('role', event.target.value)}
                  />
                </span>
                <span>。</span>
              </p>
              {errors.industry ? (
                <p id={`${uid}-industry-error`} className="ns-ui-form-field__error" role="alert">
                  {errors.industry}
                </p>
              ) : null}
              {errors.role ? (
                <p id={`${uid}-role-error`} className="ns-ui-form-field__error" role="alert">
                  {errors.role}
                </p>
              ) : null}
            </FieldShell>
          </div>
        </div>
      )
    }
    if (simpleStep === 1) {
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{SIMPLE_STEPS[1].title}</h3>
            <p>{SIMPLE_STEPS[1].lead}</p>
          </div>
          <div className="persona-form-core">
            <FieldShell
              id={`${uid}-primary-business`}
              label="你主要做什么？"
              hint="用平常话写一句就行，写清具体提供什么产品或服务。"
              required
              error={errors.primaryBusiness}
            >
              <textarea
                id={`${uid}-primary-business`}
                className="persona-textarea persona-textarea--hero"
                rows={3}
                value={draft.primaryBusiness}
                placeholder="简述主要提供的产品或服务"
                aria-required="true"
                aria-invalid={errors.primaryBusiness ? 'true' : undefined}
                onChange={(event) => updateField('primaryBusiness', event.target.value)}
              />
            </FieldShell>
            <FieldShell
              id={`${uid}-target-clients`}
              label="目标客户"
              hint="为谁解决什么问题；越具体，后续整理越准。"
              required
              error={errors.targetClients}
            >
              <input
                id={`${uid}-target-clients`}
                className="persona-input"
                type="text"
                value={draft.targetClients}
                placeholder="为谁解决什么问题"
                aria-required="true"
                aria-invalid={errors.targetClients ? 'true' : undefined}
                onChange={(event) => updateField('targetClients', event.target.value)}
              />
            </FieldShell>
          </div>
        </div>
      )
    }
    return (
      <div className="persona-form-step">
        <div className="persona-form-step__heading">
          <h3>{SIMPLE_STEPS[2].title}</h3>
          <p>{SIMPLE_STEPS[2].lead}</p>
        </div>
        <div className="persona-form-core">
          <details className="persona-form-extra" open>
            <summary className="persona-form-extra__summary">
              <span>补充信息（选填）</span>
              <span className="persona-form-extra__badge">
                {[
                  draft.clientPainPoints,
                  draft.desiredImage,
                  draft.additionalInfo,
                  draft.cases,
                  draft.taboos,
                  draft.sources,
                ].filter((value) => value.trim()).length}
              </span>
              <IconChevronDown size={16} className="persona-form-extra__chevron" />
            </summary>
            <div className="persona-form-extra__body">
              <div className="persona-form-pair">
                <FieldShell
                  id={`${uid}-pain-points`}
                  label="客户困扰"
                  hint="他们最常卡在哪、最头疼什么。"
                >
                  <textarea
                    id={`${uid}-pain-points`}
                    className="persona-textarea"
                    rows={2}
                    value={draft.clientPainPoints}
                    placeholder="他们最常卡在哪、最头疼什么"
                    onChange={(event) => updateField('clientPainPoints', event.target.value)}
                  />
                </FieldShell>
                <FieldShell
                  id={`${uid}-desired-image`}
                  label="希望建立的形象"
                  hint="例如：靠谱、好沟通、不喊口号。"
                >
                  <input
                    id={`${uid}-desired-image`}
                    className="persona-input"
                    type="text"
                    value={draft.desiredImage}
                    placeholder="描述希望展现的形象或风格"
                    onChange={(event) => updateField('desiredImage', event.target.value)}
                  />
                </FieldShell>
              </div>
              <FieldShell
                id={`${uid}-additional`}
                label="补充资料"
                hint="已有简介、产品资料等纯文本；可选。"
              >
                <textarea
                  id={`${uid}-additional`}
                  className="persona-textarea"
                  rows={2}
                  value={draft.additionalInfo}
                  placeholder="已有简介、产品资料等纯文本"
                  onChange={(event) => updateField('additionalInfo', event.target.value)}
                />
              </FieldShell>
              <div className="persona-form-pair">
                <FieldShell id={`${uid}-cases`} label="参考案例" hint="可选：可参考的案例或代表表达。">
                  <textarea
                    id={`${uid}-cases`}
                    className="persona-textarea"
                    rows={2}
                    value={draft.cases}
                    placeholder="可选：写下可参考的案例或代表表达"
                    onChange={(event) => updateField('cases', event.target.value)}
                  />
                </FieldShell>
                <FieldShell id={`${uid}-taboos`} label="表达禁忌" hint="例如：不夸大功效、不使用绝对化承诺。">
                  <textarea
                    id={`${uid}-taboos`}
                    className="persona-textarea"
                    rows={2}
                    value={draft.taboos}
                    placeholder="填写不能作出的承诺或不能说的话"
                    onChange={(event) => updateField('taboos', event.target.value)}
                  />
                </FieldShell>
              </div>
              <FieldShell id={`${uid}-sources`} label="来源说明" hint="可选：这些资料的来源说明，便于核对。">
                <input
                  id={`${uid}-sources`}
                  className="persona-input"
                  type="text"
                  value={draft.sources}
                  placeholder="可选：这些资料的来源说明，便于核对"
                  onChange={(event) => updateField('sources', event.target.value)}
                />
              </FieldShell>
              <div className="persona-memory" role="group" aria-label="个人记忆建议确认">
                <label className="persona-memory__row" htmlFor={`${uid}-memory-confirm`}>
                  <input
                    id={`${uid}-memory-confirm`}
                    type="checkbox"
                    checked={draft.memoryConfirm}
                    onChange={(event) => {
                      const checked = event.target.checked
                      setDraft((prev) => ({
                        ...prev,
                        memoryConfirm: checked,
                        memorySuggestion: checked ? prev.memorySuggestion : false,
                      }))
                    }}
                  />
                  <span>
                    我明确确认：后续若接入记忆服务，可把这份人设作为待确认记忆建议；仍需再次确认，不会自动覆盖个人记忆。
                  </span>
                </label>
                <div className="persona-memory__actions">
                  <button
                    type="button"
                    className="persona-btn persona-btn--outline persona-btn--sm"
                    disabled={!draft.memoryConfirm}
                    onClick={() => {
                      updateField('memorySuggestion', true)
                      notify(actions, '已标记为待确认记忆建议（仅本地，未写入记忆）。', 'info')
                    }}
                  >
                    标记为待确认记忆建议（仅本地）
                  </button>
                  {draft.memorySuggestion ? (
                    <span className="persona-memory__chip">待确认 · 未写入记忆</span>
                  ) : null}
                </div>
              </div>
            </div>
          </details>
        </div>
      </div>
    )
  }

  function renderAdvancedStep() {
    const step = ADVANCED_STEPS[advancedStep]
    if (advancedStep === 0) {
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{step.title}</h3>
            <p>{step.lead}</p>
          </div>
          <div className="persona-form-core">
            <div className="persona-form-pair">
              <FieldShell id={`${uid}-adv-name`} label="公开使用的姓名或昵称" hint="填写姓名、常用昵称或账号名。">
                <input
                  id={`${uid}-adv-name`}
                  className="persona-input"
                  type="text"
                  value={draft.publicName}
                  placeholder="姓名、常用昵称或账号名"
                  onChange={(event) => updateField('publicName', event.target.value)}
                />
              </FieldShell>
              <FieldShell
                id={`${uid}-adv-education`}
                label="专业、教育、培训或认证经历（选填）"
                hint="可逐条填写专业、课程、培训或认证。"
              >
                <input
                  id={`${uid}-adv-education`}
                  className="persona-input"
                  type="text"
                  value={draft.education}
                  placeholder="填写真实可查的资质或培训经历"
                  onChange={(event) => updateField('education', event.target.value)}
                />
              </FieldShell>
            </div>
            <FieldShell
              id={`${uid}-adv-occupation`}
              label="职业身份、行业、细分领域与从业年限"
              hint="分别填写身份、行业、细分领域和年限。"
            >
              <textarea
                id={`${uid}-adv-occupation`}
                className="persona-textarea"
                rows={3}
                value={draft.occupation}
                placeholder="填写职业身份、行业方向与从业年限"
                onChange={(event) => updateField('occupation', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-work`} label="与当前业务相关的工作经历" hint="可填写多段经历，每段说明时间、岗位、职责、服务对象。">
              <textarea
                id={`${uid}-adv-work`}
                className="persona-textarea"
                rows={3}
                value={draft.workExperience}
                placeholder="按时间列出相关经历"
                onChange={(event) => updateField('workExperience', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-strengths`} label="最擅长的 1—3 件事" hint="说明擅长的事情、应用场景和具体例子。">
              <textarea
                id={`${uid}-adv-strengths`}
                className="persona-textarea"
                rows={3}
                value={draft.strengths}
                placeholder="擅长什么，举一个例子"
                onChange={(event) => updateField('strengths', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-cases`} label="代表性项目、服务案例或作品" hint="每个案例说明背景、职责、做法、结果；没有可写「暂无」。">
              <textarea
                id={`${uid}-adv-cases`}
                className="persona-textarea"
                rows={3}
                value={draft.cases}
                placeholder="案例背景、做法与结果"
                onChange={(event) => updateField('cases', event.target.value)}
              />
            </FieldShell>
          </div>
        </div>
      )
    }
    if (advancedStep === 1) {
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{step.title}</h3>
            <p>{step.lead}</p>
          </div>
          <div className="persona-form-core">
            <FieldShell id={`${uid}-adv-audiences`} label="想服务或已经服务过哪些人群？最想优先服务谁？" hint="描述人群身份、行业、发展阶段或服务地区。">
              <textarea
                id={`${uid}-adv-audiences`}
                className="persona-textarea"
                rows={3}
                value={draft.audiences}
                placeholder="人群身份、阶段与最想优先服务的人"
                onChange={(event) => updateField('audiences', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-situations`} label="客户通常在什么情况下遇到问题？他们怎么说？" hint="填写具体场景、问题或客户原话。">
              <textarea
                id={`${uid}-adv-situations`}
                className="persona-textarea"
                rows={3}
                value={draft.clientSituations}
                placeholder="触发场景与客户原话"
                onChange={(event) => updateField('clientSituations', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-paid`} label="是否有人为你的产品或服务付过费？" hint="先选择付费情况，再在下方补充产品或服务。">
              <div className="persona-q-choice-group" role="radiogroup" aria-label="付费情况">
                {PAID_STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={draft.paidStatus === option.value}
                    className="persona-q-choice"
                    data-selected={draft.paidStatus === option.value ? 'true' : 'false'}
                    onClick={() => updateField('paidStatus', option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </FieldShell>
            <FieldShell id={`${uid}-adv-products`} label="目前有哪些产品或服务？分别处于什么阶段？" hint="可填写多项；每项说明名称、服务对象和阶段。">
              <textarea
                id={`${uid}-adv-products`}
                className="persona-textarea"
                rows={3}
                value={draft.products}
                placeholder="产品/服务名称、服务对象、阶段"
                onChange={(event) => updateField('products', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-delivery`} label="这些产品或服务如何交付？能解决什么、有哪些边界？" hint="可按产品或服务逐项说明交付方式、效果和不能承诺的事项。">
              <textarea
                id={`${uid}-adv-delivery`}
                className="persona-textarea"
                rows={3}
                value={draft.delivery}
                placeholder="交付方式、效果与不能承诺的边界"
                onChange={(event) => updateField('delivery', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-goals`} label="希望账号优先实现什么目标？" hint="可多选目标；收入方式等计划可在补充资料中说明。">
              <div className="persona-q-choice-group" role="group" aria-label="账号目标">
                {ACCOUNT_GOALS.map((option) => {
                  const checked = draft.accountGoals.includes(option.value)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className="persona-q-choice"
                      aria-pressed={checked}
                      data-selected={checked ? 'true' : 'false'}
                      onClick={() =>
                        updateField(
                          'accountGoals',
                          checked
                            ? draft.accountGoals.filter((id) => id !== option.value)
                            : [...draft.accountGoals, option.value],
                        )
                      }
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </FieldShell>
          </div>
        </div>
      )
    }
    if (advancedStep === 2) {
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{step.title}</h3>
            <p>{step.lead}</p>
          </div>
          <div className="persona-form-core">
            <FieldShell id={`${uid}-adv-methods`} label="有反复使用的工作方法、流程、工具或判断原则吗？" hint="说明方法是什么、在什么场景下使用。">
              <textarea
                id={`${uid}-adv-methods`}
                className="persona-textarea"
                rows={3}
                value={draft.methods}
                placeholder="方法、流程或判断原则"
                onChange={(event) => updateField('methods', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-competitors`} label="针对客户的问题，你知道有哪些竞品或替代服务？" hint="可填写多个名称或服务类型，并说明其解决方式。">
              <textarea
                id={`${uid}-adv-competitors`}
                className="persona-textarea"
                rows={3}
                value={draft.competitors}
                placeholder="竞品或替代方式"
                onChange={(event) => updateField('competitors', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-diff`} label="你认为自己能提供哪些真实不同？这些不同对客户有什么帮助？" hint="结合实际做法或客户反馈说明。">
              <textarea
                id={`${uid}-adv-diff`}
                className="persona-textarea"
                rows={3}
                value={draft.differentiation}
                placeholder="真实不同与客户帮助"
                onChange={(event) => updateField('differentiation', event.target.value)}
              />
            </FieldShell>
          </div>
        </div>
      )
    }
    return (
      <div className="persona-form-step">
        <div className="persona-form-step__heading">
          <h3>{step.title}</h3>
          <p>{step.lead}</p>
        </div>
        <div className="persona-form-core">
          <FieldShell id={`${uid}-adv-platforms`} label="计划经营哪些平台？如已有账号，可写账号名称和简介。" hint="可一并填写希望保留或避免使用的词。">
            <textarea
              id={`${uid}-adv-platforms`}
              className="persona-textarea"
              rows={3}
              value={draft.platforms}
              placeholder="平台、账号名称、当前简介"
              onChange={(event) => updateField('platforms', event.target.value)}
            />
          </FieldShell>
          <FieldShell id={`${uid}-adv-keywords`} label="希望别人如何记住你？请用 3 个词描述自己。" hint="填写三个关键词，可简要说明原因。">
            <div className="persona-q-keywords">
              <input
                className="persona-input"
                type="text"
                value={draft.keyword1}
                placeholder="关键词一"
                aria-label="关键词一"
                onChange={(event) => updateField('keyword1', event.target.value)}
              />
              <input
                className="persona-input"
                type="text"
                value={draft.keyword2}
                placeholder="关键词二"
                aria-label="关键词二"
                onChange={(event) => updateField('keyword2', event.target.value)}
              />
              <input
                className="persona-input"
                type="text"
                value={draft.keyword3}
                placeholder="关键词三"
                aria-label="关键词三"
                onChange={(event) => updateField('keyword3', event.target.value)}
              />
            </div>
          </FieldShell>
          <FieldShell id={`${uid}-adv-themes`} label="哪些主题和内容形式愿意长期经营？哪些不适合？" hint="填写主题、适合的形式、不适合的形式。">
            <textarea
              id={`${uid}-adv-themes`}
              className="persona-textarea"
              rows={3}
              value={draft.contentThemes}
              placeholder="长期主题与适合/不适合的形式"
              onChange={(event) => updateField('contentThemes', event.target.value)}
            />
          </FieldShell>
          <div className="persona-form-pair">
            <FieldShell id={`${uid}-adv-persona-redlines`} label="人设红线" hint="哪些身份、资历或经历不能被包装或暗示？">
              <textarea
                id={`${uid}-adv-persona-redlines`}
                className="persona-textarea"
                rows={2}
                value={draft.personaRedlines}
                placeholder="填写不能出现的身份或行为"
                onChange={(event) => updateField('personaRedlines', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-content-redlines`} label="内容红线" hint="哪些话题、信息或宣传承诺不能出现？">
              <textarea
                id={`${uid}-adv-content-redlines`}
                className="persona-textarea"
                rows={2}
                value={draft.contentRedlines}
                placeholder="填写不能公开的信息或不能承诺的结果"
                onChange={(event) => updateField('contentRedlines', event.target.value)}
              />
            </FieldShell>
          </div>
          <FieldShell id={`${uid}-adv-style-redlines`} label="风格红线" hint="不希望内容使用哪些语气或风格表现方式？">
            <textarea
              id={`${uid}-adv-style-redlines`}
              className="persona-textarea"
              rows={2}
              value={draft.styleRedlines}
              placeholder="填写不希望出现的语气或表达方式"
              onChange={(event) => updateField('styleRedlines', event.target.value)}
            />
          </FieldShell>
          <details className="persona-form-extra" open>
            <summary className="persona-form-extra__summary">
              <span>补充资料与引用</span>
              <span className="persona-form-extra__badge">
                {materialIds.length + (personaRefId ? 1 : 0) + (productRefId ? 1 : 0)}
              </span>
              <IconChevronDown size={16} className="persona-form-extra__chevron" />
            </summary>
            <div className="persona-form-extra__body">
              <FieldShell id={`${uid}-adv-summary`} label="补充资料" hint="已有简介、产品资料等纯文本；可选。">
                <textarea
                  id={`${uid}-adv-summary`}
                  className="persona-textarea"
                  rows={2}
                  value={draft.additionalInfo}
                  placeholder="已有简介、产品资料等纯文本"
                  onChange={(event) => updateField('additionalInfo', event.target.value)}
                />
              </FieldShell>
            </div>
          </details>
        </div>
      </div>
    )
  }

  const currentStepIndex = mode === 'simple' ? simpleStep : advancedStep
  const steps = mode === 'simple' ? SIMPLE_STEPS : ADVANCED_STEPS
  const isLastStep = currentStepIndex === steps.length - 1

  function renderQuestionnaire() {
    return (
      <div className="persona-form-container">
        <section className="persona-form-card" aria-label="人设问卷" data-restored-persona-form="">
          <header className="persona-form-card__header">
            <div className="persona-form-card__header-row">
              <StudioSteps
                steps={steps.map((stepItem) => stepItem.label)}
                active={currentStepIndex}
                onSelect={goToStep}
              />
            </div>
          </header>
          <form
            className="persona-form-card__form"
            onSubmit={(event) => event.preventDefault()}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            noValidate
          >
            <div className="persona-form-card__scroll">
              <div className="persona-form-card__body">
                {mode === 'simple' ? renderSimpleStep() : renderAdvancedStep()}
              </div>
              <div className="persona-form-card__refs">
                <ReferenceBlock
                  products={products}
                  materials={materials}
                  productRefId={productRefId}
                  materialIds={materialIds}
                  onSelectProduct={setProductRefId}
                  onClearProduct={() => setProductRefId('')}
                  onToggleMaterial={toggleMaterial}
                />
              </div>
            </div>
            <StudioActionBar className="persona-form-card__actions">
              <div className="persona-form-card__actions-end">
                {currentStepIndex > 0 ? (
                  <button
                    type="button"
                    className="persona-btn persona-btn--ghost persona-btn--sm"
                    onClick={() => goToStep(currentStepIndex - 1)}
                  >
                    上一步
                  </button>
                ) : null}
                {!isLastStep ? (
                  <button
                    type="button"
                    className="persona-btn persona-btn--primary persona-btn--sm persona-form-next"
                    onClick={() => goToStep(currentStepIndex + 1)}
                  >
                    <span>下一步</span>
                    <IconArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="persona-btn persona-btn--primary persona-btn--sm persona-form-next"
                    onClick={() => {
                      setPhase('select')
                      setAlert('')
                    }}
                  >
                    <span>预览选方案</span>
                    <IconArrowRight size={15} />
                  </button>
                )}
              </div>
            </StudioActionBar>
          </form>
        </section>
      </div>
    )
  }

  const showPreview = !previewCollapsed
  const saveIntroField = (): void => {
    if (introEditIndex === null) return
    const field = INTRO_GROUPS.flatMap((group) => group.fields)[introEditIndex]
    if (!field) return
    const value = introEditValue.trim().slice(0, PROFILE_TEXT_MAX)
    setDraft((previous) => ({ ...previous, [field.key]: value }))
    setIntroConfirmed((previous) => previous.map((item, i) => i === introEditIndex ? true : item))
    setIntroSource((previous) => previous.map((item, i) => i === introEditIndex ? INTRO_SOURCE_FROM_USER : item))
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
    if (fields.some((value) => !value.trim())) {
      notify(actions, '请先补齐本组的四项信息', 'warning')
      return
    }
    const nextConfirmed = introConfirmed.map((item, i) => i >= start && i < start + 4 ? true : item)
    setIntroConfirmed(nextConfirmed)
    setIntroSource((previous) => previous.map((item, i) =>
      i >= start && i < start + 4 && !item ? INTRO_SOURCE_FROM_USER : item))
    if (nextConfirmed.every(Boolean)) {
      notify(actions, '12 项信息均已确认', 'ok')
      void saveCurrentVersion()
    } else {
      const next = nextIntroGroup(nextConfirmed, groupIndex)
      if (next >= 0) setIntroTab(next)
    }
  }

  const selectedRole = resolvedPersona.status === 'ok' ? resolvedPersona.persona : null
  const currentPersonaTitle = selectedRole?.title
    || (personaPreference ? `${personaPreference.title || personaPreference.rel}（已失效）` : '未选择')
  const currentProgress = useMemo(() => personaCardProgress(snapshot), [snapshot])
  const confirmedIntroCount = introConfirmed.filter(Boolean).length
  const filledIntroCount = INTRO_GROUPS
    .flatMap((group) => group.fields)
    .filter((field) => introStringOf(field.key).trim()).length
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
            <button
              type="button"
              className="persona-btn persona-btn--outline persona-btn--sm"
              aria-pressed={chatOpen}
              data-persona-chat-toggle=""
              title={chatOpen ? '隐藏官方 AI 对话' : '展开官方 AI 对话'}
              onClick={() => setChatOpen((open) => !open)}
            >
              {chatOpen ? '隐藏 AI 对话' : 'AI 对话'}
            </button>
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
              当前：{currentPersonaTitle} · {mode === 'simple' ? '简易版' : '高级版'}
            </span>
            <span className="persona-template-drawer__progress">
              草稿已填写 {currentProgress.filled}/{currentProgress.total} 项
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
                <div className="persona-intro-groups" data-persona-intro-fields="">
                  {INTRO_GROUPS.map((group, groupIndex) => {
                    const start = groupIndex * 4
                    const groupConfirmed = introConfirmed.slice(start, start + 4).filter(Boolean).length
                    const groupFilled = group.fields.filter((field) => introStringOf(field.key).trim()).length
                    const allGroupConfirmed = groupConfirmed === group.fields.length
                    return (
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
                            <span>已确认 {groupConfirmed}/4</span>
                            <span>已填写 {groupFilled}/4</span>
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
                            const confirmed = introConfirmed[index] === true
                            const source = introSource[index] || ''
                            const sourceLabel = source || (confirmed ? '' : INTRO_SOURCE_SUGGESTED)
                            return (
                              <article className="persona-intro-field" key={field.key} data-persona-field={field.label}>
                                <div className="persona-intro-field__head">
                                  <strong>{field.label}</strong>
                                  <span className={`persona-field-tag${confirmed ? ' is-done' : value ? ' is-pending' : ' is-empty'}`}>
                                    {confirmed ? '已确认' : value ? '待确认' : '待填写'}
                                  </span>
                                  {value && sourceLabel ? (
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
                                <p className={`persona-intro-field__value${value ? '' : ' is-empty'}`}>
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
                              : groupFilled < group.fields.length
                                ? `还差 ${group.fields.length - groupFilled} 项未填写；补齐后再确认本组。`
                                : `本组已填写 ${groupFilled}/4 项；确认后本组四项才标为已确认。`}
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
                    )
                  })}
                </div>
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

        {chatOpen ? (
          <aside className="persona-chat-drawer" aria-label="AI 助手与对话">
            <div className="persona-chat-drawer__head">
              <span>AI 对话</span>
              <button
                type="button"
                className="persona-btn persona-btn--ghost persona-btn--sm"
                aria-label="隐藏 AI 对话"
                onClick={() => setChatOpen(false)}
              >
                隐藏
              </button>
            </div>
            <div className="persona-chat-drawer__slot" data-persona-assistant-slot="">
              {aiAssistant}
            </div>
          </aside>
        ) : null}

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
