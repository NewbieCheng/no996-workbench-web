/**
 * Restored 采集与素材 (extension) studio page — main-branch visual layer.
 *
 * Phase 1 is deliberately local-only: this page restores the main-branch
 * extension install/connection, capture workbench and material-library layout
 * on top of the shared `.no996-restored` tokens. It never touches the network,
 * browser storage, the extension bridge, file pickers, media URLs or the
 * backend: extension detection, download, capture, import and previews are
 * shown as honest「待接入」states. The only data source is the host-forwarded
 * `context.materials` reference list; explicit selections may be handed to the
 * official conversation through `handoffDraft` after a user gesture.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import type { StudioPageProps } from '../types.ts'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewSwitch,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import sharedCss from './shared/restored.css'
import extensionCss from './extension.css'
import { submitStudioAction } from '../studio-action.ts'
import { Glyph } from './extension/icons.tsx'
import { TutorialIllustration } from './extension/tutorial.tsx'
import {
  MIN_COMMENTS_OPTIONS,
  MIN_LIKES_OPTIONS,
  PLATFORMS,
  STRATEGY_OPTIONS,
  TAB_ORDER,
  TUTORIAL_STEPS,
  clampLimit,
  defaultSortFor,
  extensionSummaryOf,
  extensionTitleOf,
  labelOf,
  nextTabFor,
  normalizeExtensionDraft,
  platformFilterFieldsFor,
  sortOptionsFor,
  switchPlatformPatch,
  timeOptionsFor,
  tutorialStepAt,
  type CaptureMode,
  type ExtensionDraft,
  type ExtensionRunState,
  type ExtensionTab,
  type HandoffState,
  type MaterialViewMode,
  type PlatformFilterFieldId,
  type PlatformId,
  type SelectOption,
  type TutorialStepId,
} from './extension/options.ts'
import {
  filterMaterialEntries,
  materialTextOf,
  normalizeMaterials,
  pruneActiveKey,
  pruneSelectedKeys,
  selectedMaterialEntries,
  setMaterialSelected,
} from './extension/materials.ts'
import { buildMaterialHandoff, buildOrganizeRequest } from './extension/requests.ts'

const EXTENSION_CSS = `${sharedCss}\n${extensionCss}`

function gradientClass(index: number): string {
  const slot = ((index % 5) + 5) % 5
  return `rext-coverGrad rext-coverGrad--${slot}`
}

function initialOf(label: string): string {
  return label.trim().slice(0, 1) || '·'
}

interface SelectFieldProps {
  readonly label: string
  readonly value: string
  readonly options: readonly SelectOption[]
  readonly onChange: (value: string) => void
  readonly full?: boolean
}

function SelectField({ label, value, options, onChange, full = false }: SelectFieldProps) {
  return (
    <label
      className={`wb-capture-settings-field${full ? ' wb-capture-settings-field--limit' : ''}`}
    >
      <span className="wb-capture-settings-label">{label}</span>
      <RestoredSelect
        variant="field"
        ariaLabel={label}
        value={value}
        options={options}
        onChange={onChange}
      />
    </label>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function RestoredExtensionStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('extension', injectStyle ? EXTENSION_CSS : '')

  const uid = useId()
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('extension', () => setPageView('history'))
  const history = useStudioHistory<ExtensionDraft>(context, 'extension')
  const titleId = `${uid}-title`
  const settingsBodyId = `${uid}-settings`
  const captureDisabledId = `${uid}-capture-disabled`
  const materialsNoteId = `${uid}-materials-note`
  const stepPanelId = `${uid}-step-panel`

  /* ---------------- shared page state ---------------- */
  const [tab, setTab] = useState<ExtensionTab>('install')
  const projectLabel =
    context?.projectName?.trim() || (context?.projectId ? '已关联项目' : '未选择项目')

  /* ---------------- install tab: local tutorial state ---------------- */
  const [tutorialStep, setTutorialStep] = useState<TutorialStepId>('open')
  const tutorialIndex = TUTORIAL_STEPS.findIndex((step) => step.id === tutorialStep)
  const activeStep = TUTORIAL_STEPS[tutorialIndex >= 0 ? tutorialIndex : 0]

  /* ---------------- capture tab: local-only form state ---------------- */
  const [captureMode, setCaptureMode] = useState<CaptureMode>('keyword')
  const [keyword, setKeyword] = useState('')
  const [platform, setPlatform] = useState<PlatformId>('xiaohongshu')
  const [limitInput, setLimitInput] = useState('5')
  const [strategy, setStrategy] = useState('auto')
  const [sortType, setSortType] = useState(defaultSortFor('xiaohongshu'))
  const [publishTime, setPublishTime] = useState('all')
  const [minLikes, setMinLikes] = useState('any')
  const [minComments, setMinComments] = useState('any')
  const [xhsNoteType, setXhsNoteType] = useState('all')
  const [xhsSearchRange, setXhsSearchRange] = useState('all')
  const [douyinContentType, setDouyinContentType] = useState('all')
  const [douyinDuration, setDouyinDuration] = useState('all')
  const [bilibiliDuration, setBilibiliDuration] = useState('all')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [urlInput, setUrlInput] = useState('')

  const sortOptions = sortOptionsFor(platform)
  const timeOptions = timeOptionsFor(platform)
  const settingsSummary = `${clampLimit(limitInput)} 篇 · ${labelOf(STRATEGY_OPTIONS, strategy)} · ${labelOf(sortOptions, sortType)} · ${labelOf(timeOptions, publishTime)}`
  const linkCount = urlInput.split('\n').filter((line) => line.trim().length > 0).length

  const selectPlatform = (next: PlatformId): void => {
    const patch = switchPlatformPatch(next)
    setPlatform(patch.platform)
    setSortType(patch.sortType)
    setPublishTime(patch.publishTime)
  }

  /* ---------------- materials tab: host references only ---------------- */
  const materials = useMemo(() => normalizeMaterials(context?.materials), [context?.materials])
  const entries = materials.entries

  const [query, setQuery] = useState('')
  const [onlySelected, setOnlySelected] = useState(false)
  const [viewMode, setViewMode] = useState<MaterialViewMode>('grid')
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<string>>(() => new Set<string>())
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [organizedText, setOrganizedText] = useState('')
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const [handoffMessage, setHandoffMessage] = useState('')
  const [runState, setRunState] = useState<ExtensionRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [composing, setComposing] = useState(false)
  const handoffBusyRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: ExtensionDraft } | null>(null)
  historyRef.current = history

  // Host references can disappear between renders; prune stale local choices.
  useEffect(() => {
    const valid = new Set(entries.map((entry) => entry.key))
    setSelectedKeys((previous) => pruneSelectedKeys(previous, valid))
    setActiveKey((previous) => pruneActiveKey(previous, valid))
  }, [entries])

  const snapshot = useMemo<ExtensionDraft>(() => ({
    tab,
    tutorialStep,
    captureMode,
    keyword,
    platform,
    limitInput,
    strategy,
    sortType,
    publishTime,
    minLikes,
    minComments,
    xhsNoteType,
    xhsSearchRange,
    douyinContentType,
    douyinDuration,
    bilibiliDuration,
    urlInput,
    query,
    onlySelected,
    viewMode,
    selectedKeys: Array.from(selectedKeys).sort(),
    activeKey,
    organizedText,
  }), [
    tab,
    tutorialStep,
    captureMode,
    keyword,
    platform,
    limitInput,
    strategy,
    sortType,
    publishTime,
    minLikes,
    minComments,
    xhsNoteType,
    xhsSearchRange,
    douyinContentType,
    douyinDuration,
    bilibiliDuration,
    urlInput,
    query,
    onlySelected,
    viewMode,
    selectedKeys,
    activeKey,
    organizedText,
  ])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestDraft = useRef(snapshotJson)
  latestDraft.current = snapshotJson
  const initialSnapshotJsonRef = useRef(snapshotJson)

  const applyDraft = useCallback((raw: unknown): ExtensionDraft => {
    const valid = new Set(entries.map((entry) => entry.key))
    const next = normalizeExtensionDraft(raw, valid)
    setTab(next.tab)
    setTutorialStep(next.tutorialStep)
    setCaptureMode(next.captureMode)
    setKeyword(next.keyword)
    setPlatform(next.platform)
    setLimitInput(next.limitInput)
    setStrategy(next.strategy)
    setSortType(next.sortType)
    setPublishTime(next.publishTime)
    setMinLikes(next.minLikes)
    setMinComments(next.minComments)
    setXhsNoteType(next.xhsNoteType)
    setXhsSearchRange(next.xhsSearchRange)
    setDouyinContentType(next.douyinContentType)
    setDouyinDuration(next.douyinDuration)
    setBilibiliDuration(next.bilibiliDuration)
    setUrlInput(next.urlInput)
    setQuery(next.query)
    setOnlySelected(next.onlySelected)
    setViewMode(next.viewMode)
    setSelectedKeys(new Set(next.selectedKeys))
    setActiveKey(next.activeKey)
    setOrganizedText(next.organizedText)
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [entries])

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
    data: ExtensionDraft,
    source?: StudioHistoryEntry<ExtensionDraft>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          'extension:current',
          extensionTitleOf(currentData),
          currentData,
          extensionSummaryOf(currentData),
          source,
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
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

  const selectedEntries = useMemo(
    () => selectedMaterialEntries(entries, selectedKeys),
    [entries, selectedKeys],
  )
  const visibleEntries = useMemo(
    () => filterMaterialEntries(entries, query, onlySelected, selectedKeys),
    [entries, query, onlySelected, selectedKeys],
  )
  const activeEntry = activeKey
    ? entries.find((entry) => entry.key === activeKey) ?? null
    : null
  const activeEntryIndex = activeEntry ? entries.indexOf(activeEntry) : -1
  const activeSelected = activeEntry ? selectedKeys.has(activeEntry.key) : false

  const toggleSelected = (key: string, checked: boolean): void => {
    setSelectedKeys((previous) => setMaterialSelected(previous, key, checked))
    setHandoffState('idle')
    setHandoffMessage('')
  }

  const clearSelection = (): void => {
    setSelectedKeys((previous) => (previous.size === 0 ? previous : new Set<string>()))
    setHandoffState('idle')
    setHandoffMessage('')
  }

  const openDetail = (key: string): void => {
    setActiveKey(key)
  }

  const runHandoff = async (): Promise<void> => {
    if (handoffBusyRef.current) return
    const chosen = selectedMaterialEntries(entries, selectedKeys)
    if (chosen.length === 0) {
      setHandoffState('error')
      setHandoffMessage('请先勾选至少一条素材引用，再仅带到 AI 对话。')
      return
    }
    handoffBusyRef.current = true
    setHandoffState('sending')
    setHandoffMessage('正在把显式勾选的素材引用交给宿主…')
    const payload = buildMaterialHandoff(chosen)
    const ok = await handoffDraft(actions, {
      pageId: 'extension',
      methodId: 'extension',
      title: '采集与素材 · 素材引用',
      draftText: payload.draftText,
      context,
      items: payload.items,
      selectedItemIds: payload.selectedItemIds,
    })
    handoffBusyRef.current = false
    if (ok) {
      setHandoffState('done')
      setHandoffMessage(
        `仅已把 ${chosen.length} 条素材引用带到 AI 对话；不会自动发送，请在对话中确认后再提交。`,
      )
      notify(actions, `仅已把 ${chosen.length} 条素材引用带到 AI 对话。`, 'info')
    } else {
      setHandoffState('error')
      setHandoffMessage('宿主未提供或未接受对话交接入口；所选素材引用仍保留在本页，未发送任何内容。')
      notify(actions, '未能带到 AI 对话：宿主未提供交接入口。', 'error')
    }
  }

  /* ---------------- 草稿持久化与历史操作 ---------------- */

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(
      extensionTitleOf(snapshot),
      snapshot,
      extensionSummaryOf(snapshot),
      { kind: 'manual' },
    )
    if (saved) {
      const note = context?.studioStorage
        ? '已保存当前草稿到业务历史。'
        : '当前预览未连接业务存储，记录仅保留在本次会话内存中。'
      notify(actions, note, context?.studioStorage ? 'ok' : 'warning')
    } else {
      notify(actions, '保存失败，当前内容仍保留，请稍后重试。', 'error')
    }
  }, [actions, context?.studioStorage, snapshot])

  const restoreEntry = (entry: StudioHistoryEntry<ExtensionDraft>): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setPageView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<ExtensionDraft>): Promise<void> => {
    const valid = new Set(entries.map((item) => item.key))
    const adopted = normalizeExtensionDraft(entry.data, valid)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      extensionTitleOf(adopted),
      adopted,
      `${extensionSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setPageView('work')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<ExtensionDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '采集与素材 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<ExtensionDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const valid = new Set(entries.map((item) => item.key))
    const old = normalizeExtensionDraft(entry.data, valid)
    const oldEntries = entries.filter((item) => old.selectedKeys.includes(item.key))
    const text =
      old.organizedText.trim() ||
      (oldEntries.length > 0
        ? oldEntries.map((item) => `- ${materialTextOf(item)}`).join('\n')
        : old.keyword.trim() || old.urlInput.trim())
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文本内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选内容放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选内容，请在官方输入框粘贴后由你发送。'
          : '未能引用所选内容，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  /* ---------------- 官方 AI 直接执行（仅文本整理素材，不采集/不上传） ---------------- */

  const handleOrganize = async (): Promise<void> => {
    if (runState === 'running') return
    const chosen = selectedMaterialEntries(entries, selectedKeys)
    if (chosen.length === 0) {
      notify(actions, '请先勾选至少一条素材引用，再让 AI 整理文本。', 'warning')
      return
    }
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口，可先手选引用或仅带到对话。', 'warning')
      return
    }
    if (adapter.status().state !== 'ready') {
      notify(actions, adapter.status().reason || '当前空间尚未配置可用模型。', 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage('正在整理所选素材的文本说明…')
    const previousText = organizedText.trim()
    const { input } = buildOrganizeRequest({
      draft: snapshot,
      chosen,
      projectName: context?.projectName?.trim() ?? '',
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    })
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted || outcome.status === 'cancelled') {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有文本保留。')
        notify(actions, '已取消本次执行。', 'info')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        setRunState('pending')
        const pendingMessage = outcome.message || outcome.error || '官方执行尚未完成回填，请稍后查看。'
        setRunMessage(pendingMessage)
        notify(actions, pendingMessage, 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const failure = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${failure}。现有文本未改变。`)
        notify(actions, `执行失败：${failure}`, 'error')
        return
      }
      let resultText = typeof outcome.text === 'string' ? outcome.text.trim() : ''
      if (!resultText && Array.isArray(outcome.items)) {
        resultText = outcome.items
          .map((item) => (item && typeof item.text === 'string' ? item.text.trim() : ''))
          .filter(Boolean)
          .join('\n\n')
      }
      if (!resultText) {
        setRunState('error')
        setRunMessage('官方会话已完成，但没有可回填的有效文本；现有文本未改变。')
        notify(actions, '没有可回填的有效文本，现有文本未改变。', 'error')
        return
      }
      if (latestDraft.current!==snapshotJson || (previousText && !window.confirm(`采用新整理结果？\n${resultText}`))) {
        setRunState('cancelled')
        setRunMessage('保留当前素材说明，可在本次官方会话查看候选。')
        return
      }
      const bounded = resultText.slice(0, 20000)
      setOrganizedText(bounded)
      const nextSnapshot: ExtensionDraft = { ...snapshot, organizedText: bounded }
      const source: StudioHistoryEntry<ExtensionDraft>['source'] = {
        kind: 'ai',
        ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
        ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
        ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
        ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
      }
      const draftOk = await historyRef.current.saveDraft(
        'extension:current',
        extensionTitleOf(nextSnapshot),
        nextSnapshot,
        `${extensionSummaryOf(nextSnapshot)} · AI 文本整理`,
        source,
      )
      if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextSnapshot)
      const saved = await historyRef.current.save(
        extensionTitleOf(nextSnapshot),
        nextSnapshot,
        `${extensionSummaryOf(nextSnapshot)} · AI 文本整理`,
        source,
      )
      const truncated = resultText.length > 20000 ? '（超出 20000 字的部分已截断）' : ''
      const note = `已回填 AI 整理的文本${truncated}；未采集、未上传、未发布任何内容。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${note}${savedNote}`)
      notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有文本保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有文本未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  /* ---------------- keyboard plumbing ---------------- */
  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const next = nextTabFor(tab, event.key)
    if (!next) return
    event.preventDefault()
    setTab(next)
    const target = event.currentTarget.querySelector<HTMLButtonElement>(`[data-rext-tab="${next}"]`)
    target?.focus()
  }

  const handleShellKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || tab !== 'materials' || !activeEntry) return
    event.preventDefault()
    setActiveKey(null)
  }

  const goTutorialStep = (offset: number): void => {
    setTutorialStep(tutorialStepAt(tutorialStep, offset))
  }

  const platformFilterControls: Record<
    PlatformFilterFieldId,
    { readonly value: string; readonly onChange: (value: string) => void }
  > = {
    xhsNoteType: { value: xhsNoteType, onChange: setXhsNoteType },
    xhsSearchRange: { value: xhsSearchRange, onChange: setXhsSearchRange },
    douyinContentType: { value: douyinContentType, onChange: setDouyinContentType },
    douyinDuration: { value: douyinDuration, onChange: setDouyinDuration },
    bilibiliDuration: { value: bilibiliDuration, onChange: setBilibiliDuration },
  }

  const studioReady = context?.execution?.status().state === 'ready'
  const runStatusNote = () => {
    if (runState === 'idle' || !runMessage) return null
    const toneClass = runState === 'error' ? 'error' : runState === 'done' ? 'done' : 'sending'
    return (
      <p
        className={`rext-handoffNote is-${toneClass}`}
        role={runState === 'error' ? 'alert' : 'status'}
        aria-live="polite"
        data-rext-run-state={runState}
      >
        {runMessage}
      </p>
    )
  }

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  const tabs: readonly { readonly id: ExtensionTab; readonly label: string; readonly badge?: string; readonly pendingDot?: boolean }[] = [
    { id: 'install', label: '安装与状态', pendingDot: true },
    { id: 'capture', label: '爆款采集' },
    { id: 'materials', label: '素材库', badge: String(entries.length) },
  ]

  return (
    <RestoredRoot
      pageId="extension"
      className="no996-restored--extension"
      labelledBy={titleId}
    >
      <RestoredHeader
        titleId={titleId}
        title="采集与素材"
        onBack={actions?.onBack}
        leading={
          <div
            className="rext-tabs no996-topbarSeg"
            role="tablist"
            aria-label="采集与素材视图"
            onKeyDown={handleTabKeyDown}
          >
            {tabs.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                id={`${uid}-tab-${entry.id}`}
                data-rext-tab={entry.id}
                aria-selected={tab === entry.id}
                aria-controls={`${uid}-panel-${entry.id}`}
                tabIndex={tab === entry.id ? 0 : -1}
                className="rext-tab"
                onClick={() => setTab(entry.id)}
              >
                {entry.pendingDot ? (
                  <span className="rext-tabDot" aria-hidden="true" title="扩展连接待接入" />
                ) : null}
                {entry.label}
                {entry.badge ? <span className="rext-tabCount">{entry.badge}</span> : null}
              </button>
            ))}
          </div>
        }
        compact={
          <RestoredSelect
            variant="topbar"
            ariaLabel="采集与素材视图"
            value={tab}
            options={tabs.map((entry) => ({ value: entry.id, label: entry.label }))}
            onChange={(value) => setTab(value as ExtensionTab)}
          />
        }
        actions={
          <>
            <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="采集与素材历史视图" />
            <RestoredTopbarStatus className="rext-chip">
              <Glyph name="folder" size={12} /> {projectLabel}
            </RestoredTopbarStatus>
            {tab === 'install' ? (
              <RestoredTopbarStatus className="rext-toolbarStatus">
                <span className="rext-statusDot" aria-hidden="true" />
                扩展连接：待接入
              </RestoredTopbarStatus>
            ) : null}
            {tab === 'capture' ? (
              <div className="rext-segment no996-topbarSeg" role="group" aria-label="采集方式">
                <button
                  type="button"
                  className={captureMode === 'keyword' ? 'is-active' : ''}
                  aria-pressed={captureMode === 'keyword'}
                  onClick={() => setCaptureMode('keyword')}
                >
                  <Glyph name="search" size={12} /> 关键词抓取
                </button>
                <button
                  type="button"
                  className={captureMode === 'links' ? 'is-active' : ''}
                  aria-pressed={captureMode === 'links'}
                  onClick={() => setCaptureMode('links')}
                >
                  <Glyph name="link" size={12} /> 链接采集
                </button>
              </div>
            ) : null}
            {tab === 'materials' ? (
              <RestoredTopbarButton
                className="rext-btn rext-btn--outline rext-btn--sm"
                disabled
                title="插件素材导入将在第二阶段接入"
              >
                <Glyph name="download" size={13} /> 从插件导入（待接入）
              </RestoredTopbarButton>
            ) : null}
          </>
        }
      />

      <RestoredBody defaultWidth={1120} minWidth={720}>
        {pageView === 'history' ? (
          <StudioHistoryView
            pageLabel="采集与素材"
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
        ) : (
        <>
      <div
        className="rext-shell"
        onKeyDown={handleShellKeyDown}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
      >
        {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
          <p role="alert" className="rext-inlineNote" data-rext-persist-error="">
            草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
          </p>
        ) : null}

        {/* ================= Tab 1: 安装与状态 ================= */}
        {tab === 'install' ? (
          <div
            className="rext-panel rext-install"
            role="tabpanel"
            id={`${uid}-panel-install`}
            aria-labelledby={`${uid}-tab-install`}
            data-rext-panel="install"
          >
            {/* Connection / account / material summary cards */}
            <div className="rext-summaryGrid">
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="plug" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">扩展连接</span>
                  <strong className="rext-summaryValue">待接入</strong>
                  <span className="rext-summaryDesc">未检测插件状态；浏览器扩展通信与版本校验将在第二阶段接入。</span>
                </div>
              </article>
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="user" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">平台账号</span>
                  <strong className="rext-summaryValue">未检测</strong>
                  <span className="rext-summaryDesc">小红书、抖音、B站登录态均未接入检测，不会显示伪造的已登录状态。</span>
                </div>
              </article>
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="layers" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">素材引用</span>
                  <strong className="rext-summaryValue">{entries.length} 条</strong>
                  <span className="rext-summaryDesc">仅来自当前空间宿主上下文；没有本地采集或导入的素材。</span>
                  <button
                    type="button"
                    className="rext-btn rext-btn--outline rext-btn--sm rext-summaryAction"
                    onClick={() => setTab('materials')}
                  >
                    查看素材库 <Glyph name="arrowRight" size={12} />
                  </button>
                </div>
              </article>
            </div>

            <div className="rext-installLayout">
              {/* Left: extension profile + connection status */}
              <div className="rext-heroCol">
                <div className="rext-heroCard">
                  <h2 className="rext-heroTitle">安装插件，开始找爆款</h2>
                  <p className="rext-heroSub">
                    跟着右侧教程完成安装，接入后抓取抖音、小红书、B站热门笔记；当前阶段仅展示安装指引。
                  </p>
                  <div className="rext-heroIcon" aria-hidden="true">
                    <Glyph name="puzzle" size={40} />
                  </div>
                  <h3 className="rext-heroName">知源</h3>
                  <p className="rext-heroVersion">工作台版 · 版本待接入</p>
                  <span className="rext-heroPill">支持 Chrome、Edge、Firefox 和 QQ 浏览器</span>

                  <div className="rext-statusBox">
                    <div className="rext-statusBoxTitle">插件通信检测</div>
                    <div className="rext-statusBadge is-pending">
                      <Glyph name="alert" size={16} /> 未检测到扩展连接 · 待接入
                    </div>
                    <p className="rext-statusHint">
                      当前不会探测浏览器扩展；安装包下载、版本校验与连接检测将在第二阶段接入，本页不会伪造已安装状态。
                    </p>
                    <button
                      type="button"
                      className="rext-btn rext-btn--outline rext-btn--full"
                      disabled
                      aria-describedby={`${uid}-install-note`}
                    >
                      <Glyph name="refresh" size={13} /> 检测安装状态（待接入）
                    </button>
                    <button
                      type="button"
                      className="rext-btn rext-btn--primary rext-btn--full"
                      disabled
                      aria-describedby={`${uid}-install-note`}
                    >
                      <Glyph name="download" size={15} /> 下载安装包（待接入）
                    </button>
                    <p id={`${uid}-install-note`} className="rext-statusHint">
                      未接入下载地址与扩展文件：本页不提供任何下载链接或安装包。
                    </p>
                  </div>

                  <p className="rext-sandboxNote">
                    <Glyph name="shield" size={14} />
                    <span>设计目标：原生浏览器沙箱运行，Cookie 严守本机；扩展尚未接入本页。</span>
                  </p>
                </div>
              </div>

              {/* Right: browser tutorial with side navigation */}
              <div className="rext-tutorialCol">
                <section className="rext-tutorialCard" aria-labelledby={`${uid}-tutorial-title`}>
                  <div className="rext-sectionHead">
                    <div>
                      <h2 className="rext-sectionTitle" id={`${uid}-tutorial-title`}>
                        浏览器安装教程
                      </h2>
                      <p className="rext-sectionSub">
                        按照以下步骤在浏览器中安装知源扩展；本页仅作步骤参考，下载与连接检测待接入。
                      </p>
                    </div>
                    <span className="rext-pill">
                      <Glyph name="book" size={12} /> 安装指引
                    </span>
                  </div>

                  <div className="rext-tutorialBody">
                    <nav className="rext-tutorialNav" aria-label="安装教程步骤">
                      {TUTORIAL_STEPS.map((step) => {
                        const active = step.id === tutorialStep
                        return (
                          <button
                            key={step.id}
                            type="button"
                            className="rext-tutorialNavBtn"
                            aria-current={active ? 'step' : undefined}
                            data-rext-tutorial-step={step.id}
                            onClick={() => setTutorialStep(step.id)}
                          >
                            <span className="rext-stepNumBadge">{step.num}</span>
                            <span className="rext-tutorialNavCopy">
                              <span className="rext-tutorialNavTitle">{step.navTitle}</span>
                              <span className="rext-tutorialNavHint">{step.hint}</span>
                            </span>
                          </button>
                        )
                      })}
                    </nav>

                    <div
                      className="rext-tutorialPanel"
                      id={stepPanelId}
                      role="tabpanel"
                      aria-label={`步骤 ${activeStep.num}：${activeStep.title}`}
                    >
                      <div className="rext-stepHead">
                        <div className="rext-stepHeadMain">
                          <span className="rext-stepBig" aria-hidden="true">
                            {activeStep.num}
                          </span>
                          <h3 className="rext-stepTitle">{activeStep.title}</h3>
                        </div>
                        {activeStep.badge ? (
                          <span className={`rext-stepBadge rext-stepBadge--${activeStep.badgeTone}`}>
                            {activeStep.badge}
                          </span>
                        ) : null}
                      </div>

                      <p className="rext-stepBody">
                        {activeStep.id === 'open' ? (
                          <>
                            点击浏览器右上角扩展拼图图标，找到【管理扩展】；或在浏览器地址栏输入{' '}
                            <code className="rext-code">chrome://extensions/</code> 直接进入。
                          </>
                        ) : activeStep.id === 'drag' ? (
                          <>
                            将下载好的 <code className="rext-code">zhiyuan-extension.zip</code>{' '}
                            压缩包直接拖拽至扩展程序页面中央区域，松开鼠标即可自动完成安装。
                          </>
                        ) : (
                          activeStep.body
                        )}
                      </p>

                      <TutorialIllustration step={activeStep.id} />

                      {activeStep.id === 'drag' ? (
                        <div className="rext-notice" role="note">
                          <span className="rext-noticeIcon" aria-hidden="true">
                            <Glyph name="alert" size={17} />
                          </span>
                          <div className="rext-noticeCopy">
                            <strong>若浏览器提示【无法直接加载压缩文件】或未响应：</strong>
                            <p>1. 先将下载的 ZIP 压缩包解压为一个文件夹；</p>
                            <p>2. 在扩展程序页面左上角点击【加载已解压的扩展程序】；</p>
                            <p>3. 选择刚才解压出的文件夹，点击确定即可完成安装！</p>
                          </div>
                        </div>
                      ) : null}

                      {activeStep.id === 'sync' ? (
                        <div className="rext-notice rext-notice--info" role="note">
                          <span className="rext-noticeIcon" aria-hidden="true">
                            <Glyph name="alert" size={17} />
                          </span>
                          <div className="rext-noticeCopy">
                            <strong>当前阶段说明</strong>
                            <p>
                              浏览器扩展检测、版本校验与平台账号同步尚未接入，不会发起任何通信，也不会显示已连接或已登录状态。
                            </p>
                          </div>
                        </div>
                      ) : null}

                      <div className="rext-stepPager">
                        <button
                          type="button"
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          disabled={tutorialIndex <= 0}
                          onClick={() => goTutorialStep(-1)}
                        >
                          <Glyph name="arrowLeft" size={13} /> 上一步
                        </button>
                        <span className="rext-stepCounter" aria-live="polite">
                          第 {tutorialIndex + 1} / {TUTORIAL_STEPS.length} 步
                        </span>
                        <button
                          type="button"
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          disabled={tutorialIndex >= TUTORIAL_STEPS.length - 1}
                          onClick={() => goTutorialStep(1)}
                        >
                          下一步 <Glyph name="arrowRight" size={13} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="rext-ctaCard">
                    <div>
                      <h4 className="rext-ctaTitle">安装完成后，立即同步账号</h4>
                      <p className="rext-ctaDesc">
                        返回工作台刷新页面，接入后即可复用浏览器登录态直接采集作品；当前阶段仅展示安装指引，检测与同步待接入。
                      </p>
                    </div>
                    <button type="button" className="rext-btn rext-btn--primary" disabled>
                      <Glyph name="refresh" size={14} /> 检测连接状态（待接入）
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </div>
        ) : null}

        {/* ================= Tab 2: 爆款采集 ================= */}
        {tab === 'capture' ? (
          <div
            className="rext-panel rext-capture"
            role="tabpanel"
            id={`${uid}-panel-capture`}
            aria-labelledby={`${uid}-tab-capture`}
            data-rext-panel="capture"
          >
            {captureMode === 'keyword' ? (
              <div className="rext-captureCard">
                {/* Core keyword input + disabled primary action */}
                <div className="rext-searchRow">
                  <div className="rext-inputWrap">
                    <span className="rext-inputIcon" aria-hidden="true">
                      <Glyph name="search" size={17} />
                    </span>
                    <input
                      className="rext-input rext-input--lg"
                      type="search"
                      value={keyword}
                      maxLength={80}
                      placeholder="输入要抓取的关键词，如：AI副业 / 减脂食谱 / 穿搭公式 / 水煮肉片"
                      aria-label="采集关键词"
                      onChange={(event) => setKeyword(event.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="rext-btn rext-btn--primary rext-btn--lg"
                    disabled
                    aria-describedby={captureDisabledId}
                  >
                    <Glyph name="sparkles" size={14} /> 开始抓取（待接入）
                  </button>
                </div>
                <p id={captureDisabledId} className="rext-inlineNote">
                  未连接浏览器扩展与采集服务：关键词只保留在本页输入框，不会发起搜索、抓取或生成示例结果。
                </p>

                {/* Target platform cards */}
                <div className="rext-platformBlock">
                  <div className="rext-fieldLabel">选择采集目标平台（仅本地预览）</div>
                  <div className="rext-platformGrid" role="group" aria-label="采集目标平台">
                    {PLATFORMS.map((item) => {
                      const selected = platform === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`rext-platformCard${selected ? ' is-selected' : ''}`}
                          style={{ '--rext-platform-color': item.accent } as CSSProperties}
                          aria-pressed={selected}
                          data-rext-platform={item.id}
                          onClick={() => selectPlatform(item.id)}
                        >
                          <span
                            className="rext-platformMark"
                            data-platform={item.id}
                            aria-hidden="true"
                          >
                            {item.mark}
                          </span>
                          <span className="rext-platformCopy">
                            <span className="rext-platformName">
                              {item.name}
                              <span className="rext-platformLogin">登录态待接入</span>
                            </span>
                            <span className="rext-platformTag">{item.tag}</span>
                          </span>
                          <span className="rext-platformCheck" aria-hidden="true">
                            {selected ? <Glyph name="checkCircle" size={16} /> : null}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Collapsible capture settings (main branch wb-capture-settings) */}
                <section
                  className="wb-capture-settings"
                  aria-label="采集条件"
                >
                  <button
                    type="button"
                    className="wb-capture-settings__head"
                    aria-expanded={settingsOpen}
                    aria-controls={settingsBodyId}
                    onClick={() => setSettingsOpen((open) => !open)}
                  >
                    <span className="wb-capture-settings__head-main">
                      <span className="wb-capture-settings__title">采集条件</span>
                      {!settingsOpen ? (
                        <span className="wb-capture-settings__summary">{settingsSummary}</span>
                      ) : null}
                    </span>
                    <span className="wb-capture-settings__chevron" aria-hidden="true">
                      <Glyph name="chevronDown" size={16} />
                    </span>
                  </button>

                  {settingsOpen ? (
                    <div className="wb-capture-settings__body" id={settingsBodyId}>
                      <div className="wb-capture-settings__grid">
                        <label className="wb-capture-settings-field wb-capture-settings-field--limit">
                          <span className="wb-capture-settings-label">条数</span>
                          <input
                            className="rext-input rext-input--sm"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={50}
                            value={limitInput}
                            aria-label="采集条数（最多 50）"
                            onChange={(event) =>
                              setLimitInput(event.target.value.replace(/[^\d]/g, '').slice(0, 2))
                            }
                            onBlur={() => setLimitInput(String(clampLimit(limitInput)))}
                          />
                        </label>
                        <SelectField
                          label="策略"
                          value={strategy}
                          options={STRATEGY_OPTIONS}
                          onChange={setStrategy}
                        />
                        <SelectField
                          label="排序"
                          value={sortType}
                          options={sortOptions}
                          onChange={setSortType}
                        />
                        <SelectField
                          label="时间"
                          value={publishTime}
                          options={timeOptions}
                          onChange={setPublishTime}
                        />
                        <SelectField
                          label="点赞"
                          value={minLikes}
                          options={MIN_LIKES_OPTIONS}
                          onChange={setMinLikes}
                        />
                        <SelectField
                          label="评论"
                          value={minComments}
                          options={MIN_COMMENTS_OPTIONS}
                          onChange={setMinComments}
                        />
                        {platformFilterFieldsFor(platform).map((field) => {
                          const control = platformFilterControls[field.id]
                          return (
                            <SelectField
                              key={field.id}
                              label={field.label}
                              value={control.value}
                              options={field.options}
                              onChange={control.onChange}
                            />
                          )
                        })}
                      </div>
                      <p className="rext-settingsNote">
                        调整条件不会触发采集。
                      </p>
                    </div>
                  ) : null}
                </section>

                <div className="rext-tipRow">
                  <span>提示：抓取前需先在浏览器登录对应平台；当前阶段尚未接入登录态、采集策略与抓取能力。</span>
                </div>
              </div>
            ) : (
              <div className="rext-captureCard">
                <div className="rext-cardHeadRow">
                  <div>
                    <h3 className="rext-cardTitle">作品链接直接采集（单条 / 多行批量）</h3>
                    <p className="rext-cardSub">
                      支持粘贴抖音、小红书、B站作品链接，每行一条；当前阶段仅本地输入，不会解析或访问链接。
                    </p>
                  </div>
                  <span className="rext-pill">支持多行批量</span>
                </div>
                <textarea
                  className="rext-textarea"
                  rows={4}
                  value={urlInput}
                  maxLength={20000}
                  spellCheck={false}
                  placeholder={'请粘贴作品链接，支持多行批量输入，例如：\nv.douyin.com/…\nxiaohongshu.com/explore/…\nbilibili.com/video/BV…'}
                  aria-label="作品链接"
                  onChange={(event) => setUrlInput(event.target.value)}
                />
                <div className="rext-linksMeta">
                  <span>已输入 {linkCount} 条链接</span>
                  <span>链接只保留在本页输入框，不会发送到网络</span>
                </div>
                <div className="rext-formActions">
                  <button
                    type="button"
                    className="rext-btn rext-btn--outline rext-btn--sm"
                    disabled={!urlInput}
                    onClick={() => setUrlInput('')}
                  >
                    清空输入
                  </button>
                  <button
                    type="button"
                    className="rext-btn rext-btn--primary"
                    disabled
                    aria-describedby={`${uid}-links-note`}
                  >
                    <Glyph name="sparkles" size={14} /> 开始采集（待接入）
                  </button>
                </div>
                <p id={`${uid}-links-note`} className="rext-inlineNote">
                  未连接浏览器扩展与采集服务：不会读取链接、不会产生采集任务、进度或素材回执。
                </p>
              </div>
            )}

            {/* Honest results placeholder (no fabricated captured items) */}
            <div className="rext-resultEmpty" data-rext-capture-result="empty">
              <span className="rext-emptyIcon" aria-hidden="true">
                <Glyph name="folder" size={26} />
              </span>
              <div>
                <strong>尚无采集结果</strong>
                <p>
                  当前阶段未连接扩展与采集服务，本页不会生成示例作品、下载链接或采集回执。已有素材引用来自宿主上下文，可在素材库查看。
                </p>
              </div>
              <button
                type="button"
                className="rext-btn rext-btn--outline rext-btn--sm"
                onClick={() => setTab('materials')}
              >
                查看素材库{entries.length ? `（${entries.length}）` : ''}
              </button>
            </div>

            <section className="rext-accountsCard" aria-labelledby={`${uid}-accounts-title`}>
              <div className="rext-cardHeadRow">
                <h3 className="rext-cardTitle" id={`${uid}-accounts-title`}>
                  平台账号登录态
                </h3>
                <span className="rext-pill">仅展示 · 待接入</span>
              </div>
              <ul className="rext-accountList">
                {PLATFORMS.map((item) => (
                  <li key={item.id} className="rext-accountRow">
                    <span
                      className="rext-platformMark rext-platformMark--sm"
                      data-platform={item.id}
                      aria-hidden="true"
                    >
                      {item.mark}
                    </span>
                    <span className="rext-accountName">{item.name}</span>
                    <span className="rext-accountState">未接入登录态检测</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}

        {/* ================= Tab 3: 素材库 ================= */}
        {tab === 'materials' ? (
          <div
            className="rext-panel rext-materials"
            role="tabpanel"
            id={`${uid}-panel-materials`}
            aria-labelledby={`${uid}-tab-materials`}
            data-rext-panel="materials"
          >
            <section className="rext-captureCard" aria-labelledby={`${uid}-organize-title`}>
              <div className="rext-cardHeadRow">
                <div>
                  <h3 className="rext-cardTitle" id={`${uid}-organize-title`}>
                    AI 素材整理（仅文本）
                  </h3>
                  <p className="rext-cardSub">
                    仅把显式勾选的素材引用整理成可编辑文字；不采集平台内容、不上传素材、不发布任何作品。
                  </p>
                </div>
                <span className="rext-pill">仅文本 · 可手动编辑</span>
              </div>
              <textarea
                className="rext-textarea"
                rows={4}
                value={organizedText}
                maxLength={20000}
                placeholder="勾选素材后点击「AI 整理素材（仅文本）」，AI 只返回文字整理结果；也可以在这里手写整理笔记。"
                aria-label="AI 素材整理文本"
                data-rext-organized-text=""
                onChange={(event) => setOrganizedText(event.target.value)}
              />
              <p className="rext-inlineNote">
                这里的文字只保存在当前空间的草稿与历史版本中，不会触发抓取、上传或发布。
              </p>
            </section>
            {activeEntry ? (
              /* Main-branch detail stage: rail + preview stage */
              <div className="wb-material-detail-wrap" data-rext-material-detail={activeEntry.key}>
                <div className="wb-material-detail-toolbar">
                  <button
                    type="button"
                    className="rext-btn rext-btn--ghost rext-btn--sm"
                    onClick={() => setActiveKey(null)}
                  >
                    <Glyph name="arrowLeft" size={16} /> 返回素材库
                  </button>
                  <div className="wb-material-detail-toolbar-actions">
                    <button
                      type="button"
                      className="rext-btn rext-btn--outline rext-btn--sm"
                      disabled
                      title="宿主未提供原文地址，原帖读取待接入"
                    >
                      <Glyph name="external" size={14} /> 打开原文（待接入）
                    </button>
                    <button
                      type="button"
                      className={`rext-btn rext-btn--sm ${activeSelected ? 'rext-btn--outline' : 'rext-btn--soft'}`}
                      aria-pressed={activeSelected}
                      onClick={() => toggleSelected(activeEntry.key, !activeSelected)}
                    >
                      {activeSelected ? (
                        <>
                          <Glyph name="check" size={13} /> 取消选择
                        </>
                      ) : (
                        '选择此素材'
                      )}
                    </button>
                    <button
                      type="button"
                      className="rext-btn rext-btn--ghost rext-btn--sm rext-btn--danger"
                      disabled
                      title="删除与素材写入待接入"
                    >
                      <Glyph name="trash" size={14} /> 删除（待接入）
                    </button>
                  </div>
                </div>

                <div className="wb-material-detail-layout">
                  <aside className="wb-material-rail" aria-label="素材引用列表">
                    <div className="wb-material-rail-head">
                      <span>素材列表</span>
                      <strong>{entries.length}</strong>
                    </div>
                    <ul className="wb-material-rail-list">
                      {entries.map((entry, index) => {
                        const isActive = entry.key === activeEntry.key
                        return (
                          <li key={entry.key}>
                            <button
                              type="button"
                              className={`wb-material-rail-item${isActive ? ' is-active' : ''}`}
                              aria-current={isActive ? 'true' : undefined}
                              onClick={() => setActiveKey(entry.key)}
                            >
                              <span
                                className={`wb-material-rail-thumb ${gradientClass(index)}`}
                                aria-hidden="true"
                              >
                                {initialOf(entry.label)}
                              </span>
                              <span className="wb-material-rail-copy">
                                <strong>{entry.label}</strong>
                                <p>{entry.version ? `版本 ${entry.version}` : '版本未标注'}</p>
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </aside>

                  <div className="wb-material-stage">
                    <header className="wb-material-stage-head">
                      <h2 className="wb-material-stage-title">{activeEntry.label}</h2>
                      <p className="wb-material-stage-meta">
                        素材引用 · ID：{activeEntry.id}
                        {activeEntry.version ? ` · 版本：${activeEntry.version}` : ' · 版本未标注'}
                      </p>
                      <div className="wb-material-stage-chips">
                        <span className="wb-material-chip">来源：当前空间宿主上下文</span>
                        <span className="wb-material-chip">仅引用元数据</span>
                        {activeSelected ? (
                          <span className="wb-material-chip rext-chip--accent">已勾选</span>
                        ) : null}
                      </div>
                    </header>

                    <div
                      className={`rext-previewFrame ${gradientClass(activeEntryIndex)}`}
                      role="img"
                      aria-label={`素材引用预览占位：${activeEntry.label}`}
                    >
                      <span className="rext-previewTag">素材预览 · 占位</span>
                      <strong className="rext-previewTitle">{activeEntry.label}</strong>
                      <span className="rext-previewMeta">
                        ID：{activeEntry.id}
                        {activeEntry.version ? ` · v${activeEntry.version}` : ''}
                      </span>
                    </div>
                    <p className="rext-inlineNote">
                      宿主仅提供素材引用（ID、版本、说明），未提供媒体文件；本页不读取本地文件，也不访问原帖或生成缩略图。
                    </p>

                    <div className="wb-material-attach-block">
                      <span className="wb-material-attach-label">附件</span>
                      <div className="wb-material-attach-strip">
                        <span className="wb-material-attach-empty">
                          未提供媒体附件（图片 / 视频预览待接入）
                        </span>
                      </div>
                    </div>

                    <div className="wb-material-stage-body">
                      <h3 className="rext-stageSubTitle">说明</h3>
                      <p className="wb-material-stage-content">
                        {activeEntry.hint || '该素材引用未附带说明。'}
                      </p>
                    </div>

                    <div className="rext-detailActions">
                      <button
                        type="button"
                        className="rext-btn rext-btn--primary rext-btn--sm"
                        data-rext-primary=""
                        data-rext-run-state={runState}
                        disabled={!studioReady || runState === 'running' || selectedEntries.length === 0}
                        onClick={() => void handleOrganize()}
                        title={
                          !studioReady
                            ? context?.execution?.status().reason || '当前宿主未提供 AI 执行入口'
                            : selectedEntries.length === 0
                              ? '请先勾选至少一条素材引用'
                              : '直接执行官方 AI 文本整理；不采集、不上传、不发布'
                        }
                      >
                        {runState === 'running' ? '正在整理文本…' : 'AI 整理素材（仅文本）'}
                      </button>
                      {runState === 'running' ? (
                        <button
                          type="button"
                          className="rext-btn rext-btn--ghost rext-btn--sm"
                          onClick={() => abortRef.current?.abort()}
                        >
                          取消执行
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="rext-btn rext-btn--outline rext-btn--sm"
                        data-rext-handoff=""
                        disabled={selectedEntries.length === 0 || handoffState === 'sending' || runState === 'running'}
                        onClick={() => void runHandoff()}
                        title="仅把显式勾选的素材引用带到官方 AI 对话，不自动发送"
                      >
                        {handoffState === 'sending'
                          ? '正在交接…'
                          : `仅带到 AI 对话${selectedEntries.length ? `（${selectedEntries.length}）` : ''}`}
                      </button>
                    </div>
                    {runStatusNote()}
                    {handoffMessage ? (
                      <p
                        className={`rext-handoffNote is-${handoffState}`}
                        role="status"
                        aria-live="polite"
                      >
                        {handoffMessage}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <p className="rext-memoryNote" id={materialsNoteId}>
                  <Glyph name="alert" size={13} />
                  <span>
                    选择素材不会自动上传或发送。
                  </span>
                </p>

                {/* Single-line main style library toolbar */}
                <div className="rext-libraryToolbar">
                  <div className="rext-toolbarLeft">
                    <div className="rext-segment no996-seg" role="group" aria-label="素材库视图">
                      <button
                        type="button"
                        className={viewMode === 'grid' ? 'is-active' : ''}
                        aria-pressed={viewMode === 'grid'}
                        onClick={() => setViewMode('grid')}
                      >
                        <Glyph name="grid" size={12} /> 网格
                      </button>
                      <button
                        type="button"
                        className={viewMode === 'list' ? 'is-active' : ''}
                        aria-pressed={viewMode === 'list'}
                        onClick={() => setViewMode('list')}
                      >
                        <Glyph name="list" size={12} /> 列表
                      </button>
                    </div>
                    <button
                      type="button"
                      className={`rext-filterToggle${onlySelected ? ' is-active' : ''}`}
                      aria-pressed={onlySelected}
                      onClick={() => setOnlySelected((value) => !value)}
                    >
                      <Glyph name="checkCircle" size={13} /> 仅看已选
                      {selectedEntries.length ? `（${selectedEntries.length}）` : ''}
                    </button>
                  </div>
                  <div className="rext-toolbarRight">
                    <div className="rext-searchWrap">
                      <span className="rext-searchIcon" aria-hidden="true">
                        <Glyph name="search" size={13} />
                      </span>
                      <input
                        className="rext-input rext-input--sm rext-searchInput"
                        type="search"
                        value={query}
                        maxLength={100}
                        placeholder="搜索素材名称、ID、版本或说明…"
                        aria-label="搜索素材引用"
                        data-rext-material-search=""
                        onChange={(event) => setQuery(event.target.value)}
                      />
                      {query ? (
                        <button
                          type="button"
                          className="rext-searchClear"
                          aria-label="清空搜索"
                          onClick={() => setQuery('')}
                        >
                          ×
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="rext-libraryMetaRow">
                  <span data-rext-materials-count="">
                    显示 {visibleEntries.length} / {entries.length} 条 · 已选 {selectedEntries.length} 条
                  </span>
                  <div className="rext-libraryMetaActions">
                    {selectedEntries.length > 0 ? (
                      <button type="button" className="rext-linkBtn" onClick={clearSelection}>
                        清空已选
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="rext-btn rext-btn--primary rext-btn--sm"
                      data-rext-primary=""
                      data-rext-run-state={runState}
                      disabled={!studioReady || runState === 'running' || selectedEntries.length === 0}
                      onClick={() => void handleOrganize()}
                      title={
                        !studioReady
                          ? context?.execution?.status().reason || '当前宿主未提供 AI 执行入口'
                          : selectedEntries.length === 0
                            ? '请先勾选至少一条素材引用'
                            : '直接执行官方 AI 文本整理；不采集、不上传、不发布'
                      }
                    >
                      {runState === 'running' ? '正在整理文本…' : 'AI 整理素材（仅文本）'}
                    </button>
                    {runState === 'running' ? (
                      <button
                        type="button"
                        className="rext-btn rext-btn--ghost rext-btn--sm"
                        onClick={() => abortRef.current?.abort()}
                      >
                        取消执行
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="rext-btn rext-btn--outline rext-btn--sm"
                      data-rext-handoff=""
                      disabled={selectedEntries.length === 0 || handoffState === 'sending' || runState === 'running'}
                      onClick={() => void runHandoff()}
                      title="仅把显式勾选的素材引用带到官方 AI 对话，不自动发送"
                    >
                      {handoffState === 'sending'
                        ? '正在交接…'
                        : `仅带到 AI 对话${selectedEntries.length ? `（${selectedEntries.length}）` : ''}`}
                    </button>
                  </div>
                </div>

                {runStatusNote()}
                {handoffMessage ? (
                  <p
                    className={`rext-handoffNote is-${handoffState}`}
                    role="status"
                    aria-live="polite"
                  >
                    {handoffMessage}
                  </p>
                ) : null}

                {materials.invalidCount > 0 || materials.duplicateCount > 0 ? (
                  <p className="rext-inlineNote" data-rext-materials-sanitized="">
                    已忽略 {materials.invalidCount} 条无效引用、合并 {materials.duplicateCount}{' '}
                    条重复引用（同一 ID 与版本只显示一次）；未伪造缺失素材。
                  </p>
                ) : null}

                {entries.length === 0 ? (
                  <div className="rext-emptyCard" data-rext-materials-empty="no-materials">
                    <span className="rext-emptyIcon" aria-hidden="true">
                      <Glyph name="folder" size={32} />
                    </span>
                    <strong>暂无可用素材引用</strong>
                    <p>
                      {materials.invalidCount > 0
                        ? `宿主提供的素材引用中未解析出有效条目（已忽略 ${materials.invalidCount} 条无效引用）。`
                        : '当前空间未向本页提供素材引用。采集、导入与素材预览将在第二阶段接入，本页不会伪造素材库或示例素材。'}
                    </p>
                    <button
                      type="button"
                      className="rext-btn rext-btn--outline rext-btn--sm"
                      onClick={() => setTab('capture')}
                    >
                      查看爆款采集（待接入）
                    </button>
                  </div>
                ) : visibleEntries.length === 0 ? (
                  <div className="rext-emptyCard" data-rext-materials-empty="no-match">
                    <strong>
                      {onlySelected ? '没有可显示的已选素材' : '暂无匹配的素材引用'}
                    </strong>
                    <p>
                      {onlySelected && selectedEntries.length === 0
                        ? `还没有勾选任何素材；关闭「仅看已选」或清空搜索即可查看全部 ${entries.length} 条引用。已选素材不会因此改变。`
                        : `当前筛选没有匹配项${query.trim() ? `（搜索词「${query.trim()}」）` : ''}；已选素材与搜索词不会被自动修改。`}
                    </p>
                    <div className="rext-emptyActions">
                      {onlySelected ? (
                        <button
                          type="button"
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          onClick={() => setOnlySelected(false)}
                        >
                          显示全部素材
                        </button>
                      ) : null}
                      {query.trim() ? (
                        <button
                          type="button"
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          onClick={() => setQuery('')}
                        >
                          清空搜索
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : viewMode === 'grid' ? (
                  <ul
                    className="rext-materialGrid"
                    data-rext-materials-list="grid"
                    aria-label="素材引用网格"
                  >
                    {visibleEntries.map((entry) => {
                      const originalIndex = entries.indexOf(entry)
                      const checked = selectedKeys.has(entry.key)
                      return (
                        <li
                          key={entry.key}
                          className="rext-materialItem"
                          data-rext-material-key={entry.key}
                        >
                          <div className="rext-materialCard">
                            <div
                              className={`rext-materialCover ${gradientClass(originalIndex)}${checked ? ' is-selected' : ''}`}
                            >
                              <label className="rext-cardCheck" title={checked ? '取消选择' : '选择素材'}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  data-rext-material-check={entry.key}
                                  aria-label={`选择素材：${entry.label}`}
                                  onChange={(event) => toggleSelected(entry.key, event.target.checked)}
                                />
                                <span className="rext-checkVisual" aria-hidden="true">
                                  {checked ? <Glyph name="check" size={12} /> : null}
                                </span>
                              </label>
                              <span className="rext-coverBadge">
                                {entry.version ? `v${entry.version}` : '素材引用'}
                              </span>
                              <button
                                type="button"
                                className="rext-coverBtn"
                                aria-label={`打开素材详情：${entry.label}`}
                                onClick={() => openDetail(entry.key)}
                              >
                                <span className="rext-coverTitle">{entry.label}</span>
                                <span className="rext-coverFoot">
                                  <span>ID：{entry.id}</span>
                                  <span>查看详情 →</span>
                                </span>
                              </button>
                            </div>
                            <div className="rext-materialInfo">
                              <h3 className="rext-materialTitle">
                                <button
                                  type="button"
                                  className="rext-materialTitleBtn"
                                  onClick={() => openDetail(entry.key)}
                                >
                                  {entry.label}
                                </button>
                              </h3>
                              <p className="rext-materialMeta">
                                素材引用 · ID：{entry.id}
                                {entry.version ? ` · v${entry.version}` : ''}
                              </p>
                              {entry.hint ? (
                                <p className="rext-materialHint">{entry.hint}</p>
                              ) : null}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <ul
                    className="rext-materialList"
                    data-rext-materials-list="list"
                    aria-label="素材引用列表"
                  >
                    {visibleEntries.map((entry) => {
                      const originalIndex = entries.indexOf(entry)
                      const checked = selectedKeys.has(entry.key)
                      return (
                        <li
                          key={entry.key}
                          className={`rext-materialRow${checked ? ' is-selected' : ''}`}
                          data-rext-material-key={entry.key}
                        >
                          <label className="rext-rowCheck" title={checked ? '取消选择' : '选择素材'}>
                            <input
                              type="checkbox"
                              checked={checked}
                              data-rext-material-check={entry.key}
                              aria-label={`选择素材：${entry.label}`}
                              onChange={(event) => toggleSelected(entry.key, event.target.checked)}
                            />
                          </label>
                          <span
                            className={`rext-rowThumb ${gradientClass(originalIndex)}`}
                            aria-hidden="true"
                          >
                            {initialOf(entry.label)}
                          </span>
                          <div className="rext-rowCopy">
                            <button
                              type="button"
                              className="rext-rowTitle"
                              onClick={() => openDetail(entry.key)}
                            >
                              {entry.label}
                            </button>
                            <div className="rext-tagRow">
                              <span className="rext-tag">ID：{entry.id}</span>
                              <span className="rext-tag">版本：{entry.version || '未标注'}</span>
                              {entry.hint ? (
                                <span className="rext-rowHint">{entry.hint}</span>
                              ) : null}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="rext-btn rext-btn--outline rext-btn--sm rext-rowOpen"
                            onClick={() => openDetail(entry.key)}
                          >
                            查看详情
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </>
            )}
          </div>
        ) : null}
      </div>
        </>
        )}
      </RestoredBody>
    </RestoredRoot>
  )
}
