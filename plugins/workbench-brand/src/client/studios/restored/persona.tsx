/**
 * 建立人设 studio page：左侧一句话自我介绍发起 `persona:intro`，结果进入
 * AI 字段候选区，逐字段对照后由用户采用/放弃；右侧三组 12 项档案逐项
 * 手改、确认。采用与手改都可撤销，草稿经 `useStudioHistory` 持久化。
 *
 * AI 回包不直接写草稿或历史版本；知识库归档、记忆提案与提示词交接仍是
 * 彼此独立的显式动作。目录、归档、候选、撤销与定向交接分别位于
 * persona/hooks/ 与 persona/ 纯模块，受控视图见 persona/views/。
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
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  StudioViewCompactSelect,
  StudioViewSwitch,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import { useStudioTopbarExtras } from './shared/StudioTopbarExtras.tsx'
import { StudioToastStack } from './shared/StudioToast.tsx'
import { withPersonaDocumentKind } from '../../studio-knowledge/persona.ts'
import type { StudioPageProps } from '../types.ts'
import restoredCss from './shared/restored.css'
import personaCss from './persona.css'
import personaWorkspaceCss from './persona-workspace.css'
import personaRedesignCss from './persona-redesign.css'
import personaRedesignToolsCss from './persona-redesign-tools.css'
import personaControlsCss from './shared/shared-controls.css'
import personaE06Css from './persona/e06.css'
import { Button, acquireSharedStyle } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import type {
  IntroFieldKey,
  ModuleValues,
  PackagingId,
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
} from './persona/options.ts'
import {
  emptyDraft,
  emptyModuleValues,
  findRef,
  initDraftFromContext,
  initMaterialIds,
  initPersonaRef,
  initProductRef,
  normalizePersonaDraft,
} from './persona/draft.ts'
import {
  buildPersonaArchiveMarkdown,
  personaSummaryOf,
  personaTitleOf,
} from './persona/archive.ts'
import {
  introFieldIndexOf,
  introValueOf,
  isIntroPending,
} from './persona/intro.ts'
import { createIntroFieldCandidates } from './persona/candidate.ts'
import {
  PERSONA_REFERENCE_KIND_LABELS,
  blockingReferenceMessage,
  personaReferenceRows,
  removePersonaReference,
  setPersonaReference,
  type PersonaReferenceKind,
  type PersonaReferenceState,
} from './persona/references.ts'
import {
  restorePersonaEditSnapshot,
  type PersonaEditSnapshot,
} from './persona/undo.ts'
import { IconChevronDown, IconPlus } from './persona/components/icons.tsx'
import { usePersonaCatalog } from './persona/hooks/usePersonaCatalog.ts'
import { usePersonaMemoryProposal } from './persona/hooks/usePersonaMemoryProposal.ts'
import { usePersonaArchive } from './persona/hooks/usePersonaArchive.ts'
import { usePersonaHistoryActions } from './persona/hooks/usePersonaHistoryActions.ts'
import { usePersonaIntroEditing } from './persona/hooks/usePersonaIntroEditing.ts'
import { usePersonaCandidateQueue } from './persona/hooks/usePersonaCandidateQueue.ts'
import { usePersonaEditUndo } from './persona/hooks/usePersonaEditUndo.ts'
import {
  usePersonaIntroRun,
  type PersonaIntroCompleted,
} from './persona/hooks/usePersonaIntroRun.ts'
import { PersonaWorkspaceView } from './persona/views/PersonaWorkspaceView.tsx'
import { PersonaOverlays } from './persona/views/PersonaOverlays.tsx'
import { PersonaMoreMenu } from './persona/views/PersonaMoreMenu.tsx'
import { handoffPersonaTarget } from './persona/target-handoff.ts'
import type { PersonaTarget } from './persona/target-draft.ts'

const PERSONA_PAGE_CSS = `${restoredCss}\n${personaCss}\n${personaWorkspaceCss}\n${personaRedesignCss}\n${personaRedesignToolsCss}\n${personaControlsCss}\n${personaE06Css}`

type PersonaDraftSource = NonNullable<StudioHistoryEntry<PersonaDraft>['source']>

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

export function RestoredPersonaStudio(props: StudioPageProps & { aiAssistant?: ReactNode }) {
  const { context, actions, injectStyle = true, aiAssistant } = props
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle('persona', injectStyle === false ? '' : PERSONA_PAGE_CSS)
  const uid = useId()
  const topbarExtras = useStudioTopbarExtras()

  const [historyDetailOpen, setHistoryDetailOpen] = useState(false)
  useStudioDeliveryHistoryFocus('persona', () => setHistoryDetailOpen(true))
  const pageView: StudioViewMode = historyDetailOpen ? 'history' : 'work'
  const changePageView = (next: StudioViewMode): void => setHistoryDetailOpen(next === 'history')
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
  const [introEditKey, setIntroEditKey] = useState<IntroFieldKey | null>(null)
  const [introEditValue, setIntroEditValue] = useState('')
  const [personaRefId, setPersonaRefId] = useState<string>(() => initPersonaRef(context))
  const [productRefId, setProductRefId] = useState<string>(() => initProductRef(context))
  const [materialIds, setMaterialIds] = useState<string[]>(() => initMaterialIds(context))

  const [selectedPositioning, setSelectedPositioning] = useState<PositioningId | ''>('')
  const [selectedPackaging, setSelectedPackaging] = useState<PackagingId | ''>('')
  const [moduleValues, setModuleValues] = useState<ModuleValues>(() => emptyModuleValues())

  const [alert, setAlert] = useState('')
  const [savingVersion, setSavingVersion] = useState(false)
  const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saved' | 'error'>('idle')
  const [saveMessage, setSaveMessage] = useState('')
  const [knowledgeDoc, setKnowledgeDoc] = useState<VerifiedKnowledgeDoc | null>(null)
  const [documentDraft, setDocumentDraft] = useState<PersonaDocumentDraft | null>(null)
  const [memoryReceipt, setMemoryReceipt] = useState<PersonaMemoryProposalReceipt | null>(null)

  const history = useStudioHistory<PersonaDraft>(context, 'persona')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{
    json: string
    data: PersonaDraft
    source?: StudioHistoryEntry<PersonaDraft>['source']
  } | null>(null)
  const mountedRef = useRef(true)
  const actionsRef = useRef(actions)
  actionsRef.current = actions
  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const draftRef = useRef(draft)
  draftRef.current = draft
  const introTextRef = useRef(introText)
  introTextRef.current = introText
  const documentDraftRef = useRef(documentDraft)
  documentDraftRef.current = documentDraft
  const introConfirmedRef = useRef<boolean[]>(introConfirmed)
  introConfirmedRef.current = introConfirmed
  const introSourceRef = useRef<string[]>(introSource)
  introSourceRef.current = introSource
  /** Per-field manual edit generations used to detect in-flight candidate conflicts. */
  const fieldRevisionsRef = useRef<Map<string, number>>(new Map())
  /** Source of the current draft: AI receipt after an explicit candidate apply, else manual. */
  const draftSourceRef = useRef<PersonaDraftSource>({ kind: 'manual' })
  /** Exact official Session verified by this page's run or history action. */
  const verifiedSessionRef = useRef<string | null>(null)
  /** One located persona handoff at a time across intro, template draft and archive fields. */
  const handoffBusyRef = useRef(false)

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

  const recordManualSource = useCallback((): void => {
    draftSourceRef.current = { kind: 'manual' }
  }, [])
  const recordAppliedSource = useCallback((source: PersonaDraftSource): void => {
    draftSourceRef.current = source
  }, [])
  const recordVerifiedSession = useCallback((sessionId: string): void => {
    verifiedSessionRef.current = sessionId
  }, [])
  const getDraftSource = useCallback((): StudioHistoryEntry<PersonaDraft>['source'] => (
    draftSourceRef.current
  ), [])

  const restoreSnapshot = useCallback((snapshot: PersonaEditSnapshot): void => {
    draftSourceRef.current = { kind: 'manual' }
    const restored = restorePersonaEditSnapshot(snapshot)
    fieldRevisionsRef.current = restored.revisions
    draftRef.current = restored.profile
    introConfirmedRef.current = restored.confirmed
    introSourceRef.current = restored.source
    setDraft(restored.profile)
    setIntroConfirmed(restored.confirmed)
    setIntroSource(restored.source)
    setIntroEditKey(null)
    setIntroEditValue('')
  }, [])

  const undo = usePersonaEditUndo({
    profileRef: draftRef,
    confirmedRef: introConfirmedRef,
    sourceRef: introSourceRef,
    revisionsRef: fieldRevisionsRef,
    recordManualSource,
    restore: restoreSnapshot,
  })
  const bumpFieldRevision = useCallback((key: IntroFieldKey): void => {
    const current = fieldRevisionsRef.current
    current.set(key, (current.get(key) ?? 0) + 1)
  }, [])

  const candidates = usePersonaCandidateQueue({
    profile: draft,
    profileRef: draftRef,
    confirmedRef: introConfirmedRef,
    sourceRef: introSourceRef,
    revisionsRef: fieldRevisionsRef,
    rememberBefore: undo.rememberBefore,
    recordAppliedSource,
    setProfile: setDraft,
    setConfirmed: (next) => setIntroConfirmed([...next]),
    setSource: (next) => setIntroSource([...next]),
    setTab: setIntroTab,
    notify: (message, tone) => notify(actions, message, tone),
  })

  const personas = useMemo(() => context?.personas ?? [], [context?.personas])
  const products = useMemo(() => context?.products ?? [], [context?.products])
  const materials = useMemo(() => context?.materials ?? [], [context?.materials])
  const personaRef = findRef(personas, personaRefId)
  const productRef = findRef(products, productRefId)
  const referenceRows = useMemo(() => personaReferenceRows(
    { personas, products, materials },
    { personaRefId, productRefId, materialIds },
  ), [personas, products, materials, personaRefId, productRefId, materialIds])
  const referenceBlockedMessage = useMemo(
    () => blockingReferenceMessage(referenceRows),
    [referenceRows],
  )

  const handleIntroCompleted = useCallback((input: PersonaIntroCompleted) => {
    const fresh = createIntroFieldCandidates({
      workKey: input.workKey,
      outcome: input.outcome,
      requestToken: input.requestToken,
      values: input.values,
      profile: input.startProfile,
      revisions: input.startRevisions,
      sources: input.sources,
    })
    const queued = candidates.enqueue(fresh)
    const pendingCount = fresh.filter((candidate) => isIntroPending(candidate.text)).length
    const message = fresh.length === 0
      ? '已生成 12 项人设档案，但与当前草稿一致，未新增候选；当前草稿保持不变。'
      : queued === 0
        ? '已生成 12 项人设档案候选，但相同回执已入队，未重复添加候选；当前草稿保持不变。'
        : `已生成 12 项人设档案候选：其中 ${fresh.length} 个字段有变化${pendingCount > 0 ? `（${pendingCount} 项为待补充）` : ''}，已进入候选区；尚未改动草稿，请核对后采用或放弃。`
    return { queued, message }
  }, [candidates.enqueue])

  const introRun = usePersonaIntroRun({
    context,
    actions,
    mountedRef,
    introText,
    draftRef,
    confirmedRef: introConfirmedRef,
    revisionsRef: fieldRevisionsRef,
    personaRef,
    productRef,
    materials,
    materialIds,
    referenceBlockedMessage,
    onCompleted: handleIntroCompleted,
    onVerifiedSession: recordVerifiedSession,
  })
  const personaTargetBusy = introRun.aiState === 'running' || introRun.aiState === 'pending'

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
    draft, moduleValues, mode, phase, personaRefId, productRefId, materialIds, injectOn,
    selectedPositioning, selectedPackaging, knowledgeDoc, documentDraft, memoryReceipt,
    introText, introConfirmed, introSource,
  ])
  const snapshot = useMemo<PersonaDraft>(() => normalizePersonaDraft(rawSnapshot), [rawSnapshot])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const snapshotRef = useRef<PersonaDraft>(snapshot)
  snapshotRef.current = snapshot

  const memory = usePersonaMemoryProposal({
    context,
    actions,
    snapshotRef,
    memoryReceipt,
    setMemoryReceipt,
    persistSnapshot,
  })

  const catalog = usePersonaCatalog({
    context,
    actions,
    mountedRef,
    invalidateIntroRun: introRun.invalidateIntroRun,
    aiState: introRun.aiState,
    setAiState: introRun.setAiState,
    setAiMessage: introRun.setAiMessage,
    onTemplateReady: (nextDocument) => {
      createNewDraft({ silent: true })
      setDocumentDraft(nextDocument)
    },
    onTemplatePickerClose: () => setTemplatePickerOpen(false),
  })

  const archive = usePersonaArchive({
    context,
    actions,
    snapshotRef,
    documentDraft,
    setKnowledgeDoc,
    setDocumentDraft,
    persistSnapshot,
    refreshPersonaCatalog: catalog.refreshPersonaCatalog,
    saveCurrentPersona: catalog.saveCurrentPersona,
  })

  const applyDraft = useCallback((raw: unknown): PersonaDraft => {
    // Restoring/adopting a version switches persona: in-flight results and candidates are void.
    introRun.invalidateIntroRun()
    const next = normalizePersonaDraft(raw, context)
    undo.clear()
    candidates.clear()
    fieldRevisionsRef.current = new Map()
    draftSourceRef.current = { kind: 'manual' }
    verifiedSessionRef.current = null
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
    setIntroEditKey(null)
    setIntroEditValue('')
    introRun.setAiState('idle')
    introRun.setAiMessage('')
    setSaveState('idle')
    setSaveMessage('')
    archive.setArchiveOpen(false)
    archive.setKnowledgeError('')
    archive.setKnowledgeMessage('')
    memory.resetMemoryState()
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [
    context, archive.setArchiveOpen, archive.setKnowledgeError, archive.setKnowledgeMessage,
    memory.resetMemoryState, introRun.invalidateIntroRun, introRun.setAiState,
    introRun.setAiMessage, undo.clear, candidates.clear,
  ])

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

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, getDraftSource())
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, context?.studioStorage, persistSnapshot, getDraftSource])

  const archiveContent = useMemo(() => {
    if (documentDraft) {
      const fileTitle = archive.archiveName.trim().replace(/\.(?:md|markdown)$/i, '')
      return withPersonaDocumentKind(documentDraft.content, 'persona', fileTitle || personaTitleOf(snapshot))
    }
    return buildPersonaArchiveMarkdown(snapshot)
  }, [archive.archiveName, documentDraft, snapshot])

  function hasDraftContent(): boolean {
    if (documentDraft?.content.trim()) return true
    if (introText.trim()) return true
    return Object.entries(draft).some(([key, value]) => {
      if (key === 'accountGoals') return Array.isArray(value) && value.length > 0
      if (typeof value === 'boolean') return value
      return typeof value === 'string' && value.trim().length > 0
    })
  }

  const historyActions = usePersonaHistoryActions({
    context,
    actions,
    historyRef,
    snapshot,
    snapshotJson,
    lastSavedJsonRef,
    applyDraft,
    getDraftSource,
    onVerifiedSession: recordVerifiedSession,
    setHistoryDetailOpen,
    setSavingVersion,
    setSaveState,
    setSaveMessage,
  })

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
    // 新建即切换到空白人设：在途 intro 结果与待审候选必须作废。
    introRun.invalidateIntroRun()
    undo.clear()
    candidates.clear()
    fieldRevisionsRef.current = new Map()
    draftSourceRef.current = { kind: 'manual' }
    verifiedSessionRef.current = null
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
    setIntroEditKey(null)
    setIntroEditValue('')
    setPhase('questionnaire')
    setHistoryDetailOpen(false)
    setAlert('')
    introRun.setAiState('idle')
    introRun.setAiMessage('')
    setSaveState('idle')
    setSaveMessage('')
    setKnowledgeDoc(null)
    setDocumentDraft(null)
    setMemoryReceipt(null)
    archive.setArchiveOpen(false)
    archive.setArchiveBusy(false)
    archive.setKnowledgeError('')
    archive.setKnowledgeMessage('')
    memory.resetMemoryState()
    if (options.silent !== true) notify(actions, '已新建空白人设草稿；不会写入知识库或正式档案。', 'info')
  }

  const { saveIntroField, confirmIntroGroup } = usePersonaIntroEditing({
    actions,
    draft,
    introText,
    introConfirmed,
    introSource,
    introTab,
    introEditKey,
    introEditValue,
    materialIds,
    materials,
    rememberBefore: undo.rememberBefore,
    bumpFieldRevision,
    setDraft,
    setIntroConfirmed,
    setIntroSource,
    setIntroTab,
    setIntroEditKey,
  })

  const introFields = INTRO_GROUPS.flatMap((group) => group.fields)
  const filledIntroCount = introFields
    .filter((field) => !isIntroPending(introValueOf(draft, field.key))).length
  const activeIntroTab = introTab >= 0 && introTab < INTRO_GROUPS.length ? introTab : 0

  const applyReferenceState = (next: PersonaReferenceState): void => {
    setPersonaRefId(next.personaRefId)
    setProductRefId(next.productRefId)
    setMaterialIds([...next.materialIds])
  }
  const currentReferenceState: PersonaReferenceState = { personaRefId, productRefId, materialIds }
  const handleReferenceRemove = (kind: PersonaReferenceKind, id: string): void => {
    applyReferenceState(removePersonaReference(currentReferenceState, kind, id))
    notify(actions, `已移除${PERSONA_REFERENCE_KIND_LABELS[kind]}引用；当前草稿内容未改变。`, 'info')
  }
  const handleReferenceSelect = (kind: PersonaReferenceKind, id: string): void => {
    applyReferenceState(setPersonaReference(currentReferenceState, kind, id))
    notify(actions, `已更新本页${PERSONA_REFERENCE_KIND_LABELS[kind]}引用；尚未执行 AI 或保存版本。`, 'info')
  }

  const handlePersonaTarget = async (target: PersonaTarget): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const runningNow = introRun.isBusy()
    if (handoffBusyRef.current || runningNow) {
      return { ok: false, message: '当前有 AI 任务或另一份人设修改说明正在处理，请稍候再试；草稿、确认状态与正式档案保持不变。' }
    }
    if (referenceBlockedMessage) {
      return { ok: false, message: referenceBlockedMessage }
    }
    const targetSessionId = verifiedSessionRef.current
    if (!targetSessionId) {
      return {
        ok: false,
        message: '尚未绑定本作品已核验的原生会话；请先完成本页生成或从本页历史打开原会话，再使用「指哪改」。本地草稿保持不变。',
      }
    }
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      return await handoffPersonaTarget(
        {
          actions,
          context,
          personaTitle: personaTitleOf(snapshotRef.current),
          running: runningNow,
          targetSessionId,
          getTargetText: (nextTarget) => {
            if (nextTarget.kind === 'intro') return introTextRef.current
            if (nextTarget.kind === 'templateDraft') return documentDraftRef.current?.content ?? ''
            const fieldKey = nextTarget.fieldKey
            return fieldKey ? introValueOf(draftRef.current, fieldKey) : ''
          },
        },
        target,
      )
    } catch {
      return { ok: false, message: '未能把人设修改位置带到原生对话；当前草稿、确认状态与正式档案保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }
  const personaTargetHandler = typeof actions?.bringToConversation === 'function'
    ? handlePersonaTarget
    : undefined

  return (
    <RestoredRoot
      pageId="persona"
      className="persona-restored wb-ui"
      labelledBy={`${uid}-title`}
    >
      <RestoredHeader
        title="建立人设"
        titleId={`${uid}-title`}
        hideTopbarExtras
        leading={
          <StudioViewSwitch
            view={pageView}
            onChange={changePageView}
            historyCount={history.entries.length}
            ariaLabel="建立人设视图"
          />
        }
        compact={
          <StudioViewCompactSelect
            view={pageView}
            onChange={changePageView}
            historyCount={history.entries.length}
            ariaLabel="建立人设视图"
          />
        }
        actions={
          <div className="persona-header-actions">
            <span
              className="persona-header-current"
              data-persona-current=""
              data-persona-current-status={catalog.resolvedPersona.status}
              title={`当前人设：${catalog.currentPersonaTitle}`}
            >
              <span className="persona-header-current__label">当前人设</span>
              <strong className="persona-header-current__name">{catalog.currentPersonaTitle}</strong>
            </span>
            <Button
              variant="secondary"
              size="sm"
              data-persona-switch=""
              aria-expanded={templatePickerOpen}
              aria-controls={`${uid}-templates`}
              title="展开或收起人设模板与切换入口"
              onClick={() => {
                const next = !templatePickerOpen
                setTemplatePickerOpen(next)
                if (next) templateDrawerRef.current?.scrollIntoView({ block: 'center' })
              }}
            >
              <IconChevronDown size={14} />
              <span>切换人设</span>
            </Button>
            {aiAssistant}
            <Button
              variant="secondary"
              size="sm"
              data-persona-new=""
              onClick={() => createNewDraft()}
            >
              <IconPlus size={14} />
              <span>新建空白草稿</span>
            </Button>
            <PersonaMoreMenu
              moreMenuOpen={moreMenuOpen}
              moreMenuRef={moreMenuRef}
              onToggle={() => setMoreMenuOpen((v) => !v)}
              extras={topbarExtras}
              knowledgeDoc={knowledgeDoc}
              knowledgeMessage={archive.knowledgeMessage}
              onArchiveCreate={() => archive.openArchiveDialog('create')}
              onArchiveUpdate={knowledgeDoc ? () => archive.openArchiveDialog('update') : undefined}
              memoryReceipt={memoryReceipt ? { proposalId: memoryReceipt.proposalId, status: memoryReceipt.status } : null}
              onOpenMemory={memory.openMemoryPanel}
              savingVersion={savingVersion}
              historyStatus={history.status}
              onSaveDraft={() => { setMoreMenuOpen(false); void historyActions.saveCurrentVersion() }}
              onOpenHistory={() => { setHistoryDetailOpen(true); setMoreMenuOpen(false) }}
            />
          </div>
        }
      />

      <RestoredBody defaultWidth={1240} minWidth={640}>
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
            ...(memory.memoryMessage ? [{
              id: 'persona-memory-msg',
              tone: 'info' as const,
              text: memory.memoryMessage,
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
        <PersonaWorkspaceView
          uid={uid}
          targetDisabled={personaTargetBusy}
          targetBusy={targetHandoffBusy}
          onTarget={personaTargetHandler}
          templatePickerOpen={templatePickerOpen}
          templateDrawerRef={templateDrawerRef}
          currentPersonaTitle={catalog.currentPersonaTitle}
          filledIntroCount={filledIntroCount}
          onTemplateToggle={setTemplatePickerOpen}
          catalog={{
            catalogState: catalog.catalogState,
            catalogError: catalog.catalogError,
            catalog: catalog.catalog,
            templateInitState: catalog.templateInitState,
            templateInitError: catalog.templateInitError,
            resolvedPersona: catalog.resolvedPersona,
            personaPreference: catalog.personaPreference,
            personaActionBusy: catalog.personaActionBusy,
            roleList: catalog.roleList,
            templateList: catalog.templateList,
            onRefresh: (autoInit) => void catalog.refreshPersonaCatalog(autoInit === undefined ? {} : { autoInit }),
            onClearCurrent: catalog.clearCurrentPersona,
            onSelectRole: catalog.selectCurrentPersona,
            onUseTemplate: (template) => void catalog.useKnowledgeTemplate(template),
          }}
          historyDetailOpen={historyDetailOpen}
          onCloseHistory={() => setHistoryDetailOpen(false)}
          onOpenHistory={() => setHistoryDetailOpen(true)}
          history={{
            entries: history.entries,
            status: history.status,
            error: history.error,
            saving: history.saving,
            conflict: history.conflict,
            onSaveCurrent: () => void historyActions.saveCurrentVersion(),
            onRetry: () => void history.reload(),
            onRestore: historyActions.restoreEntry,
            onAdopt: (entry) => void historyActions.adoptEntry(entry),
            onContinue: historyActions.handleContinue,
            onReference: (entry) => void historyActions.handleReference(entry),
            onDelete: (id) => void historyActions.handleDeleteEntry(id),
            onClear: () => void historyActions.handleClearHistory(),
          }}
          documentDraft={documentDraft}
          archiveBusy={archive.archiveBusy}
          onNewDraft={() => createNewDraft()}
          onOpenArchive={() => archive.openArchiveDialog('create')}
          onDocumentContentChange={(content) => setDocumentDraft((previous) => (
            previous ? { ...previous, content } : previous
          ))}
          intro={{
            introText,
            aiState: introRun.aiState,
            aiMessage: introRun.aiMessage,
            onIntroChange: setIntroText,
            onClear: () => setIntroText(''),
            onGenerate: () => void introRun.runIntroSkill(),
            targetDisabled: personaTargetBusy,
            targetBusy: targetHandoffBusy,
            onTarget: personaTargetHandler,
          }}
          candidateReview={{
            items: candidates.reviewItems,
            onApply: candidates.apply,
            onDiscard: candidates.discard,
            onApplyAll: candidates.applyAll,
            onDiscardAll: candidates.discardAll,
          }}
          references={{
            rows: referenceRows,
            personaRefId,
            productRefId,
            materialIds,
            personas,
            products,
            materials,
            onRemove: handleReferenceRemove,
            onSelect: handleReferenceSelect,
          }}
          undo={{
            canUndo: undo.canUndo,
            label: undo.nextLabel,
            onUndo: () => {
              const label = undo.handleUndo()
              if (label) {
                notify(actions, `已撤销：${label}。当前草稿已恢复到操作前；历史版本与正式档案未改变。`, 'info')
              }
            },
          }}
          archiveCard={{
            draft,
            introConfirmed,
            introSource,
            activeIntroTab,
            onTabChange: setIntroTab,
            onEditField: (fieldKey, value) => {
              setIntroEditKey(fieldKey)
              setIntroEditValue(value)
            },
            onConfirmGroup: confirmIntroGroup,
          }}
        />
        <PersonaOverlays
          archive={{
            open: archive.archiveOpen,
            onClose: archive.cancelArchiveDialog,
            content: {
              uid,
              archiveMode: archive.archiveMode,
              knowledgeDoc,
              archiveDir: archive.archiveDir,
              archiveName: archive.archiveName,
              archiveContent,
              knowledgeError: archive.knowledgeError,
              archiveBusy: archive.archiveBusy,
              onDirChange: archive.setArchiveDir,
              onNameChange: archive.setArchiveName,
              onCancel: archive.cancelArchiveDialog,
              onConfirm: () => void archive.confirmPersonaArchive(),
            },
          }}
          memory={{
            open: memory.memoryPanelOpen,
            onClose: memory.closeMemoryPanel,
            content: {
              uid,
              loadState: memory.memoryLoadState,
              busy: memory.memoryBusy,
              entities: memory.memoryEntities,
              proposals: memory.memoryProposals,
              selectedEntityId: memory.memorySelectedEntityId,
              newEntityName: memory.memoryNewEntityName,
              creating: memory.memoryCreating,
              submitting: memory.memorySubmitting,
              loadError: memory.memoryLoadError,
              createError: memory.memoryCreateError,
              submitError: memory.memorySubmitError,
              proposalTitle: memory.memoryProposalTitle,
              proposalBody: memory.memoryProposalBody,
              selectedEntity: memory.selectedMemoryEntity,
              onLoad: () => void memory.loadMemorySnapshot(),
              onSelectEntity: (id) => {
                memory.setMemorySelectedEntityId(id)
                memory.setMemoryCreateError('')
                memory.setMemorySubmitError('')
              },
              onNewEntityNameChange: memory.setMemoryNewEntityName,
              onCreateEntity: () => void memory.createMemoryEntity(),
              onProposalTitleChange: memory.setMemoryProposalTitle,
              onProposalBodyChange: memory.setMemoryProposalBody,
              onCancel: memory.closeMemoryPanel,
              onSubmit: () => void memory.submitMemoryProposal(),
            },
          }}
          introField={{
            open: introEditKey !== null,
            title: introEditKey !== null
              ? (INTRO_FIELD_LABELS[introFieldIndexOf(introEditKey)] ?? '编辑人设字段')
              : '',
            value: introEditValue,
            onValueChange: setIntroEditValue,
            onCancel: () => setIntroEditKey(null),
            onConfirm: saveIntroField,
          }}
        />
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredPersonaStudio
