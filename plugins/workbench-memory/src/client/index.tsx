/**
 * No996 Workbench Memory — official DSH Web Client half.
 *
 * Adds ONLY additive seats:
 *   - `sidebar.panellist` entry "记忆"
 *   - `main` keyed panel with the SAME key (`no996.workbench-memory`)
 *   - `sessionPanelActivities` sessions `记忆` / `召回` / `运行`
 *     (`no996.memory.summary`, `memory-recall`, `memory-run`)
 *   - `conversation.input.right` compact per-session toggle `no996.memory.toggle`
 *
 * Every row shown here comes from the current Host's authenticated
 * `/api/workbench-memory/*` routes, which in turn call the existing
 * `server/brain` and `server/memory-engine` services against the configured
 * space data root. No sample data, no iframe, no external shell, no second
 * memory store, and no automatic panel selection.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  IconChevronLeftOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconDatabaseOutlineRegular,
  IconEditOutlineRegular,
  IconPauseOutlineRegular,
  IconPlayOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconSearchOutlineRegular,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import css from './panel.css'
import {
  Banner,
  Button,
  Chip,
  EmptyState,
  IconButton,
  InfoHelp,
  Input,
  PageBody,
  PageHeader,
  PageShell,
  Pressable,
  SearchField,
  Select,
  SideSheet,
  SkeletonRows,
  TextArea,
  acquireSharedStyle,
} from '../../../../shared/workbench-ui/client/ui'
import {
  createApiClient,
  describeWorkbenchError,
} from '../../../../shared/workbench-ui/client/api'
import {
  UiModeSwitch,
  useGlobalUiMode,
} from '../../../../shared/workbench-ui/client/ui-mode'
import {
  MemoryErrorView,
  MemoryLoadingView,
  MemoryOverview,
  MemoryUnconfiguredView,
  MemoryUpdatesView,
  memoryInitialTab,
  memoryTabsForMode,
  type MemoryTab,
} from './overview'
import {
  buildMemoryOverview,
  memoryCategoryLabel,
  type MemoryCategoryKey,
  type MemoryCategoryFilter,
} from './overview-model'
import {
  AUTO_OUTCOME_LABEL,
  AUTO_OUTCOME_TONE,
  AUTO_STATUS_LABEL,
  AUTO_STATUS_TONE,
  ATTRIBUTION_LABEL,
  AUTHORITY_LABEL,
  DOC_STATUS_LABEL,
  ENGINE_STATE_LABEL,
  OUTCOME_LABEL,
  OUTCOME_TONE,
  PRIVACY_LABEL,
  PROPOSAL_KIND_LABEL,
  PROPOSAL_STATUS_LABEL,
  ROOT_SOURCE_LABEL,
  SCOPE_HINT,
  SCOPE_LABEL,
} from './memory/labels'
import {
  autoFormFromSettings,
  autoStageCounts,
  autoTurnTimestamp,
  buildAutoProposeSettingsPayload,
  buildAutoSettingsPayload,
  buildLearningActivities,
  buildTurnUsageEvidence,
  buildTurnUsageSummary,
  collectReviewSources,
  formatChars,
  formatDayTime,
  formatTime,
  latestAutoTurn,
  parseRetentionDays,
  reviewSourceBadge,
  sortedAutoTurns,
  turnItemTitles,
} from './memory/auto-model'
import { buildMemoryActivityItems, buildRecallActivityItems, buildRunActivityItems } from './memory/activity-model'
import { AutoAggregateLine, AutoOutcomeNote, AutoReasonCode, AutoTurnItems } from './memory/auto-views'
import {
  AutoMemoryDetailView,
  LegacyDetailView,
  NotesDetailView,
  PendingDetailView,
  RecallActivityContentView,
  ReceiptsDetailView,
  ScopeDetailView,
} from './memory/activity-detail-views'
import { Badge, EmptyBlock, MemoryGlyph } from './memory/primitives'
import { SetupView } from './memory/setup-view'
import {
  buildDocumentSavePayload,
  buildEditorCreateState,
  buildEditorEditState,
  buildMemoryListItems,
  buildMemorySearchRequest,
  buildProposalReviewBody,
  describeDocumentSaveNotice,
  describeProposalReviewResult,
  filterMemoryDocuments,
  memoryFiltersActive,
  selectPendingProposals,
  selectReviewedProposals,
  sortDocumentsByUpdated,
  templateNameOf,
  validateEditorState,
  type ScopeFilter,
  type StatusFilter,
} from './memory/filters'
import type {
  AutoSettingsForm,
  EditorState,
  MemoryActivityItemStatus,
  MemoryIntent,
  MemorySessionEntry,
  MemorySessionState,
  MemorySummaryPhase,
} from './memory/types'
import { api, describeError, fetchAutoOverview, intentListeners, isBindableSessionId, pendingIntent, publishAutoSignal, publishIntent, subscribeAutoSignal, takePendingIntent } from './transport'
import { MemoryBrainGlyph, MemoryGearGlyph } from './memory/glyphs'
import { AutoStageChain, AutoSettingsFormView, ProposalDiff } from './memory/panel-views'
import { disposeMemorySessionEntries, memoryActivityObservable } from './memory/session-store'
import { MemoryActivityContent, MemoryAutoActions, RecallActivityContent, RunActivityContent } from './memory/activity-views'
import { MemoryInputToggle } from './memory/input-toggle'
import { MemoriesView } from './memory/memories-view'
import { ProposalsView } from './memory/proposals-view'
import { DeveloperTracesView } from './memory/developer-traces-view'
import { UserTracesView } from './memory/user-traces-view'
import { MemorySettingsView } from './memory/settings-view'
import { MemoryEditorSheet } from './memory/editor-sheet'

export const name = 'no996-workbench-memory-client'
export const inject = ['slots', 'layout']

const PANEL_KEY = 'no996.workbench-memory'
const API_PREFIX = '/api/workbench-memory'

/* transport / intent bus / auto-state signals live in ./transport */

/* glyphs live in ./memory/glyphs */

/* native auto-memory evidence views live in ./memory/panel-views */

function MemoryPanel() {
  const [meta, setMeta] = useState<any | null>(null)
  const [metaError, setMetaError] = useState<string | null>(null)
  const [brainStatus, setBrainStatus] = useState<any | null>(null)
  const [overview, setOverview] = useState<any | null>(null)
  const [snapshot, setSnapshot] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [dataVersion, setDataVersion] = useState(0)

  // 全工作台共用同一显示模式偏好（默认用户版）；旧的 memory 独立键只作只读迁移。
  const [uiMode, setUiMode] = useGlobalUiMode()
  const [tab, setTab] = useState<MemoryTab>(() => memoryInitialTab(uiMode, pendingIntent?.kind ?? null))
  const [updatesOpen, setUpdatesOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active')
  const [categoryFilter, setCategoryFilter] = useState<MemoryCategoryFilter>('all')
  const [searchResult, setSearchResult] = useState<any | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [history, setHistory] = useState<any | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)

  const [editor, setEditor] = useState<EditorState | null>(null)
  const [editorError, setEditorError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [reviewBusy, setReviewBusy] = useState<string | null>(null)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [conflictId, setConflictId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [traceData, setTraceData] = useState<{ traces: any[]; total: number } | null>(null)
  const [traceLoading, setTraceLoading] = useState(false)
  const [traceError, setTraceError] = useState<string | null>(null)

  const [bindingConvId, setBindingConvId] = useState('')
  const [bindingResult, setBindingResult] = useState<any | null>(null)
  const [bindingError, setBindingError] = useState<string | null>(null)
  const [bindingLoading, setBindingLoading] = useState(false)

  const [configBusy, setConfigBusy] = useState(false)
  const [configError, setConfigError] = useState<string | null>(null)
  const [showSetup, setShowSetup] = useState(false)
  const [intentTraceId, setIntentTraceId] = useState<string | null>(null)
  const [intentTurnKey, setIntentTurnKey] = useState<string | null>(null)
  const [intentTick, setIntentTick] = useState(0)
  const [autoOverview, setAutoOverview] = useState<any | null>(null)
  const [autoLoading, setAutoLoading] = useState(false)
  const [autoError, setAutoError] = useState<string | null>(null)
  const [autoForm, setAutoForm] = useState<AutoSettingsForm | null>(null)
  const [autoSaveBusy, setAutoSaveBusy] = useState(false)
  const [autoSaveError, setAutoSaveError] = useState<string | null>(null)
  const [autoNotice, setAutoNotice] = useState<string | null>(null)
  const [expandedTurnKeys, setExpandedTurnKeys] = useState<ReadonlySet<string>>(() => new Set<string>())
  const [isWide, setIsWide] = useState<boolean>(() =>
    typeof window === 'undefined' || typeof window.matchMedia !== 'function'
      ? true
      : window.matchMedia('(min-width: 960px)').matches,
  )

  const panelRef = useRef<HTMLDivElement>(null)
  const dataGenRef = useRef(0)
  const autoReqRef = useRef(0)
  const autoFormDirtyRef = useRef(false)
  const aliveRef = useRef(true)
  const returnFocusRef = useRef<string | null>(null)
  const tabInteractedRef = useRef(false)
  const explicitIntentRef = useRef(pendingIntent !== null)
  const initialTabSettledRef = useRef(false)
  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  // The mode default is a first-entry rule only. Once settled, normal refreshes,
  // polling and later mode changes must never steal the tab the user is on.
  useEffect(() => {
    if (initialTabSettledRef.current || tabInteractedRef.current || explicitIntentRef.current) return
    initialTabSettledRef.current = true
    setTab(memoryInitialTab(uiMode, null))
  }, [uiMode])

  // Wide panels auto-select the first item so the detail column never sits
  // empty; narrow panels stay list-first and only open detail on click.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(min-width: 960px)')
    const update = () => setIsWide(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const refreshData = useCallback(async (silent = false, generation?: number) => {
    const gen = generation ?? dataGenRef.current
    if (silent) setRefreshing(true)
    try {
      const [status, engineOverview, snap] = await Promise.all([
        api('/brain/status'),
        api('/engine/overview'),
        api('/brain/snapshot', { method: 'POST', body: {} }),
      ])
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setBrainStatus(status)
      setOverview(engineOverview)
      setSnapshot(snap)
      setLoadError(null)
      setDataVersion((value) => value + 1)
      setSelectedId((current) => {
        if (current && Array.isArray(snap?.documents) && snap.documents.some((doc: any) => doc.id === current)) return current
        return null
      })
    } catch (error) {
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setLoadError(describeError(error))
    } finally {
      if (aliveRef.current && gen === dataGenRef.current && silent) setRefreshing(false)
    }
  }, [])

  const boot = useCallback(async () => {
    const gen = ++dataGenRef.current
    setLoading(true)
    setMetaError(null)
    setLoadError(null)
    try {
      const info = await api('/meta')
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setMeta(info)
      if (!info.configured) {
        setBrainStatus(null)
        setOverview(null)
        setSnapshot(null)
        setTraceData(null)
        setAutoOverview(null)
        setAutoError(null)
        setAutoForm(null)
        autoFormDirtyRef.current = false
        return
      }
      await refreshData(false, gen)
    } catch (error) {
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setMetaError(describeError(error))
    } finally {
      if (aliveRef.current && gen === dataGenRef.current) setLoading(false)
    }
  }, [refreshData])

  useEffect(() => {
    void boot()
  }, [boot])

  const submitConfig = useCallback(
    async (rawRoot: string) => {
      setConfigError(null)
      if (!rawRoot) {
        setConfigError('请填写数据根绝对路径。')
        return
      }
      setConfigBusy(true)
      try {
        // Host validates, persists and rebinds; no local optimistic "connected" state.
        await api('/config', { method: 'POST', body: { dataRoot: rawRoot } })
        if (!aliveRef.current) return
        dataGenRef.current += 1
        setConfigError(null)
        setShowSetup(false)
        setSelectedId(null)
        setHistory(null)
        setHistoryError(null)
        setSearchResult(null)
        setSearchError(null)
        setTraceData(null)
        setAutoOverview(null)
        setAutoError(null)
        setAutoForm(null)
        autoFormDirtyRef.current = false
        setAutoSaveError(null)
        setAutoNotice(null)
        setBindingResult(null)
        setBindingError(null)
        setNotice('数据根已保存，正在重新读取 MyBrain 与 Memory Engine 状态…')
        await boot()
      } catch (error) {
        if (aliveRef.current) setConfigError(describeError(error))
      } finally {
        if (aliveRef.current) setConfigBusy(false)
      }
    },
    [boot],
  )

  // Module-level intents from the session-panel summary select the matching
  // main-panel area; when the panel mounts later it consumes the pending one.
  useEffect(() => {
    const applyIntent = (intent: MemoryIntent) => {
      takePendingIntent()
      explicitIntentRef.current = true
      tabInteractedRef.current = true
      initialTabSettledRef.current = true
      if (intent.kind === 'pending') {
        setTab('proposals')
        setUpdatesOpen(false)
        setShowSetup(false)
        setNotice(null)
        setIntentTick((value) => value + 1)
      } else if (intent.kind === 'provenance') {
        setTab('traces')
        setUpdatesOpen(false)
        setShowSetup(false)
        setNotice(null)
        setIntentTraceId(intent.traceId ?? null)
        setIntentTurnKey(intent.turnKey ?? null)
        setIntentTick((value) => value + 1)
      } else if (intent.kind === 'setup') {
        setConfigError(null)
        setShowSetup(true)
        setUpdatesOpen(false)
        setTab('settings')
      }
    }
    intentListeners.add(applyIntent)
    const first = takePendingIntent()
    if (first) applyIntent(first)
    return () => {
      intentListeners.delete(applyIntent)
    }
  }, [])

  useEffect(() => {
    if (!intentTurnKey) return
    setExpandedTurnKeys((current) => {
      if (current.has(intentTurnKey)) return current
      const next = new Set(current)
      next.add(intentTurnKey)
      return next
    })
  }, [intentTurnKey])

  useEffect(() => {
    if (intentTick === 0 || !meta?.configured) return
    void refreshData(true)
  }, [intentTick, meta?.configured, refreshData])

  useEffect(() => {
    if (tab !== 'traces' || (!intentTraceId && !intentTurnKey)) return
    const timer = setTimeout(() => {
      const root = panelRef.current
      if (!root) return
      const nodes = root.querySelectorAll('[data-auto-turn-key], [data-trace-id]')
      for (const node of Array.from(nodes)) {
        const matchTurn = intentTurnKey !== null && node.getAttribute('data-auto-turn-key') === intentTurnKey
        const matchTrace = intentTraceId !== null && node.getAttribute('data-trace-id') === intentTraceId
        if (matchTurn || matchTrace) {
          try {
            node.scrollIntoView({ block: 'nearest' })
          } catch {
            // Scrolling is best-effort; the highlighted row stays visible in the list.
          }
          break
        }
      }
    }, 60)
    return () => clearTimeout(timer)
  }, [tab, intentTraceId, intentTurnKey, traceData, autoOverview])

  /* ------------------------------- search ------------------------------- */

  useEffect(() => {
    if (!meta?.configured) return
    const q = query.trim()
    if (!q) {
      setSearchResult(null)
      setSearchError(null)
      setSearching(false)
      return
    }
    let cancelled = false
    const gen = dataGenRef.current
    setSearching(true)
    setSearchError(null)
    const timer = setTimeout(async () => {
      try {
        const result = await api('/brain/search', {
          method: 'POST',
          body: buildMemorySearchRequest(q, scopeFilter, statusFilter),
        })
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) setSearchResult(result)
      } catch (error) {
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) {
          setSearchResult(null)
          setSearchError(describeError(error))
        }
      } finally {
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) setSearching(false)
      }
    }, 260)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, scopeFilter, statusFilter, meta?.configured, dataVersion])

  /* ------------------------------- derived ------------------------------ */

  const templates: any[] = Array.isArray(snapshot?.templates) ? snapshot.templates : []
  const templateName = useCallback(
    (key: string) => templateNameOf(templates, key),
    [templates],
  )

  const documents: any[] = useMemo(() => sortDocumentsByUpdated(snapshot), [snapshot])

  const filteredDocuments = useMemo(
    () => filterMemoryDocuments(documents, { scopeFilter, statusFilter, categoryFilter }),
    [documents, scopeFilter, statusFilter, categoryFilter],
  )

  const hasQuery = query.trim().length > 0
  const listItems: any[] = useMemo(
    () => buildMemoryListItems({ hasQuery, searchResult, filteredDocuments, categoryFilter }),
    [hasQuery, searchResult, filteredDocuments, categoryFilter],
  )

  const overviewModel = useMemo(() => buildMemoryOverview(snapshot), [snapshot])

  const selectedDoc = useMemo(() => {
    if (selectedId) {
      const hit = documents.find((doc) => doc.id === selectedId)
      if (hit) return hit
      const listed = listItems.find((item: any) => item?.doc?.id === selectedId)
      if (listed?.doc) return listed.doc
    }
    if (!isWide) return null
    return listItems[0]?.doc ?? null
  }, [documents, selectedId, listItems, isWide])

  const pendingProposals = useMemo(() => selectPendingProposals(snapshot), [snapshot])
  const reviewedProposals = useMemo(() => selectReviewedProposals(snapshot), [snapshot])
  const learningActivities = useMemo(
    () => buildLearningActivities({ candidates: autoOverview?.candidates, proposals: snapshot, notes: autoOverview?.notes }),
    [autoOverview, snapshot],
  )

  /* ------------------------------- actions ------------------------------ */

  const selectDoc = useCallback((id: string) => {
    setSelectedId(id)
    setHistory(null)
    setHistoryError(null)
    setEditor(null)
    setEditorError(null)
  }, [])

  const openHistory = useCallback(async (docId: string) => {
    setHistoryLoading(true)
    setHistoryError(null)
    try {
      const result = await api('/brain/history', { method: 'POST', body: { id: docId } })
      if (aliveRef.current) setHistory(result)
    } catch (error) {
      if (aliveRef.current) {
        setHistory(null)
        setHistoryError(describeError(error))
      }
    } finally {
      if (aliveRef.current) setHistoryLoading(false)
    }
  }, [])

  const startCreate = useCallback(() => {
    setEditor(buildEditorCreateState(templates))
    setEditorError(null)
    setCategoryFilter('all')
    setScopeFilter('all')
    setStatusFilter('active')
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
    setUpdatesOpen(false)
    setShowSetup(false)
    setConfigError(null)
    setTab('memories')
  }, [templates])

  const startEdit = useCallback((doc: any) => {
    setEditor(buildEditorEditState(doc))
    setEditorError(null)
  }, [])

  const saveEditor = useCallback(async () => {
    if (!editor) return
    const title = editor.title.trim()
    const validationError = validateEditorState(editor)
    if (validationError) {
      setEditorError(validationError)
      return
    }
    const payload = buildDocumentSavePayload(editor)
    setSaving(true)
    setEditorError(null)
    try {
      const result = await api('/brain/document/save', { method: 'POST', body: payload })
      if (!aliveRef.current) return
      const doc = result?.document
      setEditor(null)
      setNotice(describeDocumentSaveNotice(result, title))
      if (doc?.id) setSelectedId(doc.id)
      setHistory(null)
      await refreshData(true)
    } catch (error) {
      if (aliveRef.current) setEditorError(describeError(error))
    } finally {
      if (aliveRef.current) setSaving(false)
    }
  }, [editor, refreshData])

  const reviewProposal = useCallback(
    async (proposal: any, decision: 'accept' | 'reject', resolution?: 'keep_both' | 'overwrite') => {
      setReviewBusy(`${decision}:${proposal.id}`)
      setReviewError(null)
      setNotice(null)
      try {
        const body = buildProposalReviewBody(proposal.id, decision, resolution)
        const result = await api('/brain/proposal/review', { method: 'POST', body })
        if (!aliveRef.current) return
        const outcome = describeProposalReviewResult(proposal.id, proposal.proposed?.title ?? '', result)
        setConflictId(outcome.conflictId)
        setNotice(outcome.notice)
        await refreshData(true)
      } catch (error) {
        if (aliveRef.current) setReviewError(describeError(error))
      } finally {
        if (aliveRef.current) setReviewBusy(null)
      }
    },
    [refreshData],
  )

  const loadTraces = useCallback(async () => {
    const gen = dataGenRef.current
    setTraceLoading(true)
    setTraceError(null)
    try {
      const result = await api('/engine/traces', { method: 'POST', body: { limit: 30 } })
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setTraceData({ traces: Array.isArray(result?.traces) ? result.traces : [], total: Number(result?.total ?? 0) })
    } catch (error) {
      if (aliveRef.current && gen === dataGenRef.current) {
        setTraceError(describeError(error))
        setTraceData(null)
      }
    } finally {
      if (aliveRef.current && gen === dataGenRef.current) setTraceLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tab === 'traces' && meta?.configured) void loadTraces()
  }, [tab, meta?.configured, loadTraces, intentTick])

  const loadAutoOverview = useCallback(async (initial = false) => {
    const req = ++autoReqRef.current
    if (initial) setAutoLoading(true)
    try {
      // Main panel has no session binding: no sessionId asks the Host for the
      // global recent native turns / notes / receipts view.
      const result = await fetchAutoOverview()
      if (!aliveRef.current || req !== autoReqRef.current) return
      setAutoOverview(result ?? null)
      setAutoError(null)
      if (result && typeof result === 'object' && !autoFormDirtyRef.current) {
        setAutoForm((current) => autoFormFromSettings(result.settings, current))
      }
    } catch (error) {
      if (aliveRef.current && req === autoReqRef.current) setAutoError(describeError(error))
    } finally {
      if (aliveRef.current && req === autoReqRef.current) setAutoLoading(false)
    }
  }, [])

  // Native auto-memory status + evidence for the main panel: 2s while visible,
  // 10s (every fifth tick) while hidden; fully cleared on unmount. Polled on
  // every tab so the engine status card never relies on the legacy heartbeat.
  useEffect(() => {
    if (!meta?.configured) return
    let ticks = 0
    let inFlight = false
    const run = async () => {
      if (inFlight) return
      inFlight = true
      try {
        await loadAutoOverview(false)
      } finally {
        inFlight = false
      }
    }
    void loadAutoOverview(true)
    const timer = setInterval(() => {
      ticks += 1
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden' && ticks % 5 !== 0) return
      void run()
    }, 2_000)
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        ticks = 0
        void run()
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      autoReqRef.current += 1
    }
  }, [tab, meta?.configured, loadAutoOverview])

  const persistAutoSettings = useCallback(async (form: AutoSettingsForm) => {
    if (!form || autoSaveBusy) return
    const days = parseRetentionDays(form.retentionDays)
    if (days === null) {
      setAutoSaveError('保留天数必须是 1–365 的整数。')
      return
    }
    setAutoSaveBusy(true)
    setAutoSaveError(null)
    setAutoNotice(null)
    try {
      const body = buildAutoSettingsPayload(form, autoOverview?.settings?.revision)
      const result = await api('/auto/settings', { method: 'POST', body })
      if (!aliveRef.current) return
      const saved = result?.settings
      if (saved) {
        setAutoOverview((prev) => (prev ? { ...prev, settings: saved } : prev))
        autoFormDirtyRef.current = false
        setAutoForm((current) => autoFormFromSettings(saved, current))
      }
      setAutoNotice('自动记忆设置已保存。')
      await loadAutoOverview(false)
    } catch (error) {
      if (aliveRef.current) {
        const message = describeError(error)
        setAutoSaveError(
          /revision|conflict|expected|修订|冲突|版本/i.test(message)
            ? `${message} 设置可能已被更新，请重新读取后再试。`
            : message,
        )
      }
    } finally {
      if (aliveRef.current) setAutoSaveBusy(false)
    }
  }, [autoSaveBusy, autoOverview?.settings?.revision, loadAutoOverview])

  const saveAutoSettings = useCallback(async () => {
    if (!autoForm) return
    await persistAutoSettings(autoForm)
  }, [autoForm, persistAutoSettings])

  const saveAutoPropose = useCallback(async (next: boolean) => {
    if (!autoForm || autoSaveBusy) return
    const previousForm = autoForm
    const wasDirty = autoFormDirtyRef.current
    const optimistic: AutoSettingsForm = { ...previousForm, autoPropose: next }
    autoFormDirtyRef.current = true
    setAutoForm(optimistic)
    setAutoSaveBusy(true)
    setAutoSaveError(null)
    setAutoNotice(null)
    try {
      const body = buildAutoProposeSettingsPayload(next, autoOverview?.settings?.revision)
      const result = await api('/auto/settings', { method: 'POST', body })
      if (!aliveRef.current) return
      const saved = result?.settings
      if (saved && typeof saved === 'object') {
        setAutoOverview((prev) => (prev ? { ...prev, settings: saved } : prev))
        const merged: AutoSettingsForm = {
          ...optimistic,
          autoPropose: typeof saved.autoPropose === 'boolean' ? saved.autoPropose : next,
        }
        const canonical = autoFormFromSettings(saved, merged)
        autoFormDirtyRef.current = JSON.stringify(canonical) !== JSON.stringify(merged)
        setAutoForm(merged)
      } else {
        autoFormDirtyRef.current = wasDirty
      }
      setAutoNotice('自动记忆设置已保存。')
      await loadAutoOverview(false)
    } catch (error) {
      if (aliveRef.current) {
        autoFormDirtyRef.current = wasDirty
        setAutoForm(previousForm)
        const message = describeError(error)
        setAutoSaveError(
          /revision|conflict|expected|修订|冲突|版本/i.test(message)
            ? `${message} 设置可能已被更新，请重新读取后再试。`
            : message,
        )
      }
    } finally {
      if (aliveRef.current) setAutoSaveBusy(false)
    }
  }, [autoForm, autoSaveBusy, autoOverview?.settings?.revision, loadAutoOverview])

  const toggleAutoMemory = saveAutoPropose

  const lookupBinding = useCallback(async () => {
    const conversationId = bindingConvId.trim()
    if (!conversationId) {
      setBindingError('请输入会话 ID。')
      setBindingResult(null)
      return
    }
    setBindingLoading(true)
    setBindingError(null)
    setBindingResult(null)
    try {
      const result = await api('/engine/binding/get', { method: 'POST', body: { conversationId } })
      if (aliveRef.current) setBindingResult(result?.binding ?? null)
    } catch (error) {
      if (aliveRef.current) setBindingError(describeError(error))
    } finally {
      if (aliveRef.current) setBindingLoading(false)
    }
  }, [bindingConvId])

  const manualRefresh = useCallback(async () => {
    if (!meta?.configured) {
      await boot()
      return
    }
    setNotice(null)
    await refreshData(true)
    if (tab === 'traces') await Promise.all([loadTraces(), loadAutoOverview(true)])
  }, [meta?.configured, boot, refreshData, tab, loadTraces, loadAutoOverview])

  /* -------------------------------- render ------------------------------- */

  const configured = Boolean(meta?.configured)
  const showTabs = !loading && !metaError && configured
  const effectiveTab: MemoryTab = showTabs ? tab : 'overview'
  const autoSettings = autoOverview?.settings
  const autoTurns: any[] = Array.isArray(autoOverview?.turns)
    ? [...autoOverview.turns].filter((turn: any) => turn && typeof turn === 'object').sort((a: any, b: any) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a)))
    : []
  const autoPaused = autoOverview?.paused === true
  const autoNativeOnline = autoOverview ? autoOverview.native === true && autoOverview.nativeTurnInjection === true : false
  const autoKnowledgeAvailable = autoOverview?.knowledgeAvailable === true
  const autoStatus = autoOverview?.status ?? null
  const autoEngineState = autoStatus?.state ?? overview?.status?.state
  const autoEngineVersion = autoStatus?.version ?? overview?.status?.version ?? '0.1.0'
  const autoSettingsRev = autoSettings?.revision ?? overview?.settings?.revision
  const autoRecallOn = autoOverview?.settings ? autoSettings?.autoRecall !== false : Boolean(overview?.settings?.autoRecall)
  const autoRecallBudget = autoOverview?.settings ? autoSettings?.contextBudget : overview?.settings?.contextBudget
  const autoRecallItems = autoOverview?.settings ? autoSettings?.maxRecallItems : overview?.settings?.maxRecallItems
  const settingsForm: AutoSettingsForm = autoForm ?? autoFormFromSettings(autoSettings)
  const editAutoForm = (patch: Partial<AutoSettingsForm>) => {
    autoFormDirtyRef.current = true
    setAutoSaveError(null)
    setAutoNotice(null)
    setAutoForm((current) => ({ ...(current ?? autoFormFromSettings(autoSettings)), ...patch }))
  }
  const clearFilters = () => {
    setCategoryFilter('all')
    setScopeFilter('all')
    setStatusFilter('active')
  }
  const clearSearchAndFilters = () => {
    clearFilters()
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
  }
  const backToList = () => {
    setSelectedId(null)
    if (editor) {
      setEditor(null)
      setEditorError(null)
    }
  }
  const detailActive = Boolean(selectedDoc)
  const filtersActive = memoryFiltersActive({ categoryFilter, scopeFilter, statusFilter })
  const showWorkspaceList = listItems.length > 0 && (isWide || !detailActive)
  const entriesCountForCreate = documents.length

  /* ------------------------- overview navigation ------------------------- */

  const selectTab = (next: MemoryTab) => {
    tabInteractedRef.current = true
    initialTabSettledRef.current = true
    if (next !== 'settings') {
      setShowSetup(false)
      setConfigError(null)
    }
    if (next === 'memories') setUpdatesOpen(false)
    if (next !== tab) setTab(next)
  }

  const closeSetup = () => {
    setShowSetup(false)
    setConfigError(null)
    setTimeout(() => {
      const root = panelRef.current
      if (!root) return
      const selector = meta?.configured ? '[data-nwm-action="edit-config"]' : '[data-nwm-action="setup-root"]'
      const target = root.querySelector(selector) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
    }, 0)
  }

  const openMemories = (filter: MemoryCategoryFilter, focusSelector: string) => {
    returnFocusRef.current = focusSelector
    setCategoryFilter(filter)
    setScopeFilter('all')
    setStatusFilter('active')
    setSelectedId(null)
    setUpdatesOpen(false)
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
    if (!editor?.dirty) {
      setEditor(null)
      setEditorError(null)
    }
    setShowSetup(false)
    setConfigError(null)
    setTab('memories')
  }

  const openPendingProposals = () => {
    returnFocusRef.current = '[data-nwm-stat="pending"]'
    setUpdatesOpen(false)
    setTab('proposals')
  }

  const openUpdates = () => {
    returnFocusRef.current = '[data-nwm-entry="updates"]'
    setSelectedId(null)
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
    setShowSetup(false)
    setConfigError(null)
    setUpdatesOpen(true)
    setTab('memories')
  }

  const openDocumentFromUpdates = (id: string) => {
    if (editor?.dirty && typeof window !== 'undefined' && !window.confirm('当前记忆有未保存更改，修改时间视图将离开当前草稿。继续吗？')) return
    setSelectedId(id)
    setEditor(null)
    setEditorError(null)
    setCategoryFilter('all')
    setScopeFilter('all')
    setStatusFilter('all')
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
    setHistory(null)
    setHistoryError(null)
    setUpdatesOpen(false)
    setTab('memories')
  }

  const openTracesFromUpdates = () => {
    setUpdatesOpen(false)
    setTab('traces')
  }

  const handleRootKeyDown = (event: any) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    // The portaled editor SideSheet owns Escape while it is open (its own
    // document listener closes the sheet and restores focus).
    if (editor) return
    if (showSetup) {
      event.preventDefault()
      closeSetup()
      return
    }
    if (tab === 'memories' && updatesOpen) {
      event.preventDefault()
      setUpdatesOpen(false)
      return
    }
    if (tab === 'memories' && selectedId && !isWide) {
      event.preventDefault()
      backToList()
      return
    }
    if (tab !== 'overview' && configured) {
      event.preventDefault()
      setTab('overview')
    }
  }

  useEffect(() => {
    const root = panelRef.current
    if (!root) return
    if (tab === 'overview' && !loading && !metaError) {
      const selector = returnFocusRef.current
      if (!selector) return
      returnFocusRef.current = null
      const target = root.querySelector(selector) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
    }
  }, [tab, loading, metaError])

  useEffect(() => {
    if (!showSetup) return
    const timer = setTimeout(() => {
      const root = panelRef.current
      if (!root) return
      const target = (root.querySelector('[data-nwm-field="data-root"]') ??
        root.querySelector('[data-nwm-setup] button:not([disabled])')) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [showSetup])

  const showNotices = showTabs && !(loadError && !snapshot)
  const bodyFill = showTabs && tab === 'memories' && !updatesOpen && !(loadError && !snapshot)
  const headerTabs = showTabs ? memoryTabsForMode(uiMode, overviewModel.pending) : undefined
  const showHeaderBack = showTabs && (effectiveTab === 'settings' || (uiMode === 'user' && effectiveTab === 'memories'))
  const headerActions = (
    <>
      <IconButton
        label={refreshing ? '刷新中' : '刷新'}
        icon={<IconRefreshOutlineRegular size={16} />}
        onClick={() => void manualRefresh()}
        disabled={refreshing || Boolean(metaError) || loading}
      />
      <IconButton
        label="记忆设置"
        icon={<MemoryGearGlyph size={17} />}
        onClick={() => selectTab('settings')}
        data-nwm-open-settings=""
        disabled={!showTabs || Boolean(metaError)}
      />
      {showTabs && (effectiveTab === 'overview' || (uiMode === 'developer' && effectiveTab === 'memories')) ? (
        <Button
          variant="primary"
          size="md"
          data-nwm-action="new-memory"
          onClick={startCreate}
          disabled={!snapshot}
          icon={<IconPlusOutlineRegular size={16} />}
        >
          {entriesCountForCreate === 0 ? '新建第一条记忆' : '新建记忆'}
        </Button>
      ) : null}
    </>
  )

  return (
    <PageShell
      className="nwm-root"
      data-workbench-memory-panel=""
      data-nwm-ui-mode={uiMode}
      data-nwm-root-source={meta?.rootSource ?? undefined}
      data-nwm-root-locked={meta?.rootLocked === true ? '' : undefined}
      onKeyDown={handleRootKeyDown}
    >
      <div ref={panelRef} className="nwm-shell">
        <PageHeader
          title="记忆"
          titleId="nwm-title"
          back={showHeaderBack ? {
            label: '返回记忆首页',
            onClick: () => selectTab('overview'),
            data: { 'data-nwm-header-back': 'overview' },
          } : undefined}
          tabs={headerTabs}
          activeTab={effectiveTab}
          onTabChange={(key) => selectTab(key as MemoryTab)}
          tabsLabel="记忆页面导航"
          actions={headerActions}
        />

        <PageBody
          id={`nwm-panel-${effectiveTab}`}
          data-nwm-panel={effectiveTab}
          fill={bodyFill}
          className="nwm-body"
        >
          {loading ? (
            <MemoryLoadingView variant={tab === 'memories' ? 'entries' : 'overview'} />
          ) : metaError ? (
            <MemoryErrorView title="记忆未连接" message={metaError} onRetry={() => void boot()} />
          ) : !configured ? (
            showSetup ? (
              <SetupView
                meta={meta}
                locked={meta?.rootLocked === true}
                busy={configBusy}
                error={configError}
                onSave={(value) => void submitConfig(value)}
                onCancel={closeSetup}
              />
            ) : (
              <MemoryUnconfiguredView
                locked={meta?.rootLocked === true}
                onOpenSetup={() => {
                  setConfigError(null)
                  setShowSetup(true)
                }}
              />
            )
          ) : loadError && !snapshot ? (
            <MemoryErrorView title="读取正式记忆库失败" message={loadError} onRetry={() => void refreshData(true)} />
          ) : (
            <>
              {showNotices && notice ? (
                <Banner
                  tone="info"
                  role="status"
                  action={
                    <Pressable className="wb-link" onClick={() => setNotice(null)} aria-label="关闭提示">
                      关闭
                    </Pressable>
                  }
                >
                  {notice}
                </Banner>
              ) : null}
              {showNotices && loadError ? (
                <Banner
                  tone="error"
                  role="alert"
                  action={
                    <Button variant="secondary" size="sm" onClick={() => void refreshData(true)}>
                      重试
                    </Button>
                  }
                >
                  刷新失败：{loadError}
                </Banner>
              ) : null}

              {tab === 'overview' ? (
                <MemoryOverview
                  model={overviewModel}
                  mode={uiMode}
                  canCreate={Boolean(snapshot)}
                  onStartCreate={startCreate}
                  onOpenEntries={() => openMemories('all', '[data-nwm-stat="entries"]')}
                  onOpenCases={() => openMemories('case', '[data-nwm-stat="cases"]')}
                  onOpenPending={openPendingProposals}
                  onOpenCategory={(key: MemoryCategoryKey) => openMemories(key, `[data-nwm-category="${key}"]`)}
                  onOpenUpdates={openUpdates}
                />
              ) : null}

              {tab === 'memories' && updatesOpen ? (
                <MemoryUpdatesView
                  model={overviewModel}
                  onOpenDocument={openDocumentFromUpdates}
                  onOpenTraces={openTracesFromUpdates}
                  onBack={() => setUpdatesOpen(false)}
                  onRetry={() => void refreshData(true)}
                />
              ) : null}

              {tab === 'memories' && !updatesOpen ? (
                <MemoriesView
                  uiMode={uiMode}
                  query={query}
                  setQuery={setQuery}
                  searching={searching}
                  categoryFilter={categoryFilter}
                  setCategoryFilter={setCategoryFilter}
                  scopeFilter={scopeFilter}
                  setScopeFilter={setScopeFilter}
                  statusFilter={statusFilter}
                  setStatusFilter={setStatusFilter}
                  filtersActive={filtersActive}
                  hasQuery={hasQuery}
                  clearSearchAndFilters={clearSearchAndFilters}
                  clearFilters={clearFilters}
                  searchError={searchError}
                  searchResult={searchResult}
                  listItems={listItems}
                  filteredDocuments={filteredDocuments}
                  documents={documents}
                  isWide={isWide}
                  showWorkspaceList={showWorkspaceList}
                  selectedDoc={selectedDoc}
                  selectDoc={selectDoc}
                  startCreate={startCreate}
                  startEdit={startEdit}
                  openHistory={openHistory}
                  historyLoading={historyLoading}
                  historyError={historyError}
                  history={history}
                  backToList={backToList}
                  templateName={templateName}
                />
              ) : null}

              {tab === 'proposals' ? (
                <ProposalsView
                  uiMode={uiMode}
                  reviewError={reviewError}
                  pendingProposals={pendingProposals}
                  reviewedProposals={reviewedProposals}
                  reviewBusy={reviewBusy}
                  conflictId={conflictId}
                  reviewProposal={reviewProposal}
                />
              ) : null}

              {tab === 'traces' ? (
                uiMode === 'developer' ? (
                  <DeveloperTracesView
                    intentTurnKey={intentTurnKey}
                    intentTraceId={intentTraceId}
                    loadAutoOverview={loadAutoOverview}
                    autoLoading={autoLoading}
                    autoOverview={autoOverview}
                    autoNativeOnline={autoNativeOnline}
                    autoPaused={autoPaused}
                    autoSettings={autoSettings}
                    settingsForm={settingsForm}
                    autoKnowledgeAvailable={autoKnowledgeAvailable}
                    autoError={autoError}
                    autoTurns={autoTurns}
                    autoForm={autoForm}
                    autoSaveBusy={autoSaveBusy}
                    editAutoForm={editAutoForm}
                    saveAutoSettings={saveAutoSettings}
                    autoSaveError={autoSaveError}
                    autoNotice={autoNotice}
                    bindingConvId={bindingConvId}
                    setBindingConvId={setBindingConvId}
                    lookupBinding={lookupBinding}
                    bindingLoading={bindingLoading}
                    bindingError={bindingError}
                    bindingResult={bindingResult}
                    loadTraces={loadTraces}
                    traceLoading={traceLoading}
                    traceError={traceError}
                    traceData={traceData}
                  />
                ) : (
                  <UserTracesView
                    settingsForm={settingsForm}
                    autoForm={autoForm}
                    autoSaveBusy={autoSaveBusy}
                    toggleAutoMemory={toggleAutoMemory}
                    autoError={autoError}
                    autoSaveError={autoSaveError}
                    autoNotice={autoNotice}
                    pendingProposals={pendingProposals}
                    openPendingProposals={openPendingProposals}
                    autoLoading={autoLoading}
                    autoOverview={autoOverview}
                    learningActivities={learningActivities}
                    expandedTurnKeys={expandedTurnKeys}
                    setExpandedTurnKeys={setExpandedTurnKeys}
                    intentTurnKey={intentTurnKey}
                    autoTurns={autoTurns}
                    editAutoForm={editAutoForm}
                    saveAutoSettings={saveAutoSettings}
                  />
                )
              ) : null}

              {tab === 'settings' ? (
                <MemorySettingsView
                  uiMode={uiMode}
                  setUiMode={setUiMode}
                  meta={meta}
                  showSetup={showSetup}
                  setShowSetup={setShowSetup}
                  setConfigError={setConfigError}
                  configBusy={configBusy}
                  configError={configError}
                  submitConfig={submitConfig}
                  closeSetup={closeSetup}
                  brainStatus={brainStatus}
                  pendingProposals={pendingProposals}
                  autoOverview={autoOverview}
                  autoEngineState={autoEngineState}
                  autoEngineVersion={autoEngineVersion}
                  autoNativeOnline={autoNativeOnline}
                  autoRecallOn={autoRecallOn}
                  autoRecallBudget={autoRecallBudget}
                  autoRecallItems={autoRecallItems}
                  autoSettingsRev={autoSettingsRev}
                  autoSettings={autoSettings}
                  settingsForm={settingsForm}
                  autoForm={autoForm}
                  autoSaveBusy={autoSaveBusy}
                  autoSaveError={autoSaveError}
                  autoNotice={autoNotice}
                  autoError={autoError}
                  editAutoForm={editAutoForm}
                  saveAutoSettings={saveAutoSettings}
                  bindingConvId={bindingConvId}
                  setBindingConvId={setBindingConvId}
                  lookupBinding={lookupBinding}
                  bindingLoading={bindingLoading}
                  bindingError={bindingError}
                  bindingResult={bindingResult}
                />
              ) : null}
            </>
          )}
        </PageBody>
      </div>

      <MemoryEditorSheet
        editor={editor}
        setEditor={setEditor}
        editorError={editorError}
        setEditorError={setEditorError}
        saving={saving}
        saveEditor={saveEditor}
        templates={templates}
        uiMode={uiMode}
        templateName={templateName}
      />
    </PageShell>
  )
}


/* ------------------------------ slot exports ----------------------------- */

export function apply(ctx: any) {
  // Style lives exactly as long as the plugin entry; nothing leaks after unload.
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const releaseShared = acquireSharedStyle()
    const style = document.createElement('style')
    style.setAttribute('data-plugin', 'no996-workbench-memory')
    style.textContent = css
    document.head.appendChild(style)
    return () => {
      style.remove()
      releaseShared()
    }
  }, 'workbench-memory: scoped styles')

  ctx.effect(
    () =>
      ctx.slots.inject('main', () =>
        ctx.slots.register({ name: 'main', key: PANEL_KEY }, MemoryPanel),
      ),
    'workbench-memory: main panel',
  )
  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_KEY,
            order: 40,
            label: () => '记忆',
          },
          MemoryGlyph,
        ),
    ),
    'workbench-memory: sidebar entry',
  )
  ctx.effect(() => () => disposeMemorySessionEntries(), 'workbench-memory: session store')
  const openMain = (intent: MemoryIntent) => {
    publishIntent(intent)
    try {
      if (ctx.layout && typeof ctx.layout.selectPanel === 'function') ctx.layout.selectPanel(PANEL_KEY)
    } catch {
      // Selection is best-effort; the intent was already published for a
      // freshly mounted main panel.
    }
  }
  const memoryActivities = [
    { id: 'no996.memory.summary', order: 140, title: '记忆' },
    { id: 'memory-recall', order: 150, title: '召回' },
    { id: 'memory-run', order: 160, title: '运行' },
  ]
  ctx.inject(['sessionPanelActivities'], (scope: any) => {
    for (const activity of memoryActivities) {
      scope.effect(
        () =>
          scope.sessionPanelActivities.register({
            id: activity.id,
            order: activity.order,
            title: () => activity.title,
            showOnIsland: false,
            observe: (sessionId: string) => memoryActivityObservable(activity.id, sessionId, openMain),
          }),
        `workbench-memory: ${activity.id} activity`,
      )
    }
  })
  ctx.effect(
    () =>
      ctx.slots.inject('conversation.session.panel.activity.item.actions', () =>
        ctx.slots.register(
          {
            name: 'conversation.session.panel.activity.item.actions',
            key: 'no996.memory.summary',
          },
          MemoryAutoActions,
        ),
      ),
    'workbench-memory: memory activity actions',
  )
  for (const entry of [
    { key: 'no996.memory.summary', component: MemoryActivityContent, inject: () => ({ openMain }) },
    { key: 'memory-recall', component: RecallActivityContent, inject: () => ({}) },
    { key: 'memory-run', component: RunActivityContent, inject: () => ({ openMain }) },
  ]) {
    ctx.effect(
      () =>
        ctx.slots.inject('conversation.session.panel.activity.item.content', () =>
          ctx.slots.register(
            {
              name: 'conversation.session.panel.activity.item.content',
              key: entry.key,
              inject: entry.inject,
            },
            entry.component as any,
          ),
        ),
      `workbench-memory: ${entry.key} content`,
    )
  }
  const InputToggle = (props: { sessionId?: string }) => <MemoryInputToggle {...props} />
  ctx.effect(
    () =>
      ctx.slots.inject('conversation.input.right', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.right',
            id: 'no996.memory.toggle',
            order: 80,
          },
          InputToggle,
        ),
      ),
    'workbench-memory: composer memory toggle',
  )
}
