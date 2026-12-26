/**
 * 建立人设 studio page（六页重做）：左侧一句话自我介绍一次生成三组 12 项，
 * 右侧人设档案三组页签逐项编辑/确认。真实执行只走 `persona:intro`，
 * 草稿经 `useStudioHistory` 持久化，知识库归档与记忆提案仍为显式单独操作。
 *
 * 页面入口保留唯一草稿快照、保存队列与 intro 执行/竞态保护；目录读取、
 * 归档、记忆提案与历史动作见 persona/hooks/，受控视图见 persona/views/。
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
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import { useStudioTopbarExtras } from './shared/StudioTopbarExtras.tsx'
import { StudioToastStack } from './shared/StudioToast.tsx'
import { submitStudioAction } from '../studio-action.ts'
import { withPersonaDocumentKind } from '../../studio-knowledge/persona.ts'
import type {
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioFormState,
  StudioPageProps,
} from '../types.ts'
import restoredCss from './shared/restored.css'
import personaCss from './persona.css'
import personaWorkspaceCss from './persona-workspace.css'
import personaRedesignCss from './persona-redesign.css'
import personaRedesignToolsCss from './persona-redesign-tools.css'
import personaControlsCss from './shared/shared-controls.css'
import { Button, acquireSharedStyle } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import type {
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
  PROFILE_TEXT_MAX,
} from './persona/options.ts'
import {
  emptyDraft,
  emptyModuleValues,
  findRef,
  formatRef,
  initDraftFromContext,
  initMaterialIds,
  initPersonaRef,
  initProductRef,
  normalizePersonaDraft,
  profilePairs,
} from './persona/draft.ts'
import {
  buildPersonaArchiveMarkdown,
  personaSummaryOf,
  personaTitleOf,
} from './persona/archive.ts'
import {
  buildIntroEvidence,
  decodeIntroOutcome,
  introValueOf,
  isIntroPending,
  resolveIntroSources,
} from './persona/intro.ts'
import { IconChevronDown, IconPlus } from './persona/components/icons.tsx'
import { usePersonaCatalog } from './persona/hooks/usePersonaCatalog.ts'
import { usePersonaMemoryProposal } from './persona/hooks/usePersonaMemoryProposal.ts'
import { usePersonaArchive } from './persona/hooks/usePersonaArchive.ts'
import { usePersonaHistoryActions } from './persona/hooks/usePersonaHistoryActions.ts'
import { usePersonaIntroEditing } from './persona/hooks/usePersonaIntroEditing.ts'
import { PersonaWorkspaceView } from './persona/views/PersonaWorkspaceView.tsx'
import { PersonaOverlays } from './persona/views/PersonaOverlays.tsx'
import { PersonaMoreMenu } from './persona/views/PersonaMoreMenu.tsx'
import { handoffPersonaTarget } from './persona/target-handoff.ts'
import type { PersonaTarget } from './persona/target-draft.ts'

const PERSONA_PAGE_CSS = `${restoredCss}\n${personaCss}\n${personaWorkspaceCss}\n${personaRedesignCss}\n${personaRedesignToolsCss}\n${personaControlsCss}`

function personaAiSourceOf(outcome: StudioExecutionOutcome): StudioHistoryEntry<PersonaDraft>['source'] {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}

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
  const abortRef = useRef<AbortController | null>(null)
  const introRunRef = useRef(0)
  const mountedRef = useRef(true)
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
    draft, moduleValues, mode, phase, personaRefId, productRefId, materialIds, injectOn,
    selectedPositioning, selectedPackaging, knowledgeDoc, documentDraft, memoryReceipt,
    introText, introConfirmed, introSource,
  ])
  const snapshot = useMemo<PersonaDraft>(() => normalizePersonaDraft(rawSnapshot), [rawSnapshot])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const snapshotRef = useRef<PersonaDraft>(snapshot)
  snapshotRef.current = snapshot
  const introTextRef = useRef(introText)
  introTextRef.current = introText
  const draftRef = useRef(draft)
  draftRef.current = draft
  const documentDraftRef = useRef(documentDraft)
  documentDraftRef.current = documentDraft
  const aiStateRef = useRef(aiState)
  aiStateRef.current = aiState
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
    invalidateIntroRun,
    aiState,
    setAiState,
    setAiMessage,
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
    archive.setArchiveOpen(false)
    archive.setKnowledgeError('')
    archive.setKnowledgeMessage('')
    memory.resetMemoryState()
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [context, archive.setArchiveOpen, archive.setKnowledgeError, archive.setKnowledgeMessage, memory.resetMemoryState])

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
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, context?.studioStorage, persistSnapshot])

  useEffect(() => () => {
    abortRef.current?.abort()
    introRunRef.current += 1
  }, [])

  const archiveContent = useMemo(() => {
    if (documentDraft) {
      const fileTitle = archive.archiveName.trim().replace(/\.(?:md|markdown)$/i, '')
      return withPersonaDocumentKind(documentDraft.content, 'persona', fileTitle || personaTitleOf(snapshot))
    }
    return buildPersonaArchiveMarkdown(snapshot)
  }, [archive.archiveName, documentDraft, snapshot])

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

  const historyActions = usePersonaHistoryActions({
    context,
    actions,
    historyRef,
    snapshot,
    snapshotJson,
    lastSavedJsonRef,
    applyDraft,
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
    introEditIndex,
    introEditValue,
    materialIds,
    materials,
    setDraft,
    setIntroConfirmed,
    setIntroSource,
    setIntroTab,
    setIntroEditIndex,
    onAllConfirmed: () => void historyActions.saveCurrentVersion(),
  })

  const introFields = INTRO_GROUPS.flatMap((group) => group.fields)
  const filledIntroCount = introFields
    .filter((field) => !isIntroPending(introValueOf(draft, field.key))).length
  const activeIntroTab = introTab >= 0 && introTab < INTRO_GROUPS.length ? introTab : 0
  const personaTargetBusy = aiState === 'running' || aiState === 'pending'
  const handlePersonaTarget = async (target: PersonaTarget): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const runningNow = aiStateRef.current === 'running' || aiStateRef.current === 'pending'
    if (handoffBusyRef.current || runningNow) {
      return { ok: false, message: '当前有 AI 任务或另一份人设修改说明正在处理，请稍候再试；草稿、确认状态与正式档案保持不变。' }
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
          getTargetText: (nextTarget) => {
            if (nextTarget.kind === 'intro') return introTextRef.current
            if (nextTarget.kind === 'templateDraft') return documentDraftRef.current?.content ?? ''
            const index = nextTarget.fieldIndex
            if (typeof index !== 'number' || !Number.isInteger(index)
              || index < 0 || index >= introFields.length) return ''
            const field = introFields[index]
            return field ? introValueOf(draftRef.current, field.key) : ''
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
            aiState,
            aiMessage,
            onIntroChange: setIntroText,
            onClear: () => setIntroText(''),
            onGenerate: () => void runIntroSkill(),
            targetDisabled: personaTargetBusy,
            targetBusy: targetHandoffBusy,
            onTarget: personaTargetHandler,
          }}
          archiveCard={{
            draft,
            introConfirmed,
            introSource,
            activeIntroTab,
            onTabChange: setIntroTab,
            onEditField: (index, value) => {
              setIntroEditIndex(index)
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
            open: introEditIndex !== null,
            title: introEditIndex !== null ? (INTRO_FIELD_LABELS[introEditIndex] ?? '编辑人设字段') : '',
            value: introEditValue,
            onValueChange: setIntroEditValue,
            onCancel: () => setIntroEditIndex(null),
            onConfirm: saveIntroField,
          }}
        />
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredPersonaStudio
