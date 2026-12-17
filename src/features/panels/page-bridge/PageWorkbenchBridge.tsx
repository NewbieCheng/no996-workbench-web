import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Check,
  ClipboardList,
  Copy,
  LoaderCircle,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react'
import {
  PAGE_REGISTRY,
  PANEL_LIMITS,
  PanelInputsSchema,
  PanelProposalSchema,
  PanelSnapshotSchema,
  PanelSpecSchema,
  PanelWorkSchema,
  SavePanelRequestSchema,
  SourceSchema,
  WorkCreateRequestSchema,
  WorkHandoffRequestSchema,
  WorkReceiveRequestSchema,
  WorkReceiveResultSchema,
  createPagePanelProposal,
  declaredOutputSlots,
  type PanelField,
  type PanelOutput,
  type PanelProposal,
  type PanelSnapshot,
  type PanelWork,
} from '../../../../shared/panel-contract.ts'
import {
  BrainProposalCreateRequestSchema,
  BrainProposalCreateResultSchema,
  type BrainProposalCreateRequest,
} from '../../../../shared/brain-contract.ts'
import { openAssistant, useLocalAssistant } from '@/features/ai-assistant'
import { DomainDialog, DomainTabs, formatLocalTime } from '@/features/domain/DomainLayout'
import { LocalApiError } from '../../../services/local-workbench/errors.ts'
import {
  DEFAULT_RECEIVE_SOURCE,
  PAGE_BRIDGE_PATHS,
  buildHandoffDraft,
  buildHandoffRequest,
  buildReceiveRequest,
  buildSavePanelRequest,
  buildWorkCreateRequest,
  buildWorkName,
  collectPanelInputs,
  createRequestId,
  declaredSlotsForWork,
  filterPagePanels,
  filterPageWorks,
  formatWorkStamp,
  isCurrentPageWork,
  normalizeReceiveSource,
  pageBridgeTitle,
  panelForWork,
  resolveWorkbenchPageId,
  sortOutputsNewestFirst,
  sortWorksNewestFirst,
  workOptionLabel,
} from './helpers.ts'
import './page-bridge.css'

export interface PageWorkbenchBridgeProps {
  /**
   * Optional shell override: receives the handoff draft and should place it
   * into the right assistant input without sending. When omitted the bridge
   * calls `openAssistant({ draft })` from the ai-assistant feature.
   */
  onOpenAssistant?: (draft: string) => void
  className?: string
}

type BridgeTab = 'work' | 'receive'
type BridgeBusy = 'propose' | 'save' | 'handoff' | 'receive' | null

const BRIDGE_TABS: readonly { id: BridgeTab; label: string }[] = [
  { id: 'work', label: '本页工作' },
  { id: 'receive', label: '收稿回填' },
]

interface PendingWorkIntent {
  panelId: string
  inputsKey: string
  name: string
  /** Kept until work/create succeeds so a retry never creates a second work. */
  createRequestId: string
  work: PanelWork | null
  handoffRequestId: string | null
  handoffText: string | null
}

function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof LocalApiError) return error.failure.message || fallback
  return fallback
}

function isUncertainError(error: unknown): boolean {
  return error instanceof LocalApiError && error.uncertain
}

function writeFailureMessage(error: unknown, fallback: string): string {
  const base = apiErrorMessage(error, fallback)
  if (isUncertainError(error)) {
    return `${base} 结果未知：请先点「刷新」核对，不要重复提交；当前草稿已保留。`
  }
  return `${base} 当前草稿已保留，可修改后再试。`
}

function FieldControl({
  field,
  value,
  disabled,
  onChange,
}: {
  field: PanelField
  value: string
  disabled: boolean
  onChange: (value: string) => void
}) {
  const id = `page-bridge-field-${field.key}`
  const wide = field.kind === 'textarea' || field.kind === 'checklist'
  const placeholder =
    field.kind === 'checklist'
      ? '每行一项，或用逗号分隔'
      : field.kind === 'number'
        ? '填写数字'
        : field.placeholder ?? `填写${field.label}`
  const label = (
    <span className="page-bridge-field__label">
      {field.label}
      {field.required ? (
        <span className="page-bridge-required" aria-hidden="true"> *</span>
      ) : (
        <span className="page-bridge-optional">（选填）</span>
      )}
    </span>
  )

  if (field.kind === 'select') {
    return (
      <label className={`page-bridge-field${wide ? ' page-bridge-field--wide' : ''}`} htmlFor={id}>
        {label}
        <select
          id={id}
          className="page-bridge-input"
          value={value}
          disabled={disabled}
          required={field.required}
          aria-required={field.required || undefined}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">请选择</option>
          {(field.options ?? []).map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </label>
    )
  }

  if (wide) {
    return (
      <label className="page-bridge-field page-bridge-field--wide" htmlFor={id}>
        {label}
        <textarea
          id={id}
          className="page-bridge-textarea"
          rows={3}
          value={value}
          maxLength={PANEL_LIMITS.inputValue}
          placeholder={placeholder}
          disabled={disabled}
          required={field.required}
          aria-required={field.required || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        {field.kind === 'checklist' ? (
          <span className="page-bridge-field__hint">每行一项，或用逗号分隔；按文本保存。</span>
        ) : null}
      </label>
    )
  }

  return (
    <label className="page-bridge-field" htmlFor={id}>
      {label}
      <input
        id={id}
        className="page-bridge-input"
        type={field.kind === 'number' ? 'number' : 'text'}
        inputMode={field.kind === 'number' ? 'decimal' : undefined}
        step={field.kind === 'number' ? 'any' : undefined}
        value={value}
        maxLength={field.kind === 'number' ? undefined : PANEL_LIMITS.inputValue}
        placeholder={placeholder}
        disabled={disabled}
        required={field.required}
        aria-required={field.required || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

/**
 * Floating "本页面板" entry for every registered `/workbench/<pageId>` page.
 * Mount inside LocalAssistantProvider + Router (ideally inside `.wb-shell` so
 * `--nav-width` and theme tokens are inherited). No props are required.
 */
export function PageWorkbenchBridge({ onOpenAssistant, className }: PageWorkbenchBridgeProps = {}) {
  const { pathname } = useLocation()
  const { store } = useLocalAssistant()
  const pageId = resolveWorkbenchPageId(pathname)
  const page = pageId ? PAGE_REGISTRY[pageId] : null

  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<BridgeTab>('work')
  const [snapshot, setSnapshot] = useState<PanelSnapshot | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState<BridgeBusy>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  const [describeText, setDescribeText] = useState('')
  const [proposal, setProposal] = useState<PanelProposal | null>(null)
  const [selectedPanelId, setSelectedPanelId] = useState('')
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({})
  const [handoffDone, setHandoffDone] = useState(false)

  const [selectedWorkId, setSelectedWorkId] = useState('')
  const [slot, setSlot] = useState('')
  const [receiveText, setReceiveText] = useState('')
  const [sourceText, setSourceText] = useState(DEFAULT_RECEIVE_SOURCE)
  const [receiveError, setReceiveError] = useState<string | null>(null)
  const [receiveNotice, setReceiveNotice] = useState<string | null>(null)
  const [copyError, setCopyError] = useState<string | null>(null)
  const [copiedRef, setCopiedRef] = useState<{ workId: string; slot: string; text: string } | null>(null)
  const [memoryBusyKey, setMemoryBusyKey] = useState<string | null>(null)
  const [memoryError, setMemoryError] = useState<string | null>(null)
  const [memoryNotice, setMemoryNotice] = useState<string | null>(null)
  const [memorySavedKeys, setMemorySavedKeys] = useState<string[]>([])

  /** Bumped on page change/unmount; stale write responses are ignored. */
  const epochRef = useRef(0)
  const loadSeqRef = useRef(0)
  const loadAbortRef = useRef<AbortController | null>(null)
  const writeAbortRef = useRef<AbortController | null>(null)
  const pendingIdsRef = useRef<Map<string, string>>(new Map())
  const pendingWorkRef = useRef<PendingWorkIntent | null>(null)

  const requestIdFor = (scope: string, key: string): string => {
    const composite = `${scope}:${key}`
    let id = pendingIdsRef.current.get(composite)
    if (!id) {
      id = createRequestId()
      pendingIdsRef.current.set(composite, id)
    }
    return id
  }

  const loadSnapshot = useCallback(async () => {
    if (!pageId) return
    const epoch = epochRef.current
    const seq = ++loadSeqRef.current
    loadAbortRef.current?.abort()
    const controller = new AbortController()
    loadAbortRef.current = controller
    setLoading(true)
    setLoadError(null)
    try {
      const next = await store
        .getClient()
        .postDomain(PAGE_BRIDGE_PATHS.snapshot, { requestId: createRequestId() }, PanelSnapshotSchema, controller.signal)
      if (epoch !== epochRef.current || seq !== loadSeqRef.current || controller.signal.aborted) return
      setSnapshot(next)
      setLoading(false)
    } catch (error) {
      if (epoch !== epochRef.current || seq !== loadSeqRef.current || controller.signal.aborted) return
      setLoading(false)
      setLoadError(apiErrorMessage(error, '读取本页面板与工作记录失败，请稍后重试。'))
    }
  }, [pageId, store])

  // Reset all page-scoped state when the route changes to another page.
  useEffect(() => {
    epochRef.current += 1
    loadSeqRef.current += 1
    loadAbortRef.current?.abort()
    writeAbortRef.current?.abort()
    pendingIdsRef.current.clear()
    pendingWorkRef.current = null
    setOpen(false)
    setTab('work')
    setSnapshot(null)
    setLoading(false)
    setLoadError(null)
    setBusy(null)
    setActionError(null)
    setActionNotice(null)
    setDescribeText('')
    setProposal(null)
    setSelectedPanelId('')
    setFieldValues({})
    setHandoffDone(false)
    setSelectedWorkId('')
    setSlot('')
    setReceiveText('')
    setSourceText(DEFAULT_RECEIVE_SOURCE)
    setReceiveError(null)
    setReceiveNotice(null)
    setCopyError(null)
    setCopiedRef(null)
  }, [pageId])

  // Abort whatever is in flight when the bridge unmounts.
  useEffect(() => {
    return () => {
      epochRef.current += 1
      loadSeqRef.current += 1
      loadAbortRef.current?.abort()
      writeAbortRef.current?.abort()
    }
  }, [])

  // Read the snapshot each time the dialog opens (or the page changes while open).
  useEffect(() => {
    if (!open || !pageId) return
    void loadSnapshot()
  }, [open, pageId, loadSnapshot])

  const panelsForPage = useMemo(
    () => (snapshot && pageId ? filterPagePanels(snapshot.panels, pageId) : []),
    [snapshot, pageId],
  )

  useEffect(() => {
    if (!snapshot) return
    setSelectedPanelId((current) => {
      if (current && panelsForPage.some((panel) => panel.id === current)) return current
      return panelsForPage[0]?.id ?? ''
    })
  }, [snapshot, panelsForPage])

  // Every new work starts from a blank form; switching the selected panel clears it.
  useEffect(() => {
    setFieldValues({})
    setHandoffDone(false)
  }, [selectedPanelId])

  const selectedPanel = panelsForPage.find((panel) => panel.id === selectedPanelId) ?? null

  const worksForPage = useMemo(
    () =>
      snapshot && pageId
        ? sortWorksNewestFirst(filterPageWorks(snapshot.works, snapshot.panels, pageId, selectedPanelId || null))
        : [],
    [snapshot, pageId, selectedPanelId],
  )

  useEffect(() => {
    if (!snapshot) return
    setSelectedWorkId((current) => {
      if (current && worksForPage.some((work) => work.id === current)) return current
      return worksForPage[0]?.id ?? ''
    })
  }, [snapshot, worksForPage])

  const selectedWork = worksForPage.find((work) => work.id === selectedWorkId) ?? null
  const panelForSelectedWork = selectedWork && snapshot ? panelForWork(selectedWork, snapshot.panels) ?? null : null
  const availableSlots = useMemo(
    () =>
      selectedWork && snapshot
        ? declaredSlotsForWork(selectedWork, snapshot.panels, declaredOutputSlots)
        : [],
    [selectedWork, snapshot],
  )
  const selectedWorkIsCurrentPage =
    selectedWork && snapshot && pageId ? isCurrentPageWork(selectedWork, snapshot.panels, pageId) : false

  useEffect(() => {
    setSlot((current) => (current && availableSlots.includes(current) ? current : availableSlots[0] ?? ''))
  }, [availableSlots])

  const sortedOutputs = selectedWork ? sortOutputsNewestFirst(selectedWork.outputs) : []
  const copiedVisible =
    copiedRef !== null &&
    selectedWork !== null &&
    copiedRef.workId === selectedWork.id &&
    selectedWork.outputs.some((output) => output.slot === copiedRef.slot && output.text === copiedRef.text)

  const handleTabChange = (next: BridgeTab) => {
    setTab(next)
    setActionError(null)
    setActionNotice(null)
    setReceiveError(null)
    setReceiveNotice(null)
    setCopyError(null)
  }

  const handleFieldChange = (key: string, value: string) => {
    setFieldValues((prev) => ({ ...prev, [key]: value }))
    setHandoffDone(false)
    setActionError(null)
  }

  const saveProposal = async (source: PanelProposal, successNote: string) => {
    if (busy) return
    const epoch = epochRef.current
    setActionError(null)
    setActionNotice(null)
    const key = JSON.stringify(buildSavePanelRequest(source, ''))
    const requestId = requestIdFor('save', key)
    const body = buildSavePanelRequest(source, requestId)
    const parsed = SavePanelRequestSchema.safeParse(body)
    if (!parsed.success) {
      setActionError(`面板草案未通过校验：${parsed.error.issues[0]?.message ?? '请检查字段内容'}`)
      return
    }
    setBusy('save')
    const controller = new AbortController()
    writeAbortRef.current?.abort()
    writeAbortRef.current = controller
    try {
      const saved = await store
        .getClient()
        .postDomain(PAGE_BRIDGE_PATHS.save, parsed.data, PanelSpecSchema, controller.signal)
      if (epoch !== epochRef.current) return
      pendingIdsRef.current.delete(`save:${key}`)
      setSnapshot((prev) =>
        prev
          ? { ...prev, panels: [...prev.panels.filter((panel) => panel.id !== saved.id), saved] }
          : prev,
      )
      setSelectedPanelId(saved.id)
      setProposal(null)
      setDescribeText('')
      setActionNotice(`${successNote}，修订 ${saved.revision}。`)
      await loadSnapshot()
    } catch (error) {
      if (epoch !== epochRef.current || controller.signal.aborted) return
      setActionError(writeFailureMessage(error, '保存面板失败'))
    } finally {
      if (epoch === epochRef.current) setBusy(null)
    }
  }

  const handleCreateTemplate = async () => {
    if (!pageId || busy) return
    let draft: PanelProposal
    try {
      draft = createPagePanelProposal(pageId)
    } catch (error) {
      setActionError(apiErrorMessage(error, '生成页面模板失败'))
      return
    }
    await saveProposal(draft, `已保存本页工作面板「${draft.name}」`)
  }

  const handleSaveProposal = async () => {
    if (!proposal || busy) return
    await saveProposal(proposal, `已保存草案「${proposal.name}」为我的面板`)
  }

  const handleProposeFromText = async () => {
    if (!pageId || busy) return
    const text = describeText.trim()
    if (text === '') {
      setActionError('请先写下本页的做法描述，再生成草案。')
      return
    }
    const epoch = epochRef.current
    setActionError(null)
    setActionNotice(null)
    const key = JSON.stringify({ pageId, text })
    const requestId = requestIdFor('proposal', key)
    setBusy('propose')
    const controller = new AbortController()
    writeAbortRef.current?.abort()
    writeAbortRef.current = controller
    try {
      const result = await store
        .getClient()
        .postDomain(
          PAGE_BRIDGE_PATHS.proposalFromText,
          { text, pageId, requestId },
          PanelProposalSchema,
          controller.signal,
        )
      if (epoch !== epochRef.current) return
      pendingIdsRef.current.delete(`proposal:${key}`)
      setProposal(result)
      setActionNotice('已按本地规则生成草案（未调用模型）；确认后可保存为我的面板。')
    } catch (error) {
      if (epoch !== epochRef.current || controller.signal.aborted) return
      setActionError(writeFailureMessage(error, '生成面板草案失败'))
    } finally {
      if (epoch === epochRef.current) setBusy(null)
    }
  }

  const handleHandoff = async () => {
    if (!pageId || !page || !selectedPanel || busy) return
    const collected = collectPanelInputs(selectedPanel.fields, fieldValues)
    if (collected.missing.length > 0) {
      setActionError(`请先填写必填字段：${collected.missing.join('、')}`)
      return
    }
    if (collected.tooLong.length > 0) {
      setActionError(`以下字段超过 ${PANEL_LIMITS.inputValue} 字上限：${collected.tooLong.join('、')}`)
      return
    }
    const inputsCheck = PanelInputsSchema.safeParse(collected.inputs)
    if (!inputsCheck.success) {
      setActionError(`输入未通过校验：${inputsCheck.error.issues[0]?.message ?? '请检查字段内容'}`)
      return
    }
    const inputs = inputsCheck.data
    const epoch = epochRef.current
    setActionError(null)
    setActionNotice(null)
    setBusy('handoff')
    const controller = new AbortController()
    writeAbortRef.current?.abort()
    writeAbortRef.current = controller
    try {
      const inputsKey = JSON.stringify({
        panelId: selectedPanel.id,
        fields: selectedPanel.fields.map((field) => [field.key, fieldValues[field.key] ?? '']),
      })
      let pending = pendingWorkRef.current
      if (!pending || pending.panelId !== selectedPanel.id || pending.inputsKey !== inputsKey) {
        pending = {
          panelId: selectedPanel.id,
          inputsKey,
          name: buildWorkName(page.label, new Date()),
          createRequestId: createRequestId(),
          work: null,
          handoffRequestId: null,
          handoffText: null,
        }
        pendingWorkRef.current = pending
      }
      let work = pending.work
      if (!work) {
        const createBody = buildWorkCreateRequest(selectedPanel, pending.name, inputs, pending.createRequestId)
        const createCheck = WorkCreateRequestSchema.safeParse(createBody)
        if (!createCheck.success) {
          setActionError(`本次工作未通过校验：${createCheck.error.issues[0]?.message ?? '请检查输入'}`)
          return
        }
        work = await store
          .getClient()
          .postDomain(PAGE_BRIDGE_PATHS.workCreate, createCheck.data, PanelWorkSchema, controller.signal)
        if (epoch !== epochRef.current) return
        pending.work = work
        setActionNotice(`已建立本次工作「${work.name}」，正在保存交接稿…`)
      }
      if (!pending.handoffRequestId || pending.handoffText === null) {
        pending.handoffText = buildHandoffDraft({
          pageLabel: page.label,
          panelName: selectedPanel.name,
          fields: selectedPanel.fields,
          values: inputs,
          stamp: formatWorkStamp(new Date()),
        })
        pending.handoffRequestId = createRequestId()
      }
      const handoffBody = buildHandoffRequest(work, pending.handoffText, pending.handoffRequestId)
      const handoffCheck = WorkHandoffRequestSchema.safeParse(handoffBody)
      if (!handoffCheck.success) {
        setActionError(`交接文本未通过校验：${handoffCheck.error.issues[0]?.message ?? '请精简输入后重试'}`)
        return
      }
      const updated = await store
        .getClient()
        .postDomain(PAGE_BRIDGE_PATHS.workHandoff, handoffCheck.data, PanelWorkSchema, controller.signal)
      if (epoch !== epochRef.current) return
      pendingWorkRef.current = null
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              works: prev.works.some((item) => item.id === updated.id)
                ? prev.works.map((item) => (item.id === updated.id ? updated : item))
                : [updated, ...prev.works],
            }
          : prev,
      )
      let assistantOpened = true
      try {
        if (onOpenAssistant) onOpenAssistant(pending.handoffText)
        else openAssistant({ draft: pending.handoffText })
      } catch {
        assistantOpened = false
      }
      await loadSnapshot()
      if (epoch !== epochRef.current) return
      if (assistantOpened) {
        setFieldValues({})
        setHandoffDone(true)
        setActionNotice(`已保存本次工作「${updated.name}」（修订 ${updated.revision}）。`)
      } else {
        setActionError('交接稿已保存到本次工作，但未能打开右栏助手。请手动打开右侧助手，关闭后重新带入一次。')
      }
    } catch (error) {
      if (epoch !== epochRef.current || controller.signal.aborted) return
      setActionError(writeFailureMessage(error, '存入本次工作或带入右栏失败'))
      // pendingWorkRef is kept so a retry reuses the created work and request ids.
    } finally {
      if (epoch === epochRef.current) setBusy(null)
    }
  }

  const handleSelectWork = (workId: string) => {
    setSelectedWorkId(workId)
    setReceiveText('')
    setReceiveError(null)
    setReceiveNotice(null)
    setCopyError(null)
    setCopiedRef(null)
  }

  const handleReceive = async () => {
    if (!pageId || busy) return
    if (!selectedWork) {
      setReceiveError('请先选择一份与本页关联的工作。')
      return
    }
    if (!slot || !availableSlots.includes(slot)) {
      setReceiveError('请选择这份工作声明过的输出槽位。')
      return
    }
    if (receiveText.trim() === '') {
      setReceiveError('请先粘贴或输入已审文本。')
      return
    }
    const source = normalizeReceiveSource(sourceText)
    const sourceCheck = SourceSchema.safeParse(source)
    if (!sourceCheck.success) {
      setReceiveError(`来源未通过校验：${sourceCheck.error.issues[0]?.message ?? '请修改来源说明'}`)
      return
    }
    const key = JSON.stringify({
      workId: selectedWork.id,
      expectedRevision: selectedWork.revision,
      slot,
      text: receiveText,
      source: sourceCheck.data,
    })
    const requestId = requestIdFor('receive', key)
    const body = buildReceiveRequest(
      selectedWork,
      { slot, text: receiveText, source: sourceCheck.data },
      requestId,
    )
    const check = WorkReceiveRequestSchema.safeParse(body)
    if (!check.success) {
      setReceiveError(`收稿内容未通过校验：${check.error.issues[0]?.message ?? '请检查文本'}`)
      return
    }
    const epoch = epochRef.current
    setReceiveError(null)
    setReceiveNotice(null)
    setCopyError(null)
    setActionError(null)
    setBusy('receive')
    const controller = new AbortController()
    writeAbortRef.current?.abort()
    writeAbortRef.current = controller
    try {
      const result = await store
        .getClient()
        .postDomain(PAGE_BRIDGE_PATHS.workReceive, check.data, WorkReceiveResultSchema, controller.signal)
      if (epoch !== epochRef.current) return
      pendingIdsRef.current.delete(`receive:${key}`)
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              works: prev.works.map((work) => (work.id === result.work.id ? result.work : work)),
            }
          : prev,
      )
      setReceiveText('')
      setCopiedRef(null)
      setReceiveNotice(
        `已登记到槽位「${result.output.slot}」，来源：${result.output.source}，槽位版本 ${result.slotVersion}。可在下方输出历史复制回填稿。`,
      )
      await loadSnapshot()
    } catch (error) {
      if (epoch !== epochRef.current || controller.signal.aborted) return
      setReceiveError(writeFailureMessage(error, '登记收稿失败'))
    } finally {
      if (epoch === epochRef.current) setBusy(null)
    }
  }

  const handleCopy = async (output: PanelOutput) => {
    setCopyError(null)
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        throw new Error('clipboard unavailable')
      }
      await navigator.clipboard.writeText(output.text)
      if (!selectedWork) return
      setCopiedRef({ workId: selectedWork.id, slot: output.slot, text: output.text })
    } catch {
      setCopiedRef(null)
      setCopyError('复制失败：浏览器未允许写入剪贴板。请在输出文本中手动选择并复制。')
    }
  }

  /** 面板输出 → 我的记忆“待确认”候选；只创建提案，不直接写正式记忆或调用模型。 */
  const handleSaveOutputAsMemory = async (output: PanelOutput, outputKey: string) => {
    if (memoryBusyKey !== null || memorySavedKeys.includes(outputKey)) return
    const text = output.text.trim()
    setMemoryError(null)
    setMemoryNotice(null)
    if (text === '') {
      setMemoryError('这份输出没有正文，不能存为记忆候选。')
      return
    }
    const request: BrainProposalCreateRequest = {
      requestId: createRequestId(),
      title: `${page?.label ?? '面板输出'} · ${output.slot}`.slice(0, 100),
      body: text.slice(0, 60_000),
      sourceKind: 'manual',
      sourceText: text.slice(0, 8_000),
      rationale: `来自面板工作「${selectedWork?.name ?? '本次工作'}」槽位「${output.slot}」的手动输出，由我选择存为待确认记忆候选。`.slice(0, 400),
    }
    const checked = BrainProposalCreateRequestSchema.safeParse(request)
    if (!checked.success) {
      setMemoryError(`输出内容不能创建记忆候选：${checked.error.issues[0]?.message ?? '请检查内容与长度'}`)
      return
    }
    const epoch = epochRef.current
    setMemoryBusyKey(outputKey)
    try {
      await store
        .getClient()
        .postDomain('/brain/proposal/create', checked.data, BrainProposalCreateResultSchema)
      if (epoch !== epochRef.current) return
      setMemorySavedKeys((prev) => [...prev, outputKey])
      setMemoryNotice(
        '已存为记忆候选（待确认）。请到“我的记忆 → 待确认”审核、修改并接受后，才会写入正式记忆；不会自动改写规则，也不会调用模型。',
      )
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('no996:brain-updated'))
    } catch (error) {
      if (epoch !== epochRef.current) return
      setMemoryError(
        error instanceof LocalApiError
          ? `保存记忆候选失败：${error.message}`
          : '保存记忆候选失败，请稍后重试；不会自动重试或改写正式记忆。',
      )
    } finally {
      if (epoch === epochRef.current) setMemoryBusyKey(null)
    }
  }

  if (!pageId || !page) return null

  const disabled = busy !== null

  return (
    <>
      <button
        type="button"
        className={`page-bridge-launcher${className ? ` ${className}` : ''}`}
        aria-label={`本页面板：打开「${page.label}」的本页工作台`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <ClipboardList size={16} aria-hidden="true" />
        <span className="page-bridge-launcher__text">本页面板</span>
      </button>

      <DomainDialog open={open} title={pageBridgeTitle(page)} onClose={() => setOpen(false)} wide>
        <div className="page-bridge">
          <p className="page-bridge-lead">
            在「{page.label}」内保存自己的面板、填一份本次输入并生成右栏交接草稿，或把已审文本登记到工作输出槽后再人工复制回填。本桥不调用模型，不创建任务，也不直接改动原页面状态。
          </p>

          <div className="page-bridge-toolbar">
            <DomainTabs tabs={BRIDGE_TABS} value={tab} onChange={handleTabChange} label="本页面板功能" />
            <button
              type="button"
              className="page-bridge-btn page-bridge-btn--ghost"
              onClick={() => void loadSnapshot()}
              disabled={loading || disabled}
              aria-label="刷新本页面板与工作记录"
            >
              {loading ? (
                <LoaderCircle size={14} className="page-bridge-spin" aria-hidden="true" />
              ) : (
                <RefreshCw size={14} aria-hidden="true" />
              )}
              刷新
            </button>
          </div>

          {loading ? (
            <div className="page-bridge-status" role="status" aria-live="polite">
              <LoaderCircle size={14} className="page-bridge-spin" aria-hidden="true" />
              正在读取本页面板与工作记录…
            </div>
          ) : null}

          {loadError ? (
            <div className="page-bridge-error" role="alert">
              <span>{loadError}</span>
              <button
                type="button"
                className="page-bridge-btn page-bridge-btn--small"
                onClick={() => void loadSnapshot()}
                disabled={loading}
                aria-label="重试读取本页面板与工作记录"
              >
                重试
              </button>
            </div>
          ) : null}

          {actionError ? <div className="page-bridge-error" role="alert">{actionError}</div> : null}
          {actionNotice ? (
            <div className="page-bridge-notice" role="status" aria-live="polite">{actionNotice}</div>
          ) : null}

          {tab === 'work' ? (
            <div className="page-bridge-panel" role="tabpanel" aria-label="本页工作">
              {!snapshot && !loading && !loadError ? (
                <p className="page-bridge-empty">尚未读取本页面板。点击「刷新」读取。</p>
              ) : null}

              {snapshot && panelsForPage.length === 0 ? (
                <section className="page-bridge-section" aria-label="创建本页工作面板">
                  <h3 className="page-bridge-section__title">本页还没有面板</h3>
                  <p className="page-bridge-hint">
                    按「{page.label}」的页面输入与交付槽生成一个纯手工面板草案（本地规则，不调用模型），保存后归入你的面板。
                  </p>
                  <div className="page-bridge-actions">
                    <button
                      type="button"
                      className="page-bridge-btn page-bridge-btn--primary"
                      onClick={() => void handleCreateTemplate()}
                      disabled={disabled}
                      aria-label={`创建本页工作面板：保存「${page.label}工作面板」`}
                    >
                      {busy === 'save' ? (
                        <LoaderCircle size={14} className="page-bridge-spin" aria-hidden="true" />
                      ) : (
                        <Plus size={14} aria-hidden="true" />
                      )}
                      创建本页工作面板
                    </button>
                  </div>
                </section>
              ) : null}

              {snapshot ? (
                <section className="page-bridge-section" aria-label="按本页做法生成面板草案">
                  <h3 className="page-bridge-section__title">也可以描述本页做法</h3>
                  <label className="page-bridge-field" htmlFor="page-bridge-describe">
                    <span className="page-bridge-field__label">本页做法描述</span>
                    <textarea
                      id="page-bridge-describe"
                      className="page-bridge-textarea"
                      rows={3}
                      value={describeText}
                      maxLength={PANEL_LIMITS.proposalText}
                      placeholder="例如：先填产品、卖点和渠道规则，再写三条文案，由我逐条核对后手工回填。"
                      disabled={disabled}
                      onChange={(event) => {
                        setDescribeText(event.target.value)
                        setProposal(null)
                        setActionError(null)
                      }}
                    />
                  </label>
                  <div className="page-bridge-actions">
                    <button
                      type="button"
                      className="page-bridge-btn"
                      onClick={() => void handleProposeFromText()}
                      disabled={disabled || describeText.trim() === ''}
                      aria-label="按本地规则生成本页面板草案"
                    >
                      {busy === 'propose' ? (
                        <LoaderCircle size={14} className="page-bridge-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles size={14} aria-hidden="true" />
                      )}
                      按本地规则生成草案
                    </button>
                    <span className="page-bridge-hint">只按本地规则整理成结构化草案，不调用模型。</span>
                  </div>
                  {proposal ? (
                    <div className="page-bridge-proposal" aria-label="面板草案预览">
                      <p className="page-bridge-proposal__name">{proposal.name}</p>
                      <p className="page-bridge-proposal__desc">{proposal.description}</p>
                      <p className="page-bridge-hint">
                        生成方式：{proposal.generatedBy === 'local-rule' ? '本地规则' : '页面模板'} · {proposal.notice}
                      </p>
                      <p className="page-bridge-hint">
                        字段：{proposal.fields.length === 0 ? '无' : proposal.fields.map((field) => field.label).join('、')}
                        ；步骤：{proposal.steps.length === 0 ? '无' : proposal.steps.map((step) => step.name).join('、')}
                      </p>
                      {proposal.missing.length > 0 ? (
                        <div className="page-bridge-warn" role="note">
                          草案缺项：{proposal.missing.join('；')}
                        </div>
                      ) : null}
                      <div className="page-bridge-actions">
                        <button
                          type="button"
                          className="page-bridge-btn page-bridge-btn--primary"
                          onClick={() => void handleSaveProposal()}
                          disabled={disabled}
                          aria-label={`保存草案「${proposal.name}」为我的面板`}
                        >
                          {busy === 'save' ? (
                            <LoaderCircle size={14} className="page-bridge-spin" aria-hidden="true" />
                          ) : (
                            <Check size={14} aria-hidden="true" />
                          )}
                          保存为我的面板
                        </button>
                      </div>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {snapshot && panelsForPage.length > 0 ? (
                <section className="page-bridge-section" aria-label="已保存的本页面板">
                  <label className="page-bridge-field" htmlFor="page-bridge-panel-select">
                    <span className="page-bridge-field__label">已保存的本页面板</span>
                    <select
                      id="page-bridge-panel-select"
                      className="page-bridge-input"
                      value={selectedPanelId}
                      disabled={disabled}
                      aria-label="选择已保存的本页面板"
                      onChange={(event) => {
                        setSelectedPanelId(event.target.value)
                        setActionError(null)
                        setHandoffDone(false)
                      }}
                    >
                      {panelsForPage.map((panel) => (
                        <option key={panel.id} value={panel.id}>
                          {panel.name}（修订 {panel.revision}{panel.pinned ? ' · 已固定' : ''}）
                        </option>
                      ))}
                    </select>
                  </label>

                  {selectedPanel ? (
                    <>
                      {selectedPanel.description ? (
                        <p className="page-bridge-hint">{selectedPanel.description}</p>
                      ) : null}
                      <div className="page-bridge-fields">
                        {selectedPanel.fields.length === 0 ? (
                          <p className="page-bridge-hint">这个面板没有输入字段，可直接带入右栏。</p>
                        ) : (
                          selectedPanel.fields.map((field) => (
                            <FieldControl
                              key={field.key}
                              field={field}
                              value={fieldValues[field.key] ?? ''}
                              disabled={disabled}
                              onChange={(value) => handleFieldChange(field.key, value)}
                            />
                          ))
                        )}
                      </div>
                      {selectedPanel.fields.length > 0 ? (
                        <p className="page-bridge-hint">
                          表单每次从空白开始，不继承上次工作填写的业务值；checklist 按文本保存，可每行一项或用逗号分隔。
                        </p>
                      ) : null}
                      <div className="page-bridge-actions">
                        <button
                          type="button"
                          className="page-bridge-btn page-bridge-btn--primary"
                          onClick={() => void handleHandoff()}
                          disabled={disabled}
                          aria-label="带入右侧助手：建立本次工作并把交接草稿写入右栏输入框"
                        >
                          {busy === 'handoff' ? (
                            <LoaderCircle size={14} className="page-bridge-spin" aria-hidden="true" />
                          ) : (
                            <Send size={14} aria-hidden="true" />
                          )}
                          带入右侧助手
                        </button>
                        <span className="page-bridge-hint">
                          先存入一份新的本次工作，再把交接稿放进右栏输入框；不会自动发送。
                        </span>
                      </div>
                      {handoffDone ? (
                        <div className="page-bridge-success" role="status" aria-live="polite">
                          <Check size={15} aria-hidden="true" />
                          <div>
                            <p className="page-bridge-success__title">已带入右栏草稿 · 尚未发送</p>
                            <p className="page-bridge-hint">请关闭本窗口，在右侧助手核对交接稿后自行发送。</p>
                          </div>
                        </div>
                      ) : null}
                    </>
                  ) : null}
                </section>
              ) : null}
            </div>
          ) : (
            <div className="page-bridge-panel" role="tabpanel" aria-label="收稿回填">
              <p className="page-bridge-lead">
                把已审文本登记到本页工作的输出槽，再从输出历史复制回填稿。复制只写入剪贴板，不会自动修改原页面任何控件。
              </p>

              {!snapshot && !loading && !loadError ? (
                <p className="page-bridge-empty">尚未读取本页工作记录。点击「刷新」读取。</p>
              ) : null}

              {snapshot && worksForPage.length === 0 ? (
                <div className="page-bridge-empty">
                  <p className="page-bridge-empty__title">还没有与本页关联的工作记录</p>
                  <p className="page-bridge-hint">
                    先在「本页工作」里填写一次输入并带入右栏；保存后的本次工作会出现在这里，收稿记录也保存在这份工作中。
                  </p>
                  <button type="button" className="page-bridge-btn" onClick={() => handleTabChange('work')}>
                    去「本页工作」
                  </button>
                </div>
              ) : null}

              {snapshot && worksForPage.length > 0 ? (
                <>
                  <label className="page-bridge-field" htmlFor="page-bridge-work-select">
                    <span className="page-bridge-field__label">本次工作</span>
                    <select
                      id="page-bridge-work-select"
                      className="page-bridge-input"
                      value={selectedWorkId}
                      disabled={disabled}
                      aria-label="选择本次工作"
                      onChange={(event) => handleSelectWork(event.target.value)}
                    >
                      {worksForPage.map((work) => (
                        <option key={work.id} value={work.id}>
                          {workOptionLabel(work, panelForWork(work, snapshot.panels)?.name ?? null)}
                        </option>
                      ))}
                    </select>
                  </label>

                  {selectedWork ? (
                    <>
                      {!selectedWorkIsCurrentPage ? (
                        <div className="page-bridge-warn" role="alert">
                          这份工作不是当前原页「{page.label}」的面板产生的，不能自动回填本页；仍可登记收稿并复制为回填稿，请回到对应页面粘贴校对。
                        </div>
                      ) : null}

                      <p className="page-bridge-hint">
                        面板：{panelForSelectedWork?.name ?? `未找到（${selectedWork.panelId}）`} · 修订 {selectedWork.revision} · 更新于 {formatLocalTime(selectedWork.updatedAt)}
                      </p>

                      {!panelForSelectedWork ? (
                        <div className="page-bridge-error" role="alert">
                          未在快照中找到这份工作对应的面板，无法确认它声明过的输出槽。
                        </div>
                      ) : null}

                      {panelForSelectedWork && availableSlots.length === 0 ? (
                        <div className="page-bridge-error" role="alert">
                          这份工作的面板没有声明任何输出槽（步骤的 outputSlot 或 outputs 分区），不能登记收稿。
                        </div>
                      ) : null}

                      {availableSlots.length > 0 ? (
                        <label className="page-bridge-field" htmlFor="page-bridge-slot-select">
                          <span className="page-bridge-field__label">回填槽位</span>
                          <select
                            id="page-bridge-slot-select"
                            className="page-bridge-input"
                            value={slot}
                            disabled={disabled}
                            aria-label="选择回填槽位"
                            onChange={(event) => {
                              setSlot(event.target.value)
                              setReceiveError(null)
                              setReceiveNotice(null)
                            }}
                          >
                            {availableSlots.map((slotKey) => (
                              <option key={slotKey} value={slotKey}>{slotKey}</option>
                            ))}
                          </select>
                          <span className="page-bridge-field__hint">
                            槽位来自面板声明的输出槽（步骤 outputSlot 或 outputs 分区）。
                          </span>
                        </label>
                      ) : null}

                      <div className="page-bridge-form">
                        <label className="page-bridge-field" htmlFor="page-bridge-receive-text">
                          <span className="page-bridge-field__label">已审文本</span>
                          <textarea
                            id="page-bridge-receive-text"
                            className="page-bridge-textarea"
                            rows={6}
                            value={receiveText}
                            maxLength={PANEL_LIMITS.outputText}
                            placeholder="粘贴已经核对过的交付文本…"
                            disabled={disabled}
                            aria-label="已审文本"
                            onChange={(event) => {
                              setReceiveText(event.target.value)
                              setReceiveError(null)
                            }}
                          />
                          <span className="page-bridge-field__hint">
                            由你本人确认后再粘贴；本桥只登记文本与来源，不调用模型。
                          </span>
                        </label>
                        <label className="page-bridge-field" htmlFor="page-bridge-source">
                          <span className="page-bridge-field__label">来源</span>
                          <input
                            id="page-bridge-source"
                            className="page-bridge-input"
                            type="text"
                            value={sourceText}
                            maxLength={PANEL_LIMITS.source}
                            placeholder={DEFAULT_RECEIVE_SOURCE}
                            disabled={disabled}
                            aria-label="来源"
                            onChange={(event) => setSourceText(event.target.value)}
                          />
                          <span className="page-bridge-field__hint">
                            留空按「{DEFAULT_RECEIVE_SOURCE}」记录；请如实填写来源。
                          </span>
                        </label>
                      </div>

                      {receiveError ? <div className="page-bridge-error" role="alert">{receiveError}</div> : null}
                      {receiveNotice ? (
                        <div className="page-bridge-notice" role="status" aria-live="polite">{receiveNotice}</div>
                      ) : null}

                      <div className="page-bridge-actions">
                        <button
                          type="button"
                          className="page-bridge-btn page-bridge-btn--primary"
                          onClick={() => void handleReceive()}
                          disabled={disabled || !panelForSelectedWork || availableSlots.length === 0 || slot === ''}
                          aria-label="登记收稿：把已审文本登记到所选输出槽"
                        >
                          {busy === 'receive' ? (
                            <LoaderCircle size={14} className="page-bridge-spin" aria-hidden="true" />
                          ) : (
                            <Check size={14} aria-hidden="true" />
                          )}
                          登记收稿
                        </button>
                        <span className="page-bridge-hint">
                          登记只写入这份工作的输出历史，不会修改原页面表单；写操作需要你手动重试。
                        </span>
                      </div>

                      <section className="page-bridge-section" aria-label="输出历史">
                        <h3 className="page-bridge-section__title">输出历史</h3>
                        {sortedOutputs.length === 0 ? (
                          <p className="page-bridge-empty">
                            这份工作还没有登记过输出。收到已审文本后在上方登记，历史会按新到旧显示在这里。
                          </p>
                        ) : (
                          <ul className="page-bridge-outputs">
                            {sortedOutputs.map((output, index) => (
                              <li
                                key={`${output.slot}-${output.updatedAt}-${index}`}
                                className="page-bridge-output"
                              >
                                <div className="page-bridge-output__head">
                                  <span className="page-bridge-badge">槽位 {output.slot}</span>
                                  <span className="page-bridge-output__meta">
                                    来源：{output.source} · {formatLocalTime(output.updatedAt)}
                                  </span>
                                  <button
                                    type="button"
                                    className="page-bridge-btn page-bridge-btn--small"
                                    onClick={() => void handleCopy(output)}
                                    aria-label={`复制槽位「${output.slot}」的回填稿`}
                                  >
                                    <Copy size={13} aria-hidden="true" />
                                    复制为回填稿
                                  </button>
                                  <button
                                    type="button"
                                    className="page-bridge-btn page-bridge-btn--small"
                                    onClick={() => void handleSaveOutputAsMemory(output, `${selectedWork?.id}:${output.slot}:${output.updatedAt}:${index}`)}
                                    disabled={memoryBusyKey !== null || memorySavedKeys.includes(`${selectedWork?.id}:${output.slot}:${output.updatedAt}:${index}`)}
                                    aria-label={`将槽位「${output.slot}」的这份输出存为记忆候选`}
                                  >
                                    <Sparkles size={13} aria-hidden="true" />
                                    {memoryBusyKey === `${selectedWork?.id}:${output.slot}:${output.updatedAt}:${index}`
                                      ? '保存中…'
                                      : memorySavedKeys.includes(`${selectedWork?.id}:${output.slot}:${output.updatedAt}:${index}`)
                                        ? '已存为候选'
                                        : '存为记忆候选'}
                                  </button>
                                </div>
                                <pre className="page-bridge-output__text">{output.text}</pre>
                              </li>
                            ))}
                          </ul>
                        )}
                        {copyError ? <div className="page-bridge-error" role="alert">{copyError}</div> : null}
                        {memoryError ? <div className="page-bridge-error" role="alert">{memoryError}</div> : null}
                        {memoryNotice ? (
                          <div className="page-bridge-success" role="status" aria-live="polite">
                            <Sparkles size={15} aria-hidden="true" />
                            <p>{memoryNotice}</p>
                          </div>
                        ) : null}
                        {copiedVisible ? (
                          <div className="page-bridge-success" role="status" aria-live="polite">
                            <ClipboardList size={15} aria-hidden="true" />
                            <p>已复制为回填稿，请回到本页对应控件粘贴并校对；本桥未直接改原页状态</p>
                          </div>
                        ) : null}
                        <p className="page-bridge-hint">
                          复制只写入系统剪贴板，不改动原页面任何控件；回填需要你本人回到原页粘贴并校对。
                          “存为记忆候选”只创建待确认提案，不会直接写入正式记忆、修改规则或调用模型。
                        </p>
                      </section>
                    </>
                  ) : null}
                </>
              ) : null}
            </div>
          )}
        </div>
      </DomainDialog>
    </>
  )
}

export default PageWorkbenchBridge
