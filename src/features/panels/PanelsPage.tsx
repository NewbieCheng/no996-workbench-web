import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  PAGE_REGISTRY,
  declaredOutputSlots,
  createPagePanelProposal,
  type PageId,
  type PanelActivity,
  type PanelField,
  type PanelOutput,
  type PanelProposal,
  type PanelSnapshot,
  type PanelSpec,
  type PanelWork,
  type SavePanelInput,
  type WorkCreateInput,
} from '../../../shared/panel-contract.ts'
import {
  BrainProposalCreateRequestSchema,
  type BrainProposalCreateRequest,
} from '../../../shared/brain-contract.ts'
import {
  Alert,
  Badge,
  DomainLoading,
  DomainShell,
  DomainTabs,
  EmptyState,
  formatLocalTime,
} from '../domain/DomainLayout.tsx'
import { openAssistant, useLocalAssistant } from '../ai-assistant/LocalAssistantProvider.tsx'
import { createPanelApi, describePanelError, newRequestId, type PanelApi } from './api.ts'
import {
  BLOCK_TYPE_OPTIONS,
  DEFAULT_RECEIVE_SOURCE,
  FIELD_KIND_OPTIONS,
  blockTypeLabel,
  buildHandoffText,
  cloneEditorDraft,
  createBlankEditorDraft,
  createBlockRow,
  createFieldRow,
  createRoleRow,
  createStepRow,
  draftToRaw,
  editorDraftFromProposal,
  editorDraftFromSpec,
  fieldKindLabel,
  filterLibraryPanels,
  groupOutputsBySlot,
  hasAnyInputText,
  outputSourceMeta,
  pageLabelOf,
  panelKindLabel,
  panelScopeLabel,
  panelSourceKindLabel,
  parseDependsOnText,
  serializeInputs,
  sortActivitiesLatestFirst,
  sortPanelsForLibrary,
  sortWorksByUpdatedDesc,
  toggleDependsOn,
  validateEditorDraft,
  workEditFields,
  workStatusMeta,
  worksForPanel,
  type EditorDraftNotice,
  type EditorIssue,
  type PanelEditorDraft,
  type ScopeFilter,
} from './model.ts'
import './panels.css'

export interface PanelsPageProps {
  /** Opens the right-side assistant with a draft text; the page never sends it automatically. */
  onOpenAssistant?: (draft?: string) => void
  /** Page used by "从本页模板新建" when no selected panel supplies a page binding. */
  initialPageId?: PageId
}

type RightTab = 'use' | 'receive' | 'history'
type DraftOrigin = 'none' | 'panel' | 'new'
type NoticeTone = 'ok' | 'warn' | 'danger' | 'info'

interface ReceiptState {
  workId: string
  slot: string
  slotVersion: number
  output: PanelOutput
}

const RIGHT_TABS: readonly { id: RightTab; label: string }[] = [
  { id: 'use', label: '使用' },
  { id: 'receive', label: '收稿' },
  { id: 'history', label: '历史' },
]

function opsLabel(pending: Readonly<Record<string, boolean>>, key: string, active: string, idle: string): string {
  return pending[key] ? active : idle
}

export default function PanelsPage({ onOpenAssistant, initialPageId }: PanelsPageProps = {}) {
  const { store } = useLocalAssistant()
  const api: PanelApi = useMemo(() => createPanelApi(store.getClient()), [store])

  /* ------------------------------ state ------------------------------ */
  const [snapshot, setSnapshot] = useState<PanelSnapshot | null>(null)
  const [pending, setPending] = useState<Record<string, boolean>>({})
  const [opError, setOpError] = useState<{ key: string; message: string; retry?: () => void } | null>(null)
  const [notice, setNotice] = useState<{ tone: NoticeTone; text: string } | null>(null)

  const [selectedPanelId, setSelectedPanelId] = useState<string | null>(null)
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null)
  const [draft, setDraft] = useState<PanelEditorDraft | null>(null)
  const [draftBaseline, setDraftBaseline] = useState<PanelEditorDraft | null>(null)
  const [draftOrigin, setDraftOrigin] = useState<DraftOrigin>('none')
  const [basePanelId, setBasePanelId] = useState<string | null>(null)
  const [baseRevision, setBaseRevision] = useState<number | null>(null)
  const [editorDirty, setEditorDirty] = useState(false)
  const [showEditorIssues, setShowEditorIssues] = useState(false)
  const [draftNotice, setDraftNotice] = useState<EditorDraftNotice | null>(null)
  const [deleteArmed, setDeleteArmed] = useState(false)

  const [search, setSearch] = useState('')
  const [pinnedOnly, setPinnedOnly] = useState(false)
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all')
  const [showArchived, setShowArchived] = useState(false)
  const [proposalText, setProposalText] = useState('')
  const [rightTab, setRightTab] = useState<RightTab>('use')

  const [newWorkName, setNewWorkName] = useState('')
  const [newWorkInputs, setNewWorkInputs] = useState<Record<string, string>>({})
  const [editWorkInputs, setEditWorkInputs] = useState<Record<string, string>>({})
  const [handoffText, setHandoffText] = useState('')
  const [receiveSlot, setReceiveSlot] = useState('')
  const [receiveText, setReceiveText] = useState('')
  const [receiveSource, setReceiveSource] = useState(DEFAULT_RECEIVE_SOURCE)
  const [receipt, setReceipt] = useState<ReceiptState | null>(null)
  const [archiveWorkArmed, setArchiveWorkArmed] = useState<string | null>(null)
  const [memoryCandidateBusy, setMemoryCandidateBusy] = useState<string | null>(null)
  const [memoryCandidateSaved, setMemoryCandidateSaved] = useState<string[]>([])

  const controllersRef = useRef(new Map<string, AbortController>())
  const seqRef = useRef(new Map<string, number>())
  const didInitialSelectRef = useRef(false)

  /* --------------------------- derived state --------------------------- */
  const snapshotPanels = snapshot?.panels
  const snapshotWorks = snapshot?.works
  const panels = useMemo(() => snapshotPanels ?? [], [snapshotPanels])
  const works = useMemo(() => snapshotWorks ?? [], [snapshotWorks])

  const selectedPanel = useMemo(
    () => panels.find((panel) => panel.id === selectedPanelId) ?? null,
    [panels, selectedPanelId],
  )
  const selectedWork = useMemo(
    () => works.find((work) => work.id === selectedWorkId) ?? null,
    [works, selectedWorkId],
  )
  const panelWorks = useMemo(
    () => (selectedPanel ? worksForPanel(works, selectedPanel.id) : []),
    [works, selectedPanel],
  )
  const activeLibraryPanels = useMemo(
    () => filterLibraryPanels(panels, { search, pinnedOnly, scope: scopeFilter, archived: 'exclude' }),
    [panels, search, pinnedOnly, scopeFilter],
  )
  const archivedLibraryPanels = useMemo(
    () => filterLibraryPanels(panels, { search, pinnedOnly: false, scope: scopeFilter, archived: 'only' }),
    [panels, search, scopeFilter],
  )
  const totalActiveCount = panels.filter((panel) => !panel.archived).length
  const totalArchivedCount = panels.filter((panel) => panel.archived).length
  const slotOptions = useMemo(
    () => (selectedPanel ? declaredOutputSlots(selectedPanel) : []),
    [selectedPanel],
  )
  const editFields = useMemo(
    () => (selectedPanel && selectedWork ? workEditFields(selectedPanel, selectedWork) : []),
    [selectedPanel, selectedWork],
  )
  const templatePageId: PageId | null = selectedPanel?.pageId ?? initialPageId ?? null
  const templatePageLabel = pageLabelOf(templatePageId)
  const allWorks = useMemo(() => sortWorksByUpdatedDesc(works), [works])
  const panelNameById = useMemo(() => new Map(panels.map((panel) => [panel.id, panel.name])), [panels])
  const activities: PanelActivity[] = useMemo(
    () => sortActivitiesLatestFirst(snapshot?.activities ?? []).slice(0, 60),
    [snapshot?.activities],
  )
  const selectablePanels = useMemo(() => {
    const active = sortPanelsForLibrary(panels.filter((panel) => !panel.archived))
    if (selectedPanel?.archived && !active.some((panel) => panel.id === selectedPanel.id)) {
      return [...active, selectedPanel]
    }
    return active
  }, [panels, selectedPanel])

  const editorValidation = useMemo(
    () => (draft ? validateEditorDraft(draft) : null),
    [draft],
  )
  const editorIssues: EditorIssue[] = useMemo(() => {
    if (!showEditorIssues) return []
    const validation = editorValidation
    if (!validation) return []
    return validation.ok ? [] : validation.issues
  }, [showEditorIssues, editorValidation])
  const invalidRowIds = useMemo(() => {
    const ids = new Set<string>()
    for (const issue of editorIssues) if (issue.rowId) ids.add(issue.rowId)
    return ids
  }, [editorIssues])
  const blockingDraft = draft !== null && (editorDirty || draftOrigin === 'new')
  const panelWorksCount = selectedPanel
    ? works.filter((work) => work.panelId === selectedPanel.id).length
    : 0

  /* ------------------------------ helpers ------------------------------ */
  function applyPanelToList(panel: PanelSpec): void {
    setSnapshot((prev) => {
      if (!prev) return prev
      const exists = prev.panels.some((item) => item.id === panel.id)
      return {
        ...prev,
        panels: exists
          ? prev.panels.map((item) => (item.id === panel.id ? panel : item))
          : [...prev.panels, panel],
      }
    })
  }

  function applyWorkToList(work: PanelWork): void {
    setSnapshot((prev) => {
      if (!prev) return prev
      const exists = prev.works.some((item) => item.id === work.id)
      return {
        ...prev,
        works: exists ? prev.works.map((item) => (item.id === work.id ? work : item)) : [...prev.works, work],
      }
    })
  }

  async function runOp<T>(
    key: string,
    task: (signal: AbortSignal) => Promise<T>,
    onSuccess: (result: T) => void,
    retry?: () => void,
    options: { quietError?: boolean } = {},
  ): Promise<void> {
    const previous = controllersRef.current.get(key)
    if (previous) previous.abort()
    const controller = new AbortController()
    controllersRef.current.set(key, controller)
    const seq = (seqRef.current.get(key) ?? 0) + 1
    seqRef.current.set(key, seq)
    setPending((prev) => ({ ...prev, [key]: true }))
    if (!options.quietError) {
      setOpError((current) => (current && current.key === key ? null : current))
    }
    try {
      const result = await task(controller.signal)
      if (
        controller.signal.aborted ||
        controllersRef.current.get(key) !== controller ||
        seqRef.current.get(key) !== seq
      ) {
        return
      }
      onSuccess(result)
    } catch (error) {
      if (
        controller.signal.aborted ||
        controllersRef.current.get(key) !== controller ||
        seqRef.current.get(key) !== seq
      ) {
        return
      }
      if (options.quietError) return
      setOpError({ key, message: describePanelError(error), retry })
    } finally {
      if (controllersRef.current.get(key) === controller) {
        controllersRef.current.delete(key)
        setPending((prev) => ({ ...prev, [key]: false }))
      }
    }
  }

  function resetWorkDrafts(): void {
    setSelectedWorkId(null)
    setEditWorkInputs({})
    setHandoffText('')
    setReceiveText('')
    setReceiveSource(DEFAULT_RECEIVE_SOURCE)
    setReceipt(null)
    setNewWorkName('')
    setNewWorkInputs({})
    setArchiveWorkArmed(null)
  }

  function describeUnsavedWorkDrafts(): string[] {
    const items: string[] = []
    if (hasAnyInputText(newWorkInputs) || newWorkName.trim() !== '') items.push('本次输入')
    if (receiveText.trim() !== '') items.push('收稿文本')
    if (selectedWork && handoffText.trim() !== '' && handoffText !== (selectedWork.handoffText ?? '')) {
      items.push('交接文本')
    }
    return items
  }

  function loadPanel(panel: PanelSpec): void {
    const fresh = editorDraftFromSpec(panel)
    setSelectedPanelId(panel.id)
    setDraft(fresh)
    setDraftBaseline(cloneEditorDraft(fresh))
    setDraftOrigin('panel')
    setBasePanelId(panel.id)
    setBaseRevision(panel.revision)
    setEditorDirty(false)
    setShowEditorIssues(false)
    setDraftNotice(null)
    setDeleteArmed(false)
    resetWorkDrafts()
    setReceiveSlot(declaredOutputSlots(panel)[0] ?? '')
  }

  function clearNewDraft(): void {
    setDraft(null)
    setDraftBaseline(null)
    setDraftOrigin('none')
    setBasePanelId(null)
    setBaseRevision(null)
    setEditorDirty(false)
    setShowEditorIssues(false)
    setDraftNotice(null)
    setDeleteArmed(false)
  }

  function selectFirstRemainingPanel(excludeId?: string): void {
    const current = snapshot?.panels ?? []
    const remaining = sortPanelsForLibrary(
      current.filter((panel) => !panel.archived && panel.id !== excludeId),
    )
    if (remaining[0]) loadPanel(remaining[0])
    else setSelectedPanelId(null)
  }

  function quietRefresh(): void {
    const requestId = newRequestId()
    const run = (): void => {
      void runOp(
        'snapshot',
        (signal) => api.snapshot(signal, requestId),
        (result) => {
          setSnapshot(result)
        },
        run,
        { quietError: true },
      )
    }
    run()
  }

  /* ------------------------------ actions ------------------------------ */
  function handleRefreshSnapshot(): void {
    const requestId = newRequestId()
    const run = (): void => {
      void runOp('snapshot', (signal) => api.snapshot(signal, requestId), (result) => {
        setSnapshot(result)
        if (selectedPanelId && !result.panels.some((panel) => panel.id === selectedPanelId)) {
          setSelectedPanelId(null)
          setSelectedWorkId(null)
          if (draftOrigin === 'panel' && basePanelId === selectedPanelId) clearNewDraft()
        } else if (
          selectedPanelId &&
          draftOrigin === 'panel' &&
          basePanelId === selectedPanelId &&
          !editorDirty
        ) {
          const panel = result.panels.find((item) => item.id === selectedPanelId)
          if (panel) {
            const fresh = editorDraftFromSpec(panel)
            setDraft(fresh)
            setDraftBaseline(cloneEditorDraft(fresh))
            setBaseRevision(panel.revision)
          }
        } else if (selectedPanelId && draftOrigin === 'panel' && editorDirty) {
          const panel = result.panels.find((item) => item.id === selectedPanelId)
          if (panel && panel.revision !== baseRevision) {
            setNotice({
              tone: 'warn',
              text: `面板已更新到修订 v${panel.revision}；你的草稿仍保留。保存前请确认差异，基于旧修订的保存会被服务端拒绝。`,
            })
          }
        }
        if (selectedWorkId && !result.works.some((work) => work.id === selectedWorkId)) {
          setSelectedWorkId(null)
        }
        setNotice((prev) =>
          prev && prev.tone === 'warn'
            ? prev
            : { tone: 'info', text: '已刷新本地快照（模板、工作与活动）。' },
        )
      }, run)
    }
    run()
  }

  function trySelectPanel(panelId: string): void {
    const panel = snapshot?.panels.find((item) => item.id === panelId)
    if (!panel) return
    if (draft && blockingDraft) {
      setNotice({
        tone: 'warn',
        text: '中间草稿还有未保存内容；请先保存，或点击“放弃草稿/放弃修改”后再切换面板。',
      })
      return
    }
    if (selectedPanelId === panelId) return
    const cleared = describeUnsavedWorkDrafts()
    loadPanel(panel)
    if (cleared.length > 0) {
      setNotice({
        tone: 'info',
        text: `已切换面板；未保存的${cleared.join('、')}已清空（每次新建本次工作都从空表单开始）。`,
      })
    } else {
      setNotice(null)
    }
  }

  function handleCreateBlank(): void {
    if (draft && blockingDraft) {
      setNotice({
        tone: 'warn',
        text: '当前草稿尚未保存；请先保存，或点击“放弃草稿/放弃修改”后再新建。',
      })
      return
    }
    const cleared = selectedPanelId ? describeUnsavedWorkDrafts() : []
    const fresh = createBlankEditorDraft(null)
    setDraft(fresh)
    setDraftBaseline(cloneEditorDraft(fresh))
    setDraftOrigin('new')
    setBasePanelId(null)
    setBaseRevision(null)
    setEditorDirty(false)
    setShowEditorIssues(false)
    setDraftNotice({
      text: '空白草稿：填写名称、字段、区块、岗位与步骤后，点击“保存为我的面板”才会写入本机。',
      missing: [],
      generatedBy: 'blank',
    })
    setDeleteArmed(false)
    setSelectedPanelId(null)
    resetWorkDrafts()
    setReceiveSlot('')
    setNotice({
      tone: 'info',
      text:
        cleared.length > 0
          ? `已新建空白草稿；未保存的${cleared.join('、')}已清空。`
          : '已新建空白草稿；保存后才会出现在左侧面板库。',
    })
  }

  function handleCreateFromPageTemplate(): void {
    if (draft && blockingDraft) {
      setNotice({
        tone: 'warn',
        text: '当前草稿尚未保存；请先保存，或点击“放弃草稿/放弃修改”后再从本页模板新建。',
      })
      return
    }
    if (!templatePageId || !templatePageLabel) {
      setNotice({
        tone: 'warn',
        text: '没有可用的来源页面：请先打开带页面来源的面板，或从具体业务页进入我的面板。',
      })
      return
    }
    let proposal: PanelProposal
    try {
      proposal = createPagePanelProposal(templatePageId)
    } catch (error) {
      setOpError({ key: 'template', message: describePanelError(error) })
      return
    }
    const pageLabel = templatePageLabel
    const localDraft = editorDraftFromProposal(proposal)
    const requestId = newRequestId()
    const payload: SavePanelInput = { requestId, ...draftToRaw(localDraft) }
    const cleared = describeUnsavedWorkDrafts()
    const run = (): void => {
      void runOp('template', (signal) => api.savePanel(payload, signal), (result) => {
        applyPanelToList(result)
        loadPanel(result)
        setInstanceGranted()
        setNotice({
          tone: 'ok',
          text: `已从「${pageLabel}」页面模板创建面板「${result.name}」（修订 v${result.revision}，本地规则建议，未调用模型）${cleared.length > 0 ? `；未保存的${cleared.join('、')}已清空` : ''}。`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function setInstanceGranted(): void {
    didInitialSelectRef.current = true
  }

  function handleProposeFromText(): void {
    if (draft && blockingDraft) {
      setNotice({
        tone: 'warn',
        text: '当前草稿尚未保存；请先保存，或点击“放弃草稿/放弃修改”后再生成新草案。',
      })
      return
    }
    const text = proposalText.trim()
    if (text === '') {
      setNotice({ tone: 'warn', text: '请先输入想做成面板的做法描述，再生成草案。' })
      return
    }
    const requestId = newRequestId()
    const payload = { requestId, text, pageId: templatePageId }
    const run = (): void => {
      void runOp('proposal', (signal) => api.proposalFromText(payload, signal), (proposal) => {
        const fresh = editorDraftFromProposal(proposal)
        const cleared = describeUnsavedWorkDrafts()
        clearNewDraft()
        setDraft(fresh)
        setDraftBaseline(cloneEditorDraft(fresh))
        setDraftOrigin('new')
        setDraftNotice({
          text: proposal.notice,
          missing: proposal.missing,
          generatedBy: proposal.generatedBy,
        })
        setSelectedPanelId(null)
        resetWorkDrafts()
        setReceiveSlot('')
        setInstanceGranted()
        setNotice({
          tone: 'info',
          text: `已生成可编辑草案（本地规则草案，未调用模型）；请检查并在中间保存。${cleared.length > 0 ? `未保存的${cleared.join('、')}已清空。` : ''}`,
        })
      }, run)
    }
    run()
  }

  function handleDraftChange(updater: (current: PanelEditorDraft) => PanelEditorDraft): void {
    setDraft((prev) => (prev ? updater(prev) : prev))
    setEditorDirty(true)
    setDeleteArmed(false)
  }

  function handleDiscard(): void {
    if (!draft) return
    if (draftOrigin === 'panel') {
      if (!draftBaseline) return
      setDraft(cloneEditorDraft(draftBaseline))
      setEditorDirty(false)
      setShowEditorIssues(false)
      setDeleteArmed(false)
      setNotice({ tone: 'info', text: '已放弃未保存的修改，草稿恢复为已保存版本。' })
      return
    }
    clearNewDraft()
    const first = sortPanelsForLibrary((snapshot?.panels ?? []).filter((panel) => !panel.archived))[0]
    if (first) {
      loadPanel(first)
      setNotice({ tone: 'info', text: `已放弃未保存草稿，并载入「${first.name}」。` })
    } else {
      setSelectedPanelId(null)
      resetWorkDrafts()
      setReceiveSlot('')
      setNotice({ tone: 'info', text: '已放弃未保存草稿；可从左侧新建面板。' })
    }
  }

  function handleSave(): void {
    if (!draft) return
    const validation = validateEditorDraft(draft)
    if (!validation.ok || !validation.value) {
      setShowEditorIssues(true)
      setNotice(null)
      return
    }
    const value = validation.value
    const requestId = newRequestId()
    const payload: SavePanelInput = {
      requestId,
      ...(basePanelId !== null && baseRevision !== null
        ? { id: basePanelId, expectedRevision: baseRevision }
        : {}),
      name: value.name,
      description: value.description,
      kind: value.kind,
      scope: value.scope,
      projectId: value.projectId,
      pageId: value.pageId,
      sourceKind: value.sourceKind,
      fields: value.fields,
      blocks: value.blocks,
      roles: value.roles,
      steps: value.steps,
      defaultView: value.defaultView,
    }
    const wasSamePanel = basePanelId !== null && basePanelId === selectedPanelId
    const run = (): void => {
      void runOp('save', (signal) => api.savePanel(payload, signal), (result) => {
        applyPanelToList(result)
        const fresh = editorDraftFromSpec(result)
        const cleared = wasSamePanel ? [] : describeUnsavedWorkDrafts()
        setSelectedPanelId(result.id)
        setDraft(fresh)
        setDraftBaseline(cloneEditorDraft(fresh))
        setDraftOrigin('panel')
        setBasePanelId(result.id)
        setBaseRevision(result.revision)
        setEditorDirty(false)
        setShowEditorIssues(false)
        setDraftNotice(null)
        setDeleteArmed(false)
        if (!wasSamePanel) {
          resetWorkDrafts()
          setReceiveSlot(declaredOutputSlots(result)[0] ?? '')
        }
        setInstanceGranted()
        setNotice({
          tone: 'ok',
          text: `已保存「${result.name}」为修订 v${result.revision}（${result.id}）。${!wasSamePanel ? '右侧现在可以新建本次工作。' : ''}${cleared.length > 0 ? `未保存的${cleared.join('、')}已清空。` : ''}`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleTogglePin(): void {
    const panel = selectedPanel
    if (!panel) return
    setDeleteArmed(false)
    const requestId = newRequestId()
    const payload = {
      requestId,
      id: panel.id,
      expectedRevision: panel.revision,
      pinned: !panel.pinned,
    }
    const run = (): void => {
      void runOp('pin', (signal) => api.pinPanel(payload, signal), (result) => {
        applyPanelToList(result)
        if (basePanelId === result.id) setBaseRevision(result.revision)
        setNotice({
          tone: 'ok',
          text: `${result.pinned ? '已固定' : '已取消固定'}「${result.name}」（修订 v${result.revision}）。`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleToggleArchive(): void {
    const panel = selectedPanel
    if (!panel) return
    setDeleteArmed(false)
    const requestId = newRequestId()
    const payload = {
      requestId,
      id: panel.id,
      expectedRevision: panel.revision,
      archived: !panel.archived,
    }
    const run = (): void => {
      void runOp('archive', (signal) => api.archivePanel(payload, signal), (result) => {
        applyPanelToList(result)
        if (basePanelId === result.id) setBaseRevision(result.revision)
        setNotice({
          tone: 'ok',
          text: `${result.archived ? '已归档' : '已恢复'}面板「${result.name}」（修订 v${result.revision}）。${result.archived ? '历史工作继续保留；恢复后才能编辑或新建本次工作。' : ''}`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleRestorePanel(panelId: string): void {
    const panel = snapshot?.panels.find((item) => item.id === panelId)
    if (!panel || !panel.archived) return
    const requestId = newRequestId()
    const payload = {
      requestId,
      id: panel.id,
      expectedRevision: panel.revision,
      archived: false,
    }
    const run = (): void => {
      void runOp('archive', (signal) => api.archivePanel(payload, signal), (result) => {
        applyPanelToList(result)
        if (basePanelId === result.id) setBaseRevision(result.revision)
        setNotice({
          tone: 'ok',
          text: `已恢复面板「${result.name}」（修订 v${result.revision}）。`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleDuplicatePanel(): void {
    const panel = selectedPanel
    if (!panel) return
    setDeleteArmed(false)
    const requestId = newRequestId()
    const payload = { requestId, id: panel.id }
    const dirty = editorDirty
    const run = (): void => {
      void runOp('duplicate', (signal) => api.duplicatePanel(payload, signal), (result) => {
        applyPanelToList(result)
        setNotice({
          tone: 'ok',
          text: `已复制为「${result.name}」（新面板，修订 v${result.revision}）${dirty ? '；复制的是已保存版本，不包含未保存修改' : ''}。`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleDeletePanel(): void {
    const panel = selectedPanel
    if (!panel) return
    if (editorDirty) {
      setDeleteArmed(false)
      setNotice({ tone: 'warn', text: '当前面板有未保存修改；请先保存或放弃修改，再删除面板。' })
      return
    }
    const count = works.filter((work) => work.panelId === panel.id).length
    if (count > 0) {
      setDeleteArmed(false)
      setNotice({
        tone: 'warn',
        text: `该面板还有 ${count} 份本次工作记录，不能删除；请改用归档，历史工作会继续保留。`,
      })
      return
    }
    if (!deleteArmed) {
      setDeleteArmed(true)
      setNotice({
        tone: 'warn',
        text: `再次点击“确认删除”将删除面板「${panel.name}」（无工作记录）；此操作不可撤销。`,
      })
      return
    }
    const requestId = newRequestId()
    const payload = { requestId, id: panel.id, expectedRevision: panel.revision }
    const run = (): void => {
      void runOp('delete', (signal) => api.deletePanel(payload, signal), (result) => {
        if (!result.deleted) return
        setSnapshot((prev) =>
          prev ? { ...prev, panels: prev.panels.filter((item) => item.id !== result.id) } : prev,
        )
        setDeleteArmed(false)
        if (selectedPanelId === result.id) {
          clearNewDraft()
          resetWorkDrafts()
          setReceiveSlot('')
          selectFirstRemainingPanel(result.id)
        }
        setNotice({ tone: 'ok', text: '已删除该面板（删除前确认无本次工作记录）。' })
        quietRefresh()
      }, run)
    }
    run()
  }

  /* ----------------------------- work actions ----------------------------- */
  function handleCreateWork(): void {
    const panel = selectedPanel
    if (!panel) return
    if (panel.archived) {
      setNotice({ tone: 'warn', text: '面板已归档，恢复后才能新建本次工作。' })
      return
    }
    const requestId = newRequestId()
    const name = newWorkName.trim()
    const payload: WorkCreateInput = {
      requestId,
      panelId: panel.id,
      inputs: serializeInputs(panel.fields, newWorkInputs),
    }
    if (name !== '') payload.name = name
    if (panel.scope === 'project' && panel.projectId !== null) payload.projectId = panel.projectId
    const run = (): void => {
      void runOp('work.create', (signal) => api.workCreate(payload, signal), (result) => {
        applyWorkToList(result)
        setSelectedWorkId(result.id)
        setEditWorkInputs({ ...result.inputs })
        setHandoffText(result.handoffText ?? '')
        setReceiveText('')
        setReceipt(null)
        setNewWorkName('')
        setNewWorkInputs({})
        setInstanceGranted()
        setNotice({
          tone: 'ok',
          text: `已新建本次工作「${result.name}」（工作修订 v${result.revision}，状态：${workStatusMeta(result.status).label}）；下一次新建仍从空表单开始。`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleSelectWork(workId: string): boolean {
    const work = snapshot?.works.find((item) => item.id === workId)
    if (!work) return false
    const panel = snapshot?.panels.find((item) => item.id === work.panelId)
    if (!panel) {
      setNotice({ tone: 'warn', text: '该本次工作引用的面板已不存在，无法打开。' })
      return false
    }
    if (selectedPanelId === panel.id && selectedWorkId === workId) return true
    if (selectedPanelId !== panel.id) {
      if (draft && blockingDraft) {
        setNotice({
          tone: 'warn',
          text: '中间草稿还有未保存内容；请先保存，或点击“放弃草稿/放弃修改”后再打开其他面板的工作。',
        })
        return false
      }
      const cleared = describeUnsavedWorkDrafts()
      loadPanel(panel)
      if (cleared.length > 0) {
        setNotice({
          tone: 'info',
          text: `已切换面板；未保存的${cleared.join('、')}已清空。`,
        })
      }
    } else if (selectedWork && selectedWork.id !== workId) {
      const unsaved: string[] = []
      if (receiveText.trim() !== '') unsaved.push('收稿文本')
      if (handoffText.trim() !== '' && handoffText !== (selectedWork.handoffText ?? '')) unsaved.push('交接文本')
      if (unsaved.length > 0) {
        setNotice({ tone: 'info', text: `已切换本次工作；未保存的${unsaved.join('、')}已清空。` })
      }
    }
    setSelectedWorkId(workId)
    setEditWorkInputs({ ...work.inputs })
    setHandoffText(work.handoffText ?? '')
    setReceiveText('')
    setArchiveWorkArmed(null)
    return true
  }

  function handleOpenWorkFromHistory(workId: string): void {
    if (handleSelectWork(workId)) setRightTab('use')
  }

  function handleSaveWorkInputs(): void {
    const panel = selectedPanel
    const work = selectedWork
    if (!panel || !work) return
    if (work.status === 'archived') {
      setNotice({ tone: 'warn', text: '本次工作已归档，不能修改输入。' })
      return
    }
    const requestId = newRequestId()
    const payload = {
      requestId,
      workId: work.id,
      expectedRevision: work.revision,
      inputs: serializeInputs(editFields, editWorkInputs),
    }
    const run = (): void => {
      void runOp('work.update', (signal) => api.workUpdate(payload, signal), (result) => {
        applyWorkToList(result)
        setEditWorkInputs({ ...result.inputs })
        setNotice({
          tone: 'ok',
          text: `已保存本次工作输入（工作修订 v${result.revision}，状态：${workStatusMeta(result.status).label}）。`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleReloadWorks(): void {
    const panel = selectedPanel
    if (!panel) return
    const panelId = panel.id
    const requestId = newRequestId()
    const run = (): void => {
      void runOp('work.list', (signal) => api.workList({ requestId, panelId }, signal), (list) => {
        setSnapshot((prev) =>
          prev
            ? {
                ...prev,
                works: [...prev.works.filter((work) => work.panelId !== panelId), ...list],
              }
            : prev,
        )
        if (
          selectedWorkId &&
          !list.some((work) => work.id === selectedWorkId) &&
          (snapshot?.works ?? []).some(
            (work) => work.id === selectedWorkId && work.panelId === panelId,
          )
        ) {
          setSelectedWorkId(null)
        }
        setNotice({ tone: 'ok', text: `已刷新工作列表（${list.length} 条）。` })
      }, run)
    }
    run()
  }

  function handleReloadWork(workId: string): void {
    const requestId = newRequestId()
    const run = (): void => {
      void runOp('work.get', (signal) => api.workGet({ requestId, workId }, signal), (result) => {
        applyWorkToList(result)
        if (selectedWorkId === result.id) {
          setEditWorkInputs({ ...result.inputs })
          setHandoffText(result.handoffText ?? '')
          setReceipt(null)
        }
        setNotice({
          tone: 'ok',
          text: `已重新读取本次工作「${result.name}」（工作修订 v${result.revision}）。`,
        })
      }, run)
    }
    run()
  }

  function handleArchiveWork(workId: string): void {
    const work = snapshot?.works.find((item) => item.id === workId)
    if (!work || work.status === 'archived') return
    const requestId = newRequestId()
    const payload = { requestId, workId: work.id, expectedRevision: work.revision }
    const run = (): void => {
      void runOp('work.archive', (signal) => api.workArchive(payload, signal), (result) => {
        applyWorkToList(result)
        setArchiveWorkArmed(null)
        setNotice({
          tone: 'ok',
          text: `已归档本次工作「${result.name}」（工作修订 v${result.revision}）；输入与交付记录保留为只读。`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  /* --------------------------- handoff actions --------------------------- */
  function handleGenerateHandoff(): void {
    if (!selectedPanel || !selectedWork) return
    setHandoffText(buildHandoffText(selectedPanel, selectedWork))
    setNotice({
      tone: 'info',
      text: '已根据本次输入与交付生成交接文本草稿（尚未保存、未发送）；可继续编辑后保存或带入右栏。',
    })
  }

  function handleSaveHandoff(): void {
    const work = selectedWork
    if (!work) return
    if (work.status === 'archived') {
      setNotice({ tone: 'warn', text: '本次工作已归档，不能保存交接文本。' })
      return
    }
    const text = handoffText
    if (text.trim() === '') {
      setNotice({ tone: 'warn', text: '交接文本为空；请先生成或填写后再保存。' })
      return
    }
    const requestId = newRequestId()
    const payload = { requestId, workId: work.id, expectedRevision: work.revision, text }
    const run = (): void => {
      void runOp('work.handoff', (signal) => api.workHandoff(payload, signal), (result) => {
        applyWorkToList(result)
        setHandoffText(result.handoffText ?? '')
        setNotice({ tone: 'ok', text: '已保存交接文本（未发送；不会自动派发）。' })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleOpenAssistantDraft(): void {
    const work = selectedWork
    if (!work) return
    if (work.status === 'archived') {
      setNotice({ tone: 'warn', text: '本次工作已归档，不能带入右栏。' })
      return
    }
    const text = handoffText
    if (text.trim() === '') {
      setNotice({ tone: 'warn', text: '请先生成或填写交接文本，再带入右栏。' })
      return
    }
    const requestId = newRequestId()
    const payload = { requestId, workId: work.id, expectedRevision: work.revision, text }
    const run = (): void => {
      void runOp('work.handoff', (signal) => api.workHandoff(payload, signal), (result) => {
        applyWorkToList(result)
        const savedText = result.handoffText ?? text
        setHandoffText(savedText)
        try {
          if (onOpenAssistant) onOpenAssistant(savedText)
          else openAssistant({ draft: savedText })
          setNotice({
            tone: 'ok',
            text: '已保存交接文本并把草稿带入右侧助手（未发送）；请在右栏核对后手动发送。',
          })
        } catch {
          setOpError({
            key: 'work.handoff',
            message: '交接文本已保存，但打开右侧助手失败；可手动打开助手后粘贴已保存的交接文本。',
          })
        }
        quietRefresh()
      }, run)
    }
    run()
  }

  /* --------------------------- receive actions --------------------------- */
  function handleReceive(): void {
    const work = selectedWork
    if (!work) return
    if (work.status === 'archived') {
      setNotice({ tone: 'warn', text: '本次工作已归档，不能继续收稿。' })
      return
    }
    const slot = receiveSlot || slotOptions[0] || ''
    if (slot === '') {
      setNotice({
        tone: 'warn',
        text: '当前面板没有声明可收稿的输出槽：请在设计器添加带输出槽的步骤，或为快捷面板添加类型为“输出交付区”的区块（id 即槽位）。',
      })
      return
    }
    if (receiveText.trim() === '') {
      setNotice({ tone: 'warn', text: '请填写或粘贴要接收的交付文本。' })
      return
    }
    const source = receiveSource.trim() === '' ? DEFAULT_RECEIVE_SOURCE : receiveSource.trim()
    const requestId = newRequestId()
    const payload = {
      requestId,
      workId: work.id,
      expectedRevision: work.revision,
      slot,
      text: receiveText,
      source,
    }
    const run = (): void => {
      void runOp('work.receive', (signal) => api.workReceive(payload, signal), (result) => {
        applyWorkToList(result.work)
        setReceipt({
          workId: result.work.id,
          slot: result.output.slot,
          slotVersion: result.slotVersion,
          output: result.output,
        })
        setReceiveText('')
        setNotice({
          tone: 'ok',
          text: `已接收交付到槽位「${result.output.slot}」第 ${result.slotVersion} 版（来源：${result.output.source}）；仅写入本次工作版本历史，尚未回填原页面。`,
        })
        quietRefresh()
      }, run)
    }
    run()
  }

  function handleCopyOutput(text: string): void {
    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== 'function'
    ) {
      setNotice({
        tone: 'danger',
        text: '当前环境不支持剪贴板复制；请手动选中交付文本复制，并到来源页面粘贴、校对。',
      })
      return
    }
    const failCopy = (): void => {
      setNotice({
        tone: 'danger',
        text: '复制失败（剪贴板不可用或被拒绝）；请手动选中文本复制，再到来源页面粘贴并校对。',
      })
    }
    try {
      void navigator.clipboard.writeText(text).then(
        () => {
          setNotice({
            tone: 'ok',
            text: '已复制为回填稿。请到来源页面手动粘贴并校对；本页不会自动修改原页面控件，也不会自动发布。',
          })
        },
        failCopy,
      )
    } catch {
      failCopy()
    }
  }

  /** 面板输出版本 → 我的记忆待确认提案；只创建候选，不写正式记忆、不改规则、不调用模型。 */
  async function handleSaveOutputAsMemory(
    work: PanelWork,
    slotName: string,
    output: PanelOutput,
    key: string,
  ): Promise<void> {
    if (memoryCandidateBusy !== null || memoryCandidateSaved.includes(key)) return
    const text = output.text.trim()
    if (text === '') {
      setNotice({ tone: 'danger', text: '这份输出没有正文，不能存为记忆候选。' })
      return
    }
    const request: BrainProposalCreateRequest = {
      requestId: newRequestId(),
      title: `${work.name} · ${slotName}`.slice(0, 100),
      body: text.slice(0, 60_000),
      sourceKind: 'manual',
      sourceText: text.slice(0, 8_000),
      rationale: `来自面板工作「${work.name}」槽位「${slotName}」的手动输出，由我选择存为待确认记忆候选。`.slice(0, 400),
    }
    const checked = BrainProposalCreateRequestSchema.safeParse(request)
    if (!checked.success) {
      setNotice({
        tone: 'danger',
        text: `输出内容不能创建记忆候选：${checked.error.issues[0]?.message ?? '请检查内容与长度'}`,
      })
      return
    }
    const controller = new AbortController()
    setMemoryCandidateBusy(key)
    try {
      await api.createMemoryProposal(checked.data, controller.signal)
      setMemoryCandidateSaved((prev) => (prev.includes(key) ? prev : [...prev, key]))
      setNotice({
        tone: 'ok',
        text: '已存为记忆候选（待确认）。请到“我的记忆 → 待确认”审核并接受后才会写入正式记忆；不会自动改写规则，也不会调用模型。',
      })
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('no996:brain-updated'))
    } catch (error) {
      setNotice({
        tone: 'danger',
        text: `保存记忆候选失败：${describePanelError(error)} 不会自动重试或改写正式记忆。`,
      })
    } finally {
      setMemoryCandidateBusy(null)
    }
  }

  /* ------------------------------ effects ------------------------------ */
  useEffect(() => {
    const requestId = newRequestId()
    const run = (): void => {
      void runOp('snapshot', (signal) => api.snapshot(signal, requestId), (result) => {
        setSnapshot(result)
        if (!didInitialSelectRef.current) {
          didInitialSelectRef.current = true
          const first = sortPanelsForLibrary(result.panels.filter((panel) => !panel.archived))[0]
          if (first) loadPanel(first)
        }
      }, run)
    }
    run()
    return () => {
      for (const controller of controllersRef.current.values()) controller.abort()
      controllersRef.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selectedWork) {
      setEditWorkInputs({})
      setHandoffText('')
      return
    }
    setEditWorkInputs({ ...selectedWork.inputs })
    setHandoffText(selectedWork.handoffText ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWork?.id])

  useEffect(() => {
    setReceiveSlot((current) => (current && slotOptions.includes(current) ? current : slotOptions[0] ?? ''))
  }, [slotOptions])

  useEffect(() => {
    if (!receipt) return
    if (receipt.workId !== selectedWork?.id) setReceipt(null)
  }, [selectedWork?.id, receipt])

  /* ------------------------------ render ------------------------------ */
  const rightTabLabels: Record<RightTab, string> = {
    use: '使用本次工作',
    receive: '收稿与版本',
    history: '历史与活动',
  }

  function renderFieldControl(
    field: PanelField,
    value: string,
    onChange: (next: string) => void,
    idPrefix: string,
    disabled: boolean,
  ): ReactNode {
    const id = `${idPrefix}-${field.key}`
    const common = {
      id,
      className: field.kind === 'textarea' || field.kind === 'checklist' ? 'domain-textarea' : field.kind === 'select' ? 'domain-select' : 'domain-input',
      value,
      disabled,
      'aria-required': field.required || undefined,
      'aria-label': `${field.label}${field.required ? '（必填）' : ''}`,
    }
    let control: ReactNode
    if (field.kind === 'textarea' || field.kind === 'checklist') {
      control = (
        <textarea
          {...common}
          rows={field.kind === 'checklist' ? 3 : 2}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      )
    } else if (field.kind === 'select') {
      control = (
        <select {...common} onChange={(event) => onChange(event.target.value)}>
          <option value="">{field.required ? '请选择…' : '（不选）'}</option>
          {(field.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      )
    } else {
      control = (
        <input
          {...common}
          type={field.kind === 'number' ? 'number' : 'text'}
          step={field.kind === 'number' ? 'any' : undefined}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      )
    }
    return (
      <div className="panels-work-field" key={field.key}>
        <label className="panels-field-label" htmlFor={id}>
          {field.label}
          {field.required ? <span className="panels-required" aria-hidden="true"> *</span> : null}
        </label>
        {control}
        <span className="panels-input-meta">
          键：{field.key} · {fieldKindLabel(field.kind)}
          {field.kind === 'checklist' ? '（清单每行一条，按文本保存）' : ''}
        </span>
      </div>
    )
  }

  return (
    <DomainShell
      className="panels-page"
      eyebrow="本地工作台 · 我的面板"
      title="我的面板"
      description="把做事方法存成可复用的面板模板：左侧管理面板库，中间设计模板，右侧填入本次值、接收交付并查看历史。数据只保存在本机；本页不调用模型，也不会自动发送或改写原页面控件。"
      actions={
        <>
          <Badge tone="ok">本机存储</Badge>
          <Badge tone="neutral">不调用模型</Badge>
          <button
            type="button"
            className="panels-btn"
            onClick={handleRefreshSnapshot}
            disabled={pending.snapshot === true}
            aria-busy={pending.snapshot === true || undefined}
          >
            {pending.snapshot ? '刷新中…' : '刷新快照'}
          </button>
        </>
      }
    >
      {opError ? (
        <Alert tone="danger" role="alert">
          <div className="panels-alert-row">
            <span>{opError.message}</span>
            <span className="panels-alert-actions">
              {opError.retry ? (
                <button
                  type="button"
                  className="panels-btn panels-btn--sm"
                  onClick={() => {
                    const retry = opError.retry
                    setOpError(null)
                    retry?.()
                  }}
                >
                  重试
                </button>
              ) : null}
              <button
                type="button"
                className="panels-btn panels-btn--sm panels-btn--ghost"
                onClick={() => setOpError(null)}
              >
                关闭
              </button>
            </span>
          </div>
        </Alert>
      ) : null}
      {notice ? (
        <Alert tone={notice.tone === 'ok' ? 'ok' : notice.tone === 'warn' ? 'warn' : notice.tone === 'danger' ? 'danger' : 'info'} role={notice.tone === 'danger' ? 'alert' : 'status'}>
          <div className="panels-alert-row">
            <span>{notice.text}</span>
            <button
              type="button"
              className="panels-btn panels-btn--sm panels-btn--ghost"
              onClick={() => setNotice(null)}
            >
              关闭
            </button>
          </div>
        </Alert>
      ) : null}

      {snapshot === null ? (
        opError && opError.key === 'snapshot' ? (
          <EmptyState
            title="尚未读取到面板数据"
            description="请检查本地服务连接后重试；本页只展示本机真实数据，不会用样例填充。"
            actions={
              <button type="button" className="panels-btn panels-btn--primary" onClick={handleRefreshSnapshot}>
                重新读取
              </button>
            }
          />
        ) : (
          <DomainLoading label="正在读取我的面板…" />
        )
      ) : (
        <div className="panels-layout">
          {/* ============================ 左：面板库 ============================ */}
          <section className="panels-card panels-library" aria-label="面板库">
            <header className="panels-card__head">
              <div>
                <h2 className="panels-card__title">面板库</h2>
                <p className="panels-card__meta">
                  未归档 {totalActiveCount} 个 · 已归档 {totalArchivedCount} 个
                </p>
              </div>
            </header>

            <div className="panels-stack">
              <button
                type="button"
                className="panels-btn panels-btn--primary panels-btn--block"
                onClick={handleCreateBlank}
              >
                新建空白面板
              </button>
              <button
                type="button"
                className="panels-btn panels-btn--block"
                onClick={handleCreateFromPageTemplate}
                disabled={pending.template === true || templatePageId === null}
                title={
                  templatePageId === null
                    ? '当前没有来源页面：请从具体业务页进入我的面板'
                    : `使用「${templatePageLabel}」页面模板（本地规则，不调用模型）`
                }
              >
                {pending.template ? '正在创建模板面板…' : templatePageLabel ? `从「${templatePageLabel}」模板新建` : '从本页模板新建（需来源页面）'}
              </button>

              <div className="panels-subcard">
                <label className="panels-field-label" htmlFor="panels-proposal-text">
                  从文字生成草案
                </label>
                <textarea
                  id="panels-proposal-text"
                  className="domain-textarea"
                  rows={3}
                  value={proposalText}
                  onChange={(event) => setProposalText(event.target.value)}
                  placeholder="例如：每次选一个产品，我先写三条卖点，自己审核后再存入标题槽。"
                />
                <p className="panels-input-meta">
                  本地规则草案，未调用模型；生成后在中间编辑，保存前不会写入本机。
                </p>
                <button
                  type="button"
                  className="panels-btn panels-btn--block"
                  onClick={handleProposeFromText}
                  disabled={pending.proposal === true || proposalText.trim() === ''}
                >
                  {pending.proposal ? '生成草案中…' : '生成可编辑草案（本地规则）'}
                </button>
              </div>

              <div className="panels-stack panels-stack--tight">
                <input
                  type="search"
                  className="domain-input"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="搜索面板名称或说明"
                  aria-label="搜索面板"
                />
                <div className="panels-filter-row">
                  <div className="panels-seg" role="group" aria-label="固定筛选">
                    <button
                      type="button"
                      className={`panels-seg__btn${pinnedOnly ? '' : ' panels-seg__btn--active'}`}
                      aria-pressed={!pinnedOnly}
                      onClick={() => setPinnedOnly(false)}
                    >
                      全部
                    </button>
                    <button
                      type="button"
                      className={`panels-seg__btn${pinnedOnly ? ' panels-seg__btn--active' : ''}`}
                      aria-pressed={pinnedOnly}
                      onClick={() => setPinnedOnly(true)}
                    >
                      固定优先
                    </button>
                  </div>
                  <select
                    className="domain-select panels-scope-select"
                    value={scopeFilter}
                    aria-label="按范围筛选"
                    onChange={(event) => setScopeFilter(event.target.value as ScopeFilter)}
                  >
                    <option value="all">全部范围</option>
                    <option value="personal">个人</option>
                    <option value="project">项目</option>
                  </select>
                </div>
              </div>

              {activeLibraryPanels.length === 0 ? (
                <EmptyState
                  title={
                    totalActiveCount === 0
                      ? '还没有面板'
                      : pinnedOnly
                        ? '没有固定的面板'
                        : '没有匹配的面板'
                  }
                  description={
                    totalActiveCount === 0
                      ? '从“新建空白面板”、本页模板或文字草案开始；这里不会显示样例数据。'
                      : pinnedOnly
                        ? '切换到“全部”可查看未固定的面板。'
                        : '换个关键词或范围筛选试试。'
                  }
                />
              ) : (
                <ul className="domain-list panels-list" aria-label="未归档面板">
                  {activeLibraryPanels.map((panel) => {
                    const selected = selectedPanelId === panel.id
                    return (
                      <li key={panel.id}>
                        <button
                          type="button"
                          className={`domain-list-item${selected ? ' domain-list-item--active' : ''}`}
                          aria-current={selected ? 'true' : undefined}
                          onClick={() => trySelectPanel(panel.id)}
                        >
                          <span className="domain-list-title">
                            {panel.pinned ? <span className="panels-pin-mark" aria-label="已固定">★</span> : null}
                            <span>{panel.name}</span>
                          </span>
                          <span className="domain-list-meta">
                            v{panel.revision} · {panelScopeLabel(panel.scope)} · {panelKindLabel(panel.kind)}
                            {panel.pageId ? ` · ${pageLabelOf(panel.pageId) ?? panel.pageId}` : ''}
                          </span>
                          <span className="domain-list-meta">更新于 {formatLocalTime(panel.updatedAt)}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}

              <div className="panels-archived">
                <button
                  type="button"
                  className="panels-btn panels-btn--ghost panels-btn--block panels-archived__toggle"
                  aria-expanded={showArchived}
                  onClick={() => setShowArchived((value) => !value)}
                >
                  {showArchived ? '收起' : '展开'}已归档（{totalArchivedCount}）
                </button>
                {showArchived ? (
                  archivedLibraryPanels.length === 0 ? (
                    <p className="panels-muted">没有匹配的已归档面板。</p>
                  ) : (
                    <ul className="domain-list" aria-label="已归档面板">
                      {archivedLibraryPanels.map((panel) => (
                        <li key={panel.id} className="panels-archived__row">
                          <button
                            type="button"
                            className={`domain-list-item${selectedPanelId === panel.id ? ' domain-list-item--active' : ''}`}
                            onClick={() => trySelectPanel(panel.id)}
                          >
                            <span className="domain-list-title">
                              <span>{panel.name}</span>
                            </span>
                            <span className="domain-list-meta">
                              已归档 · v{panel.revision} · {panelScopeLabel(panel.scope)}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={() => handleRestorePanel(panel.id)}
                            disabled={pending.archive === true}
                            aria-label={`恢复面板 ${panel.name}`}
                          >
                            恢复
                          </button>
                        </li>
                      ))}
                    </ul>
                  )
                ) : null}
              </div>
            </div>
          </section>

          {/* ============================ 中：设计器 ============================ */}
          <section className="panels-card panels-designer" aria-label="面板设计器" aria-busy={pending.save === true || undefined}>
            {draft === null || draftOrigin === 'none' ? (
              <EmptyState
                title="开始设计一个面板"
                description="从左侧新建空白面板、使用本页模板，或输入做法文字生成本地规则草案。也可以直接选择左侧已保存的面板进行编辑。保存后才会写入本机。"
              />
            ) : (
              (() => {
                const saved = draftOrigin === 'panel' ? selectedPanel : null
                const readOnly = saved?.archived === true
                const patch = (partial: Partial<PanelEditorDraft>): void => {
                  handleDraftChange((current) => ({ ...current, ...partial }))
                }
                const updateField = (rowId: string, partial: Partial<PanelEditorDraft['fields'][number]>): void => {
                  handleDraftChange((current) => ({
                    ...current,
                    fields: current.fields.map((row) => (row.rowId === rowId ? { ...row, ...partial } : row)),
                  }))
                }
                const updateBlock = (rowId: string, partial: Partial<PanelEditorDraft['blocks'][number]>): void => {
                  handleDraftChange((current) => ({
                    ...current,
                    blocks: current.blocks.map((row) => (row.rowId === rowId ? { ...row, ...partial } : row)),
                  }))
                }
                const updateRole = (rowId: string, partial: Partial<PanelEditorDraft['roles'][number]>): void => {
                  handleDraftChange((current) => ({
                    ...current,
                    roles: current.roles.map((row) => (row.rowId === rowId ? { ...row, ...partial } : row)),
                  }))
                }
                const updateStep = (rowId: string, partial: Partial<PanelEditorDraft['steps'][number]>): void => {
                  handleDraftChange((current) => ({
                    ...current,
                    steps: current.steps.map((row) => (row.rowId === rowId ? { ...row, ...partial } : row)),
                  }))
                }
                return (
                  <>
                    <header className="panels-card__head">
                      <div>
                        <h2 className="panels-card__title">面板设计器</h2>
                        <p className="panels-card__meta">
                          {saved
                            ? `已保存 · ${saved.id} · 当前修订 v${saved.revision} · 更新于 ${formatLocalTime(saved.updatedAt)}`
                            : `未保存的新草稿 · ${panelSourceKindLabel(draft.sourceKind)}`}
                          {editorDirty ? ' · 有未保存修改' : ''}
                        </p>
                      </div>
                      <div className="panels-actions">
                        <button
                          type="button"
                          className="panels-btn panels-btn--primary"
                          onClick={handleSave}
                          disabled={pending.save === true || readOnly}
                          title={readOnly ? '面板已归档：请先恢复再保存' : '用 PanelDraft 校验后保存'}
                        >
                          {opsLabel(pending, 'save', '保存中…', saved ? '保存新修订' : '保存为我的面板')}
                        </button>
                        {draftOrigin === 'new' || editorDirty ? (
                          <button
                            type="button"
                            className="panels-btn"
                            onClick={handleDiscard}
                            disabled={pending.save === true}
                          >
                            {draftOrigin === 'new' ? '放弃草稿' : '放弃修改'}
                          </button>
                        ) : null}
                        {saved ? (
                          <>
                            <button
                              type="button"
                              className="panels-btn"
                              onClick={handleTogglePin}
                              disabled={pending.pin === true || (saved.archived && !saved.pinned)}
                              title={saved.archived && !saved.pinned ? '归档面板请先恢复再固定' : undefined}
                            >
                              {opsLabel(pending, 'pin', '处理中…', saved.pinned ? '取消固定' : '固定到侧栏')}
                            </button>
                            <button
                              type="button"
                              className="panels-btn"
                              onClick={handleToggleArchive}
                              disabled={pending.archive === true}
                            >
                              {opsLabel(pending, 'archive', '处理中…', saved.archived ? '恢复面板' : '归档面板')}
                            </button>
                            <button
                              type="button"
                              className="panels-btn"
                              onClick={handleDuplicatePanel}
                              disabled={pending.duplicate === true}
                              title={editorDirty ? '复制的是已保存版本，不包含未保存修改' : undefined}
                            >
                              {opsLabel(pending, 'duplicate', '复制中…', '复制面板')}
                            </button>
                            <button
                              type="button"
                              className="panels-btn panels-btn--danger"
                              onClick={handleDeletePanel}
                              disabled={pending.delete === true || editorDirty}
                              title={
                                editorDirty
                                  ? '请先保存或放弃修改，再删除面板'
                                  : panelWorksCount > 0
                                    ? `有 ${panelWorksCount} 份本次工作，不能删除，可改用归档`
                                    : '仅无工作记录的面板可删除'
                              }
                            >
                              {opsLabel(pending, 'delete', '删除中…', deleteArmed ? '确认删除（不可撤销）' : '删除面板')}
                            </button>
                          </>
                        ) : null}
                      </div>
                    </header>

                    {readOnly ? (
                      <Alert tone="warn">
                        面板已归档：当前为只读查看。恢复面板后才能编辑、保存或新建本次工作；已有历史工作继续保留。
                      </Alert>
                    ) : null}

                    {draftNotice ? (
                      <Alert tone={draftNotice.generatedBy === 'local-rule' || draftNotice.generatedBy === 'page-template' ? 'info' : 'info'}>
                        <strong>
                          {draftNotice.generatedBy === 'local-rule'
                            ? '本地规则草案，未调用模型'
                            : draftNotice.generatedBy === 'page-template'
                              ? '本地规则生成的页面模板建议（未调用模型）'
                              : '未保存的空白草稿'}
                        </strong>
                        <p className="panels-notice-text">{draftNotice.text}</p>
                        {draftNotice.missing.length > 0 ? (
                          <p className="panels-notice-text">草案缺项（不会自动补全或安装）：{draftNotice.missing.join('；')}</p>
                        ) : null}
                      </Alert>
                    ) : null}

                    {editorIssues.length > 0 ? (
                      <Alert tone="danger" role="alert">
                        <strong>草稿未保存：请修正以下 {editorIssues.length} 项（草稿已保留）</strong>
                        <ul className="panels-issues">
                          {editorIssues.map((issue, index) => (
                            <li key={`${issue.path}-${index}`}>
                              <span className="panels-mono">{issue.path}</span>：{issue.message}
                            </li>
                          ))}
                        </ul>
                      </Alert>
                    ) : null}

                    <fieldset className="panels-fieldset" disabled={readOnly}>
                      <legend className="panels-sr-only">面板模板配置</legend>

                      <div className="panels-section">
                        <h3 className="panels-section__title">基本信息</h3>
                        <div className="panels-form-grid">
                          <div className="panels-form-field">
                            <label className="panels-field-label" htmlFor="panels-draft-name">
                              名称 <span className="panels-required" aria-hidden="true">*</span>
                            </label>
                            <input
                              id="panels-draft-name"
                              className="domain-input"
                              type="text"
                              value={draft.name}
                              placeholder="例如：每周上新文案"
                              onChange={(event) => patch({ name: event.target.value })}
                            />
                          </div>
                          <div className="panels-form-field">
                            <label className="panels-field-label" htmlFor="panels-draft-kind">
                              类型
                            </label>
                            <select
                              id="panels-draft-kind"
                              className="domain-select"
                              value={draft.kind}
                              onChange={(event) => patch({ kind: event.target.value as PanelEditorDraft['kind'] })}
                            >
                              <option value="quick">快捷面板（表单与手工检查）</option>
                              <option value="collab">协作面板（岗位与步骤）</option>
                            </select>
                          </div>
                          <div className="panels-form-field">
                            <label className="panels-field-label" htmlFor="panels-draft-scope">
                              范围
                            </label>
                            <select
                              id="panels-draft-scope"
                              className="domain-select"
                              value={draft.scope}
                              onChange={(event) => patch({ scope: event.target.value as PanelEditorDraft['scope'] })}
                            >
                              <option value="personal">个人通用（不绑定项目）</option>
                              <option value="project">限定项目（必须绑定项目引用）</option>
                            </select>
                          </div>
                          {draft.scope === 'project' ? (
                            <div className="panels-form-field">
                              <label className="panels-field-label" htmlFor="panels-draft-project">
                                项目引用 <span className="panels-required" aria-hidden="true">*</span>
                              </label>
                              <input
                                id="panels-draft-project"
                                className="domain-input"
                                type="text"
                                value={draft.projectId}
                                placeholder="项目 ID 或受控项目引用"
                                onChange={(event) => patch({ projectId: event.target.value })}
                              />
                            </div>
                          ) : (
                            <div className="panels-form-field">
                              <span className="panels-field-label">项目引用</span>
                              <p className="panels-static-note">个人范围不绑定项目（projectId 为 null）。</p>
                            </div>
                          )}
                          <div className="panels-form-field">
                            <label className="panels-field-label" htmlFor="panels-draft-page">
                              关联页面（可选）
                            </label>
                            <select
                              id="panels-draft-page"
                              className="domain-select"
                              value={draft.pageId}
                              onChange={(event) => patch({ pageId: event.target.value as PanelEditorDraft['pageId'] })}
                            >
                              <option value="">不关联页面</option>
                              {Object.values(PAGE_REGISTRY).map((page) => (
                                <option key={page.id} value={page.id}>
                                  {page.label}
                                </option>
                              ))}
                            </select>
                            <span className="panels-input-meta">
                              用于从本页模板新建与回填校对；不会自动修改该页面控件。
                            </span>
                          </div>
                          <div className="panels-form-field panels-form-field--wide">
                            <label className="panels-field-label" htmlFor="panels-draft-description">
                              说明
                            </label>
                            <textarea
                              id="panels-draft-description"
                              className="domain-textarea"
                              rows={2}
                              value={draft.description}
                              placeholder="这个面板用来完成什么、什么时候用、边界是什么"
                              onChange={(event) => patch({ description: event.target.value })}
                            />
                          </div>
                        </div>
                        <p className="panels-input-meta">
                          来源：{panelSourceKindLabel(draft.sourceKind)} · 默认视图：{draft.defaultView}
                        </p>
                      </div>

                      <div className="panels-section">
                        <div className="panels-section__head">
                          <h3 className="panels-section__title">字段（{draft.fields.length}）</h3>
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={() =>
                              handleDraftChange((current) => ({
                                ...current,
                                fields: [...current.fields, createFieldRow(current)],
                              }))
                            }
                          >
                            添加字段
                          </button>
                        </div>
                        <p className="panels-section__hint">
                          字段决定“使用”区的本次输入表单。下拉字段必须填写选项（每行一个，或用逗号分隔）；其他类型不保存选项。
                        </p>
                        {draft.fields.length === 0 ? (
                          <p className="panels-muted">还没有字段；不添加字段也可以保存，之后仍可回来编辑。</p>
                        ) : (
                          draft.fields.map((row, index) => (
                            <div
                              key={row.rowId}
                              className={`panels-row-card${invalidRowIds.has(row.rowId) ? ' panels-row-card--invalid' : ''}`}
                            >
                              <div className="panels-row-head">
                                <span className="panels-row-title">字段 {index + 1}</span>
                                <button
                                  type="button"
                                  className="panels-btn panels-btn--sm panels-btn--danger"
                                  aria-label={`删除字段 ${row.key || index + 1}`}
                                  onClick={() =>
                                    handleDraftChange((current) => ({
                                      ...current,
                                      fields: current.fields.filter((item) => item.rowId !== row.rowId),
                                    }))
                                  }
                                >
                                  删除字段
                                </button>
                              </div>
                              <div className="panels-form-grid">
                                <div className="panels-form-field">
                                  <label className="panels-field-label" htmlFor={`panels-f-${row.rowId}-key`}>字段键</label>
                                  <input
                                    id={`panels-f-${row.rowId}-key`}
                                    className="domain-input domain-mono"
                                    type="text"
                                    value={row.key}
                                    placeholder="例如：productName"
                                    onChange={(event) => updateField(row.rowId, { key: event.target.value })}
                                  />
                                </div>
                                <div className="panels-form-field">
                                  <label className="panels-field-label" htmlFor={`panels-f-${row.rowId}-label`}>显示标签</label>
                                  <input
                                    id={`panels-f-${row.rowId}-label`}
                                    className="domain-input"
                                    type="text"
                                    value={row.label}
                                    placeholder="例如：产品名称"
                                    onChange={(event) => updateField(row.rowId, { label: event.target.value })}
                                  />
                                </div>
                                <div className="panels-form-field">
                                  <label className="panels-field-label" htmlFor={`panels-f-${row.rowId}-kind`}>控件类型</label>
                                  <select
                                    id={`panels-f-${row.rowId}-kind`}
                                    className="domain-select"
                                    value={row.kind}
                                    onChange={(event) =>
                                      updateField(row.rowId, { kind: event.target.value as PanelEditorDraft['fields'][number]['kind'] })
                                    }
                                  >
                                    {FIELD_KIND_OPTIONS.map((option) => (
                                      <option key={option.value} value={option.value}>
                                        {option.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="panels-form-field">
                                  <label className="panels-field-label" htmlFor={`panels-f-${row.rowId}-placeholder`}>占位提示（可选）</label>
                                  <input
                                    id={`panels-f-${row.rowId}-placeholder`}
                                    className="domain-input"
                                    type="text"
                                    value={row.placeholder}
                                    onChange={(event) => updateField(row.rowId, { placeholder: event.target.value })}
                                  />
                                </div>
                                {row.kind === 'select' ? (
                                  <div className="panels-form-field panels-form-field--wide">
                                    <label className="panels-field-label" htmlFor={`panels-f-${row.rowId}-options`}>选项（每行一个，也可用逗号分隔）</label>
                                    <textarea
                                      id={`panels-f-${row.rowId}-options`}
                                      className="domain-textarea"
                                      rows={2}
                                      value={row.optionsText}
                                      placeholder={'选项一\n选项二'}
                                      onChange={(event) => updateField(row.rowId, { optionsText: event.target.value })}
                                    />
                                  </div>
                                ) : null}
                                <div className="panels-form-field">
                                  <label className="panels-check">
                                    <input
                                      type="checkbox"
                                      checked={row.required}
                                      onChange={(event) => updateField(row.rowId, { required: event.target.checked })}
                                    />
                                    必填字段
                                  </label>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="panels-section">
                        <div className="panels-section__head">
                          <h3 className="panels-section__title">区块（{draft.blocks.length}）</h3>
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={() =>
                              handleDraftChange((current) => ({
                                ...current,
                                blocks: [...current.blocks, createBlockRow(current)],
                              }))
                            }
                          >
                            添加区块
                          </button>
                        </div>
                        <p className="panels-section__hint">
                          区块声明面板布局分区。快捷面板没有步骤时，类型为“输出交付区”的区块 id 会被视为可收稿槽位。
                        </p>
                        {draft.blocks.length === 0 ? (
                          <p className="panels-muted">还没有区块。</p>
                        ) : (
                          draft.blocks.map((row, index) => (
                            <div
                              key={row.rowId}
                              className={`panels-row-card${invalidRowIds.has(row.rowId) ? ' panels-row-card--invalid' : ''}`}
                            >
                              <div className="panels-row-head">
                                <span className="panels-row-title">区块 {index + 1} · {blockTypeLabel(row.type)}</span>
                                <button
                                  type="button"
                                  className="panels-btn panels-btn--sm panels-btn--danger"
                                  aria-label={`删除区块 ${row.id || index + 1}`}
                                  onClick={() =>
                                    handleDraftChange((current) => ({
                                      ...current,
                                      blocks: current.blocks.filter((item) => item.rowId !== row.rowId),
                                    }))
                                  }
                                >
                                  删除区块
                                </button>
                              </div>
                              <div className="panels-form-grid">
                                <div className="panels-form-field">
                                  <label className="panels-field-label" htmlFor={`panels-b-${row.rowId}-id`}>区块标识（id）</label>
                                  <input
                                    id={`panels-b-${row.rowId}-id`}
                                    className="domain-input domain-mono"
                                    type="text"
                                    value={row.id}
                                    onChange={(event) => updateBlock(row.rowId, { id: event.target.value })}
                                  />
                                </div>
                                <div className="panels-form-field">
                                  <label className="panels-field-label" htmlFor={`panels-b-${row.rowId}-type`}>区块类型</label>
                                  <select
                                    id={`panels-b-${row.rowId}-type`}
                                    className="domain-select"
                                    value={row.type}
                                    onChange={(event) =>
                                      updateBlock(row.rowId, { type: event.target.value as PanelEditorDraft['blocks'][number]['type'] })
                                    }
                                  >
                                    {BLOCK_TYPE_OPTIONS.map((option) => (
                                      <option key={option.value} value={option.value}>
                                        {option.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="panels-form-field panels-form-field--wide">
                                  <label className="panels-field-label" htmlFor={`panels-b-${row.rowId}-title`}>分区标题</label>
                                  <input
                                    id={`panels-b-${row.rowId}-title`}
                                    className="domain-input"
                                    type="text"
                                    value={row.title}
                                    onChange={(event) => updateBlock(row.rowId, { title: event.target.value })}
                                  />
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="panels-section">
                        <div className="panels-section__head">
                          <h3 className="panels-section__title">岗位（{draft.roles.length}）</h3>
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={() =>
                              handleDraftChange((current) => ({
                                ...current,
                                roles: [...current.roles, createRoleRow(current)],
                              }))
                            }
                          >
                            添加岗位
                          </button>
                        </div>
                        <p className="panels-section__hint">
                          岗位只描述职责，不授予工具或权限；删除岗位前请先调整引用它的步骤，否则保存校验会指出缺失引用。
                        </p>
                        {draft.roles.length === 0 ? (
                          <p className="panels-muted">还没有岗位；快捷面板可以没有岗位，协作步骤必须引用已登记岗位。</p>
                        ) : (
                          draft.roles.map((row, index) => (
                            <div
                              key={row.rowId}
                              className={`panels-row-card${invalidRowIds.has(row.rowId) ? ' panels-row-card--invalid' : ''}`}
                            >
                              <div className="panels-row-head">
                                <span className="panels-row-title">岗位 {index + 1}</span>
                                <button
                                  type="button"
                                  className="panels-btn panels-btn--sm panels-btn--danger"
                                  aria-label={`删除岗位 ${row.id || index + 1}`}
                                  onClick={() =>
                                    handleDraftChange((current) => ({
                                      ...current,
                                      roles: current.roles.filter((item) => item.rowId !== row.rowId),
                                    }))
                                  }
                                >
                                  删除岗位
                                </button>
                              </div>
                              <div className="panels-form-grid">
                                <div className="panels-form-field">
                                  <label className="panels-field-label" htmlFor={`panels-r-${row.rowId}-id`}>岗位标识（id）</label>
                                  <input
                                    id={`panels-r-${row.rowId}-id`}
                                    className="domain-input domain-mono"
                                    type="text"
                                    value={row.id}
                                    onChange={(event) => updateRole(row.rowId, { id: event.target.value })}
                                  />
                                </div>
                                <div className="panels-form-field">
                                  <label className="panels-field-label" htmlFor={`panels-r-${row.rowId}-name`}>岗位名称</label>
                                  <input
                                    id={`panels-r-${row.rowId}-name`}
                                    className="domain-input"
                                    type="text"
                                    value={row.name}
                                    placeholder="例如：审核员"
                                    onChange={(event) => updateRole(row.rowId, { name: event.target.value })}
                                  />
                                </div>
                                <div className="panels-form-field panels-form-field--wide">
                                  <label className="panels-field-label" htmlFor={`panels-r-${row.rowId}-brief`}>职责说明</label>
                                  <textarea
                                    id={`panels-r-${row.rowId}-brief`}
                                    className="domain-textarea"
                                    rows={2}
                                    value={row.brief}
                                    placeholder="这个岗位负责什么、交付什么、不做什么"
                                    onChange={(event) => updateRole(row.rowId, { brief: event.target.value })}
                                  />
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="panels-section">
                        <div className="panels-section__head">
                          <h3 className="panels-section__title">步骤（{draft.steps.length}）</h3>
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={() =>
                              handleDraftChange((current) => ({
                                ...current,
                                steps: [...current.steps, createStepRow(current)],
                              }))
                            }
                          >
                            添加步骤
                          </button>
                        </div>
                        <p className="panels-section__hint">
                          步骤输出槽会成为可收稿槽位；前置步骤可用逗号分隔，也可点击其他步骤键切换。依赖环、缺失岗位与未知依赖由共享契约校验并在保存前明确指出。
                        </p>
                        {draft.steps.length === 0 ? (
                          <p className="panels-muted">
                            还没有步骤。快捷面板可保持无步骤，并添加“输出交付区”区块来声明收稿槽位。
                          </p>
                        ) : (
                          draft.steps.map((row, index) => {
                            const others = draft.steps.filter((other) => other.rowId !== row.rowId)
                            const selectedDeps = parseDependsOnText(row.dependsOnText)
                            const rolesForSelect = draft.roles.some((role) => role.id === row.roleId)
                              ? draft.roles
                              : row.roleId
                                ? [...draft.roles, { rowId: 'unregistered', id: row.roleId, name: '（未登记岗位）', brief: '' }]
                                : draft.roles
                            return (
                              <div
                                key={row.rowId}
                                className={`panels-row-card${invalidRowIds.has(row.rowId) ? ' panels-row-card--invalid' : ''}`}
                              >
                                <div className="panels-row-head">
                                  <span className="panels-row-title">步骤 {index + 1}</span>
                                  <button
                                    type="button"
                                    className="panels-btn panels-btn--sm panels-btn--danger"
                                    aria-label={`删除步骤 ${row.key || index + 1}`}
                                    onClick={() =>
                                      handleDraftChange((current) => ({
                                        ...current,
                                        steps: current.steps.filter((item) => item.rowId !== row.rowId),
                                      }))
                                    }
                                  >
                                    删除步骤
                                  </button>
                                </div>
                                <div className="panels-form-grid">
                                  <div className="panels-form-field">
                                    <label className="panels-field-label" htmlFor={`panels-s-${row.rowId}-key`}>步骤键</label>
                                    <input
                                      id={`panels-s-${row.rowId}-key`}
                                      className="domain-input domain-mono"
                                      type="text"
                                      value={row.key}
                                      onChange={(event) => updateStep(row.rowId, { key: event.target.value })}
                                    />
                                  </div>
                                  <div className="panels-form-field">
                                    <label className="panels-field-label" htmlFor={`panels-s-${row.rowId}-name`}>步骤名称</label>
                                    <input
                                      id={`panels-s-${row.rowId}-name`}
                                      className="domain-input"
                                      type="text"
                                      value={row.name}
                                      placeholder="例如：写三条卖点"
                                      onChange={(event) => updateStep(row.rowId, { name: event.target.value })}
                                    />
                                  </div>
                                  <div className="panels-form-field">
                                    <label className="panels-field-label" htmlFor={`panels-s-${row.rowId}-role`}>负责岗位</label>
                                    <select
                                      id={`panels-s-${row.rowId}-role`}
                                      className="domain-select"
                                      value={row.roleId}
                                      onChange={(event) => updateStep(row.rowId, { roleId: event.target.value })}
                                    >
                                      <option value="">请选择岗位…</option>
                                      {rolesForSelect.map((role) => (
                                        <option key={role.rowId === 'unregistered' ? '__unregistered' : role.rowId} value={role.id}>
                                          {role.name || role.id}{role.rowId === 'unregistered' ? '（未登记）' : `（${role.id}）`}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div className="panels-form-field">
                                    <label className="panels-field-label" htmlFor={`panels-s-${row.rowId}-slot`}>输出槽位</label>
                                    <input
                                      id={`panels-s-${row.rowId}-slot`}
                                      className="domain-input domain-mono"
                                      type="text"
                                      value={row.outputSlot}
                                      placeholder="例如：copyDraft"
                                      onChange={(event) => updateStep(row.rowId, { outputSlot: event.target.value })}
                                    />
                                  </div>
                                  <div className="panels-form-field panels-form-field--wide">
                                    <label className="panels-field-label" htmlFor={`panels-s-${row.rowId}-deps`}>前置步骤（逗号分隔）</label>
                                    <input
                                      id={`panels-s-${row.rowId}-deps`}
                                      className="domain-input domain-mono"
                                      type="text"
                                      value={row.dependsOnText}
                                      placeholder="例如：draft, factCheck"
                                      onChange={(event) => updateStep(row.rowId, { dependsOnText: event.target.value })}
                                    />
                                    {others.length > 0 ? (
                                      <div className="panels-chip-row" role="group" aria-label={`步骤 ${row.key || index + 1} 的前置步骤多选`}>
                                        {others.map((other) => {
                                          const key = other.key.trim()
                                          const active = key !== '' && selectedDeps.includes(key)
                                          return (
                                            <button
                                              key={other.rowId}
                                              type="button"
                                              className={`panels-chip${active ? ' panels-chip--active' : ''}`}
                                              aria-pressed={active}
                                              disabled={key === ''}
                                              onClick={() => updateStep(row.rowId, { dependsOnText: toggleDependsOn(row.dependsOnText, key) })}
                                            >
                                              {key || '（先填步骤键）'}
                                            </button>
                                          )
                                        })}
                                      </div>
                                    ) : null}
                                  </div>
                                  <div className="panels-form-field panels-form-field--wide">
                                    <label className="panels-field-label" htmlFor={`panels-s-${row.rowId}-instruction`}>步骤说明</label>
                                    <textarea
                                      id={`panels-s-${row.rowId}-instruction`}
                                      className="domain-textarea"
                                      rows={2}
                                      value={row.instruction}
                                      placeholder="做什么、依据哪些输入、只允许写入哪个输出槽"
                                      onChange={(event) => updateStep(row.rowId, { instruction: event.target.value })}
                                    />
                                  </div>
                                  <div className="panels-form-field">
                                    <label className="panels-check">
                                      <input
                                        type="checkbox"
                                        checked={row.reviewGate}
                                        onChange={(event) => updateStep(row.rowId, { reviewGate: event.target.checked })}
                                      />
                                      本人审核确认（reviewGate）
                                    </label>
                                  </div>
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </fieldset>

                    <footer className="panels-designer__footer">
                      <button
                        type="button"
                        className="panels-btn panels-btn--primary"
                        onClick={handleSave}
                        disabled={pending.save === true || readOnly}
                      >
                        {opsLabel(pending, 'save', '保存中…', saved ? '保存新修订' : '保存为我的面板')}
                      </button>
                      <span className="panels-input-meta">
                        保存前会用 PanelDraft 校验并指出具体字段；校验失败时草稿完整保留。保存成功返回新修订号，未保存前不会写入本机。
                      </span>
                    </footer>
                  </>
                )
              })()
            )}
          </section>

          {/* ============================ 右：使用 / 收稿 / 历史 ============================ */}
          <section className="panels-card panels-workbench" aria-label="面板使用与收稿">
            <header className="panels-card__head">
              <div>
                <h2 className="panels-card__title">使用与收稿</h2>
                <p className="panels-card__meta">本次值与交付收稿；不混入模板编辑。</p>
              </div>
              <DomainTabs
                tabs={RIGHT_TABS}
                value={rightTab}
                onChange={(id) => setRightTab(id as RightTab)}
                label="面板工作区视图"
              />
            </header>

            <div
              className="panels-tabpanel"
              role="tabpanel"
              aria-label={rightTabLabels[rightTab]}
              aria-busy={Object.values(pending).some(Boolean) || undefined}
            >
              {rightTab !== 'history' ? (
                <div className="panels-stack">
                  <div className="panels-form-field">
                    <label className="panels-field-label" htmlFor="panels-use-panel-select">
                      当前面板
                    </label>
                    <select
                      id="panels-use-panel-select"
                      className="domain-select"
                      value={selectedPanelId ?? ''}
                      onChange={(event) => {
                        if (event.target.value) trySelectPanel(event.target.value)
                      }}
                    >
                      {selectablePanels.length === 0 ? <option value="">（还没有已保存面板）</option> : null}
                      {selectedPanelId === null && selectablePanels.length > 0 ? <option value="">请选择面板…</option> : null}
                      {selectablePanels.map((panel) => (
                        <option key={panel.id} value={panel.id}>
                          {panel.name}
                          {panel.archived ? '（已归档）' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}

              {rightTab === 'use' ? (
                !selectedPanel ? (
                  <EmptyState
                    title={selectablePanels.length === 0 ? '还没有可用的面板' : '选择一个面板开始使用'}
                    description={
                      selectablePanels.length === 0
                        ? '先在左侧新建并保存一个面板，或选择已归档面板查看历史。本页不会显示样例面板。'
                        : '从上方选择面板；若中间草稿尚未保存，请先保存为我的面板。'
                    }
                  />
                ) : (
                  <div className="panels-stack">
                    <div className="panels-subcard">
                      <h3 className="panels-subcard__title">新建本次工作</h3>
                      <p className="panels-section__hint">
                        每次新建都从空表单开始，不继承上一次输入；必填项未填时可先保存为草稿。
                      </p>
                      {selectedPanel.archived ? (
                        <Alert tone="warn">面板已归档：恢复后才能新建本次工作。</Alert>
                      ) : null}
                      <div className="panels-form-field">
                        <label className="panels-field-label" htmlFor="panels-new-work-name">
                          本次工作名称（可选）
                        </label>
                        <input
                          id="panels-new-work-name"
                          className="domain-input"
                          type="text"
                          value={newWorkName}
                          placeholder={`默认：${selectedPanel.name} · 本次工作`}
                          onChange={(event) => setNewWorkName(event.target.value)}
                          disabled={selectedPanel.archived}
                        />
                      </div>
                      {selectedPanel.fields.length === 0 ? (
                        <p className="panels-muted">这个面板没有输入字段，可直接新建本次工作。</p>
                      ) : (
                        selectedPanel.fields.map((field) =>
                          renderFieldControl(
                            field,
                            newWorkInputs[field.key] ?? '',
                            (next) => setNewWorkInputs((prev) => ({ ...prev, [field.key]: next })),
                            'panels-new-work',
                            selectedPanel.archived,
                          ),
                        )
                      )}
                      <button
                        type="button"
                        className="panels-btn panels-btn--primary panels-btn--block"
                        onClick={handleCreateWork}
                        disabled={pending['work.create'] === true || selectedPanel.archived}
                      >
                        {opsLabel(pending, 'work.create', '正在新建本次工作…', '新建本次工作')}
                      </button>
                    </div>

                    <div className="panels-subcard">
                      <div className="panels-section__head">
                        <h3 className="panels-subcard__title">现有本次工作（{panelWorks.length}）</h3>
                        <button
                          type="button"
                          className="panels-btn panels-btn--sm"
                          onClick={handleReloadWorks}
                          disabled={pending['work.list'] === true}
                        >
                          {opsLabel(pending, 'work.list', '刷新中…', '刷新工作列表')}
                        </button>
                      </div>
                      <p className="panels-section__hint">
                        工作记录固定创建时的模板修订，不会随模板编辑自动升级，也不是模板本身。
                      </p>
                      {panelWorks.length === 0 ? (
                        <p className="panels-muted">还没有本次工作记录；点击“新建本次工作”开始。</p>
                      ) : (
                        <ul className="domain-list panels-work-list" aria-label="本次工作列表">
                          {panelWorks.map((work) => {
                            const status = workStatusMeta(work.status)
                            const active = selectedWorkId === work.id
                            return (
                              <li key={work.id}>
                                <button
                                  type="button"
                                  className={`domain-list-item${active ? ' domain-list-item--active' : ''}`}
                                  aria-current={active ? 'true' : undefined}
                                  onClick={() => handleSelectWork(work.id)}
                                >
                                  <span className="domain-list-title">
                                    <span>{work.name}</span>
                                    <Badge tone={status.tone}>{status.label}</Badge>
                                  </span>
                                  <span className="domain-list-meta">
                                    工作 v{work.revision} · 模板 v{work.panelRevision} · 更新于 {formatLocalTime(work.updatedAt)}
                                  </span>
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>

                    {selectedWork ? (
                      <div className="panels-subcard">
                        <div className="panels-section__head">
                          <h3 className="panels-subcard__title">本次工作「{selectedWork.name}」</h3>
                          <span className="panels-actions">
                            <Badge tone={workStatusMeta(selectedWork.status).tone}>{workStatusMeta(selectedWork.status).label}</Badge>
                            <Badge tone="neutral">工作 v{selectedWork.revision}</Badge>
                            <Badge tone="neutral">模板 v{selectedWork.panelRevision}</Badge>
                          </span>
                        </div>
                        {selectedWork.status === 'archived' ? (
                          <Alert tone="warn">本次工作已归档：只读保留输入与交付，不能修改、交接或继续收稿。</Alert>
                        ) : null}
                        {selectedWork.panelRevision !== selectedPanel.revision ? (
                          <Alert tone="info">
                            本次工作固定模板 v{selectedWork.panelRevision}，当前模板已到 v{selectedPanel.revision}；编辑输入只按本次工作保存时的字段校验，不会自动升级模板。
                          </Alert>
                        ) : null}
                        <div className="panels-actions">
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={() => handleReloadWork(selectedWork.id)}
                            disabled={pending['work.get'] === true}
                          >
                            {opsLabel(pending, 'work.get', '读取中…', '重新读取本次工作')}
                          </button>
                          {selectedWork.status !== 'archived' ? (
                            <button
                              type="button"
                              className="panels-btn panels-btn--sm panels-btn--danger"
                              onClick={() => {
                                if (archiveWorkArmed === selectedWork.id) handleArchiveWork(selectedWork.id)
                                else {
                                  setArchiveWorkArmed(selectedWork.id)
                                  setNotice({
                                    tone: 'warn',
                                    text: `再次点击“确认归档本次工作”将归档「${selectedWork.name}」；输入与交付只读保留，不提供恢复按钮。`,
                                  })
                                }
                              }}
                              disabled={pending['work.archive'] === true}
                            >
                              {opsLabel(
                                pending,
                                'work.archive',
                                '归档中…',
                                archiveWorkArmed === selectedWork.id ? '确认归档本次工作' : '归档本次工作',
                              )}
                            </button>
                          ) : null}
                        </div>

                        <fieldset className="panels-fieldset" disabled={selectedWork.status === 'archived'}>
                          <legend className="panels-sr-only">本次工作输入</legend>
                          <h4 className="panels-subheading">本次输入</h4>
                          {editFields.length === 0 ? (
                            <p className="panels-muted">本次工作没有可编辑的输入字段。</p>
                          ) : (
                            editFields.map((field) =>
                              renderFieldControl(
                                field,
                                editWorkInputs[field.key] ?? '',
                                (next) => setEditWorkInputs((prev) => ({ ...prev, [field.key]: next })),
                                'panels-edit-work',
                                selectedWork.status === 'archived',
                              ),
                            )
                          )}
                          <button
                            type="button"
                            className="panels-btn panels-btn--primary panels-btn--block"
                            onClick={handleSaveWorkInputs}
                            disabled={pending['work.update'] === true || selectedWork.status === 'archived'}
                          >
                            {opsLabel(pending, 'work.update', '保存中…', '保存本次输入')}
                          </button>
                          <p className="panels-input-meta">只更新本次工作修订，不修改模板，也不影响其他工作记录。</p>
                        </fieldset>

                        <div className="panels-handoff">
                          <div className="panels-section__head">
                            <h4 className="panels-subheading">交接文本</h4>
                            <Badge tone="warn">未发送</Badge>
                          </div>
                          <p className="panels-section__hint">
                            把本次输入与交付整理成草稿。带入右栏只会写入助手输入框为建议草稿，不会自动发送、派发或修改原页面。
                          </p>
                          <div className="panels-actions">
                            <button type="button" className="panels-btn panels-btn--sm" onClick={handleGenerateHandoff}>
                              生成交接文本
                            </button>
                            <button
                              type="button"
                              className="panels-btn panels-btn--sm"
                              onClick={handleSaveHandoff}
                              disabled={
                                pending['work.handoff'] === true ||
                                selectedWork.status === 'archived' ||
                                handoffText.trim() === ''
                              }
                            >
                              {opsLabel(pending, 'work.handoff', '保存中…', '保存交接文本')}
                            </button>
                            <button
                              type="button"
                              className="panels-btn panels-btn--sm panels-btn--primary"
                              onClick={handleOpenAssistantDraft}
                              disabled={
                                pending['work.handoff'] === true ||
                                selectedWork.status === 'archived' ||
                                handoffText.trim() === ''
                              }
                            >
                              带入右栏（不发送）
                            </button>
                          </div>
                          <label className="panels-field-label" htmlFor="panels-handoff-text">
                            交接文本草稿
                          </label>
                          <textarea
                            id="panels-handoff-text"
                            className="domain-textarea"
                            rows={6}
                            value={handoffText}
                            placeholder="点击“生成交接文本”先整理一份草稿，也可以直接手写…"
                            onChange={(event) => setHandoffText(event.target.value)}
                            disabled={selectedWork.status === 'archived'}
                          />
                          <p className="panels-input-meta">状态：未发送；需由本人在右栏核对后手动发送。</p>
                        </div>
                      </div>
                    ) : panelWorks.length > 0 ? (
                      <p className="panels-muted">从上方选择一条本次工作，可调整输入、生成交接文本或收稿。</p>
                    ) : null}
                  </div>
                )
              ) : null}

              {rightTab === 'receive' ? (
                !selectedPanel ? (
                  <EmptyState
                    title="先选择一个面板"
                    description="从上方选择面板并新建或选择一条本次工作后，再接收交付。"
                  />
                ) : !selectedWork ? (
                  <EmptyState
                    title="先选择一条本次工作"
                    description="收稿会写入具体某一次工作的输出版本历史，不会改写模板或其他工作。"
                    actions={
                      <button type="button" className="panels-btn panels-btn--primary" onClick={() => setRightTab('use')}>
                        去使用区选择本次工作
                      </button>
                    }
                  />
                ) : (
                  <div className="panels-stack">
                    <div className="panels-subcard">
                      <div className="panels-section__head">
                        <h3 className="panels-subcard__title">收稿到「{selectedWork.name}」</h3>
                        <Badge tone={workStatusMeta(selectedWork.status).tone}>{workStatusMeta(selectedWork.status).label}</Badge>
                      </div>
                      {selectedWork.status === 'archived' ? (
                        <Alert tone="warn">本次工作已归档，不能继续收稿；历史输出版本仍可在下方查看。</Alert>
                      ) : null}
                      {selectedWork.panelRevision !== selectedPanel.revision ? (
                        <Alert tone="info">
                          本次工作固定模板 v{selectedWork.panelRevision}，槽位按当前模板 v{selectedPanel.revision} 列出；若槽位不符，服务端会明确拒绝。
                        </Alert>
                      ) : null}
                      {slotOptions.length === 0 ? (
                        <Alert tone="warn">
                          该面板没有声明输出槽：请在设计中为步骤设置输出槽，或为快捷面板添加类型为“输出交付区”的区块（id 即槽位）。
                        </Alert>
                      ) : null}
                      <div className="panels-form-field">
                        <label className="panels-field-label" htmlFor="panels-receive-slot">
                          交付槽位
                        </label>
                        <select
                          id="panels-receive-slot"
                          className="domain-select domain-mono"
                          value={receiveSlot}
                          onChange={(event) => setReceiveSlot(event.target.value)}
                          disabled={slotOptions.length === 0}
                        >
                          {slotOptions.length === 0 ? <option value="">（无可用槽位）</option> : null}
                          {slotOptions.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                        <span className="panels-input-meta">
                          槽位来自所选面板 declaredOutputSlots（步骤的 outputSlot；无步骤时为 outputs 区块 id）。
                        </span>
                      </div>
                      <div className="panels-form-field">
                        <label className="panels-field-label" htmlFor="panels-receive-text">
                          交付内容
                        </label>
                        <textarea
                          id="panels-receive-text"
                          className="domain-textarea"
                          rows={6}
                          value={receiveText}
                          placeholder="粘贴已审或待审的交付文本…"
                          onChange={(event) => setReceiveText(event.target.value)}
                          disabled={selectedWork.status === 'archived'}
                        />
                      </div>
                      <div className="panels-form-field">
                        <label className="panels-field-label" htmlFor="panels-receive-source">
                          来源
                        </label>
                        <input
                          id="panels-receive-source"
                          className="domain-input"
                          type="text"
                          value={receiveSource}
                          placeholder={DEFAULT_RECEIVE_SOURCE}
                          onChange={(event) => setReceiveSource(event.target.value)}
                          disabled={selectedWork.status === 'archived'}
                        />
                        <span className="panels-input-meta">
                          默认“{DEFAULT_RECEIVE_SOURCE}”只表示来源记录；接收只写入本次工作的输出版本，不会自动修改或发布到原页面。
                        </span>
                      </div>
                      <button
                        type="button"
                        className="panels-btn panels-btn--primary panels-btn--block"
                        onClick={handleReceive}
                        disabled={
                          pending['work.receive'] === true ||
                          selectedWork.status === 'archived' ||
                          slotOptions.length === 0 ||
                          receiveText.trim() === ''
                        }
                      >
                        {opsLabel(pending, 'work.receive', '正在接收交付…', '接收交付到槽位')}
                      </button>
                    </div>

                    {receipt && receipt.workId === selectedWork.id ? (
                      <Alert tone="ok" role="status">
                        <strong>收稿回执</strong>：槽位「{receipt.slot}」第 {receipt.slotVersion} 版已写入本次工作；来源：{receipt.output.source}；时间：{formatLocalTime(receipt.output.updatedAt)}。回执只证明已保存到工作版本历史，尚未自动回填到来源页面。
                      </Alert>
                    ) : null}

                    <div className="panels-subcard">
                      <div className="panels-section__head">
                        <h3 className="panels-subcard__title">输出版本历史</h3>
                        <span className="panels-input-meta">按槽位分组 · 最新版本在最后</span>
                      </div>
                      <p className="panels-section__hint">
                        标签说明：工作状态“草稿/可交接/已归档”来自服务端；“本人接收/待审”根据来源文字推导（含“本人”或“已审/已校对”记为本人接收），不替代本人的逐项审阅。
                      </p>
                      {selectedWork.outputs.length === 0 ? (
                        <p className="panels-muted">还没有收到交付。</p>
                      ) : (
                        groupOutputsBySlot(selectedWork.outputs).map((group) => (
                          <div key={group.slot} className="panels-output-group">
                            <div className="panels-output-group__head">
                              <span className="panels-output-slot domain-mono">{group.slot}</span>
                              <span className="panels-input-meta">共 {group.versions.length} 版</span>
                            </div>
                            {group.versions.map((entry) => {
                              const sourceMeta = outputSourceMeta(entry.output.source)
                              const memoryKey = `${selectedWork.id}:${group.slot}:${entry.version}:${entry.output.updatedAt}`
                              return (
                                <div key={`${group.slot}-${entry.version}`} className="panels-output-version">
                                  <div className="panels-output-version__head">
                                    <span className="panels-actions">
                                      <Badge tone="neutral">第 {entry.version} 版</Badge>
                                      <Badge tone={sourceMeta.tone}>{sourceMeta.label}</Badge>
                                    </span>
                                    <span className="panels-input-meta">
                                      来源：{entry.output.source} · {formatLocalTime(entry.output.updatedAt)}
                                    </span>
                                  </div>
                                  <p className="domain-prose panels-output-text">{entry.output.text}</p>
                                  <div className="panels-actions">
                                    <button
                                      type="button"
                                      className="panels-btn panels-btn--sm"
                                      onClick={() => handleCopyOutput(entry.output.text)}
                                      aria-label={`复制 ${group.slot} 第 ${entry.version} 版为回填稿`}
                                    >
                                      复制为回填稿
                                    </button>
                                    <button
                                      type="button"
                                      className="panels-btn panels-btn--sm"
                                      onClick={() => void handleSaveOutputAsMemory(selectedWork, group.slot, entry.output, memoryKey)}
                                      disabled={memoryCandidateBusy !== null || memoryCandidateSaved.includes(memoryKey)}
                                      aria-label={`将 ${group.slot} 第 ${entry.version} 版存为记忆候选`}
                                    >
                                      {memoryCandidateBusy === memoryKey
                                        ? '保存中…'
                                        : memoryCandidateSaved.includes(memoryKey)
                                          ? '已存为候选'
                                          : '存为记忆候选'}
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        ))
                      )}
                      <p className="panels-input-meta">
                        “复制为回填稿”只复制文本，并提示你到来源页面粘贴、校对；本页不会自动修改原页面控件，也不会自动发布。
                        “存为记忆候选”只创建待确认提案，不会直接写正式记忆、修改规则或调用模型；请到“我的记忆 → 待确认”审核接受。
                      </p>
                    </div>
                  </div>
                )
              ) : null}

              {rightTab === 'history' ? (
                <div className="panels-stack">
                  <div className="panels-actions">
                    <button
                      type="button"
                      className="panels-btn panels-btn--sm"
                      onClick={handleRefreshSnapshot}
                      disabled={pending.snapshot === true}
                    >
                      {opsLabel(pending, 'snapshot', '刷新中…', '刷新快照（模板/工作/活动）')}
                    </button>
                  </div>

                  <div className="panels-subcard">
                    <h3 className="panels-subcard__title">模板版本</h3>
                    {!selectedPanel ? (
                      <p className="panels-muted">先在左侧选择一个面板，查看当前模板修订与固定、归档、复制操作。</p>
                    ) : (
                      <>
                        <p className="panels-version-line">
                          <strong>{selectedPanel.name}</strong>
                        </p>
                        <p className="panels-input-meta">
                          当前修订 v{selectedPanel.revision} · {selectedPanel.id} · 来源：{panelSourceKindLabel(selectedPanel.sourceKind)}
                        </p>
                        <p className="panels-input-meta">
                          创建于 {formatLocalTime(selectedPanel.createdAt)} · 更新于 {formatLocalTime(selectedPanel.updatedAt)}
                        </p>
                        <div className="panels-actions">
                          <Badge tone={selectedPanel.pinned ? 'accent' : 'neutral'}>{selectedPanel.pinned ? '已固定' : '未固定'}</Badge>
                          <Badge tone={selectedPanel.archived ? 'muted' : 'ok'}>{selectedPanel.archived ? '已归档' : '未归档'}</Badge>
                          <Badge tone="neutral">{panelScopeLabel(selectedPanel.scope)} · {panelKindLabel(selectedPanel.kind)}</Badge>
                        </div>
                        <div className="panels-actions">
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={handleTogglePin}
                            disabled={pending.pin === true || (selectedPanel.archived && !selectedPanel.pinned)}
                          >
                            {selectedPanel.pinned ? '取消固定' : '固定到侧栏'}
                          </button>
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={handleToggleArchive}
                            disabled={pending.archive === true}
                          >
                            {selectedPanel.archived ? '恢复面板' : '归档面板'}
                          </button>
                          <button
                            type="button"
                            className="panels-btn panels-btn--sm"
                            onClick={handleDuplicatePanel}
                            disabled={pending.duplicate === true}
                          >
                            复制面板
                          </button>
                        </div>
                        <p className="panels-input-meta">
                          旧修订保存在本地版本库中；本页快照只返回当前修订。每次工作各自固定创建时的模板修订，不随模板变化。
                        </p>
                      </>
                    )}
                  </div>

                  <div className="panels-subcard">
                    <div className="panels-section__head">
                      <h3 className="panels-subcard__title">全部本次工作（{allWorks.length}）</h3>
                    </div>
                    {allWorks.length === 0 ? (
                      <p className="panels-muted">还没有本次工作记录。</p>
                    ) : (
                      <ul className="domain-list" aria-label="全部本次工作">
                        {allWorks.map((work) => {
                          const status = workStatusMeta(work.status)
                          return (
                            <li key={work.id} className="panels-history-work">
                              <div className="panels-history-work__info">
                                <span className="domain-list-title">
                                  <span>{work.name}</span>
                                  <Badge tone={status.tone}>{status.label}</Badge>
                                </span>
                                <span className="domain-list-meta">
                                  面板：{panelNameById.get(work.panelId) ?? work.panelId} · 工作 v{work.revision} · 模板 v{work.panelRevision} · {formatLocalTime(work.updatedAt)}
                                </span>
                              </div>
                              <div className="panels-actions">
                                <button
                                  type="button"
                                  className="panels-btn panels-btn--sm"
                                  onClick={() => handleOpenWorkFromHistory(work.id)}
                                >
                                  去处理
                                </button>
                                <button
                                  type="button"
                                  className="panels-btn panels-btn--sm"
                                  onClick={() => handleReloadWork(work.id)}
                                  disabled={pending['work.get'] === true}
                                >
                                  读取
                                </button>
                                {work.status !== 'archived' ? (
                                  <button
                                    type="button"
                                    className="panels-btn panels-btn--sm panels-btn--danger"
                                    onClick={() => handleArchiveWork(work.id)}
                                    disabled={pending['work.archive'] === true}
                                  >
                                    归档
                                  </button>
                                ) : null}
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    <p className="panels-input-meta">模板与工作分开保存：归档模板不会删除已有工作记录。</p>
                  </div>

                  <div className="panels-subcard">
                    <h3 className="panels-subcard__title">已归档面板（{archivedLibraryPanels.length}）</h3>
                    {archivedLibraryPanels.length === 0 ? (
                      <p className="panels-muted">暂无匹配的已归档面板。</p>
                    ) : (
                      <ul className="domain-list" aria-label="历史已归档面板">
                        {archivedLibraryPanels.map((panel) => (
                          <li key={panel.id} className="panels-archived__row">
                            <button
                              type="button"
                              className="domain-list-item"
                              onClick={() => trySelectPanel(panel.id)}
                            >
                              <span className="domain-list-title">
                                <span>{panel.name}</span>
                              </span>
                              <span className="domain-list-meta">
                                v{panel.revision} · {panelScopeLabel(panel.scope)} · 更新于 {formatLocalTime(panel.updatedAt)}
                              </span>
                            </button>
                            <button
                              type="button"
                              className="panels-btn panels-btn--sm"
                              onClick={() => handleRestorePanel(panel.id)}
                              disabled={pending.archive === true}
                              aria-label={`恢复面板 ${panel.name}`}
                            >
                              恢复
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="panels-subcard">
                    <div className="panels-section__head">
                      <h3 className="panels-subcard__title">最近活动（{activities.length}）</h3>
                    </div>
                    {activities.length === 0 ? (
                      <p className="panels-muted">暂无活动记录。</p>
                    ) : (
                      <ul className="domain-list panels-activity-list" aria-label="最近活动">
                        {activities.map((activity) => (
                          <li key={activity.id} className="panels-activity">
                            <p className="panels-activity__summary">{activity.summary}</p>
                            <p className="panels-input-meta">
                              {activity.action} · {formatLocalTime(activity.at)} · 操作者：{activity.actor}
                              {activity.panelId ? ` · 面板：${panelNameById.get(activity.panelId) ?? activity.panelId}` : ''}
                              {activity.workId ? ` · 工作：${activity.workId}` : ''}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      )}
    </DomainShell>
  )
}
