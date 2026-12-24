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
  Switch,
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

export const name = 'no996-workbench-memory-client'
export const inject = ['slots', 'layout']

const PANEL_KEY = 'no996.workbench-memory'
const API_PREFIX = '/api/workbench-memory'

/* ------------------------------- transport ------------------------------- */

const api = createApiClient(API_PREFIX, {
  networkMessage: '无法连接到当前空间的记忆服务，请确认官方 Host 仍在运行。',
  forbiddenMessage: '当前身份无权访问该记忆数据根。',
  notFoundMessage: '记忆插件路由未挂载（404）。',
})

function describeError(error: unknown): string {
  return describeWorkbenchError(error)
}

/* --------------------------- main-panel intents -------------------------- */

let pendingIntent: MemoryIntent | null = null
const intentListeners = new Set<(intent: MemoryIntent) => void>()

function publishIntent(intent: MemoryIntent): void {
  pendingIntent = intent
  for (const listener of [...intentListeners]) {
    try {
      listener(intent)
    } catch {
      // A stale listener must never break the session panel action.
    }
  }
}

function takePendingIntent(): MemoryIntent | null {
  const intent = pendingIntent
  pendingIntent = null
  return intent
}

/* Lightweight in-module signal so the composer toggle and the session
 * summary reflect a pause/aggregate write immediately; the Host remains the
 * single source of truth and both still re-read /auto/overview periodically. */
type AutoSignal = { sessionId?: string | null; paused?: boolean; aggregateEnabled?: boolean }
const autoSignalListeners = new Set<(signal: AutoSignal) => void>()

function publishAutoSignal(signal: AutoSignal): void {
  for (const listener of [...autoSignalListeners]) {
    try {
      listener(signal)
    } catch {
      // A stale listener must never break the toggle action.
    }
  }
}

function subscribeAutoSignal(listener: (signal: AutoSignal) => void): () => void {
  autoSignalListeners.add(listener)
  return () => {
    autoSignalListeners.delete(listener)
  }
}

async function fetchAutoOverview(sessionId?: string | null): Promise<any> {
  const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''
  return api(`/auto/overview${query}`)
}

function isBindableSessionId(value: unknown): value is string {
  // Mirrors the backend MEMORY_CONVERSATION_ID contract: official session-* IDs
  // and UUIDs are both bindable; leading char alphanumeric, then . _ : - allowed.
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value)
}

/* --------------------------------- icons --------------------------------- */

function MemoryBrainGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-nwm-brain=""
    >
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
      <path d="M12 5v13" />
      <path d="M6 13a2.5 2.5 0 0 1 2.5-2.5" />
      <path d="M15.5 10.5A2.5 2.5 0 0 1 18 13" />
      <path d="M9 17a2 2 0 0 0 3-1.5" />
      <path d="M15 17a2 2 0 0 1-3-1.5" />
    </svg>
  )
}

function MemoryGearGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-nwm-gear=""
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.95 19.35a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.58 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.95a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.58a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.05 4.65a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.42 9c.24.63.85 1.04 1.56 1.03H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15Z" />
    </svg>
  )
}

/* ------------------------- native auto memory views ---------------------- */

function AutoStageChain({ turn }: { turn: any }) {
  const counts = autoStageCounts(turn)
  const steps: Array<{ key: 'retrieved' | 'assembled' | 'carried' | 'referenced'; label: string }> = [
    { key: 'retrieved', label: '检索命中' },
    { key: 'assembled', label: '已组装' },
    { key: 'carried', label: '已实际携带' },
    { key: 'referenced', label: '回答引用' },
  ]
  return (
    <div
      className="nwm-auto-chain"
      data-nwm-auto-chain=""
      role="group"
      aria-label={`本轮阶段证据：检索命中 ${counts.retrieved}，已组装 ${counts.assembled}，已实际携带 ${counts.carried}，回答引用 ${counts.referenced}`}
    >
      {steps.map((step, index) => (
        <Fragment key={step.key}>
          {index > 0 ? (
            <span className="nwm-auto-chain__arrow" aria-hidden="true">
              →
            </span>
          ) : null}
          <span className={`nwm-auto-chain__step nwm-auto-chain__step--${step.key}`} data-nwm-stage={step.key}>
            {step.label} <b data-nwm-count={step.key}>{counts[step.key]}</b>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

function ProposalDiff({ changes }: { changes: any[] }) {
  if (changes.length === 0) return null
  return (
    <div className="nwm-diff" data-nwm-proposal-diff="">
      {changes.map((change: any) => (
        <div key={change.field} className="nwm-diff__row">
          <span className="nwm-diff__field">{change.field}</span>
          <div className="nwm-diff__cols">
            <div>
              <span className="nwm-diff__label">旧</span>
              <pre className="nwm-diff__before">{typeof change.before === 'string' ? change.before : JSON.stringify(change.before, null, 2)}</pre>
            </div>
            <div>
              <span className="nwm-diff__label">新</span>
              <pre className="nwm-diff__after">{typeof change.after === 'string' ? change.after : JSON.stringify(change.after, null, 2)}</pre>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function AutoSettingsFormView({
  form,
  disabled,
  busy,
  onPatch,
  onSave,
  footerNote,
}: {
  form: AutoSettingsForm
  disabled?: boolean
  busy?: boolean
  onPatch: (patch: Partial<AutoSettingsForm>) => void
  onSave: () => void
  footerNote?: string
}) {
  const controlsDisabled = disabled === true || busy === true
  return (
    <div className="nwm-auto-form nwm-auto-form--user" data-nwm-auto-form="">
      <div className="nwm-auto-row" data-nwm-auto-setting="autoRecall">
        <div className="nwm-auto-row__copy">
          <b>自动查找相关记忆</b>
          <small>回答前，AI 会在你允许的范围内查找相关记忆和资料。</small>
        </div>
        <Switch
          checked={form.autoRecall}
          onChange={(next) => onPatch({ autoRecall: next })}
          label="自动查找相关记忆"
          disabled={controlsDisabled}
        />
      </div>
      <div className="nwm-auto-row" data-nwm-auto-setting="shortNotes">
        <div className="nwm-auto-row__copy">
          <b>临时保存对话摘要</b>
          <small>对话完成后，暂存目标、结果和待办事项。到期自动失效，不会写入长期记忆。</small>
        </div>
        <Switch
          checked={form.shortNotes}
          onChange={(next) => onPatch({ shortNotes: next })}
          label="临时保存对话摘要"
          disabled={controlsDisabled}
        />
      </div>
      <div className="nwm-auto-row" data-nwm-auto-setting="autoAggregate">
        <div className="nwm-auto-row__copy">
          <b>允许把对话中的资料加入知识库收集箱</b>
          <small>开启后把待确认的对话摘要放入知识库收集箱，不复制完整对话；仍需在具体对话右侧栏开启。</small>
        </div>
        <Switch
          checked={form.autoAggregate}
          onChange={(next) => onPatch({ autoAggregate: next })}
          label="允许把对话中的资料加入知识库收集箱"
          disabled={controlsDisabled}
        />
      </div>
      <div className="nwm-auto-row">
        <div className="nwm-auto-row__copy">
          <b>摘要保留天数</b>
          <small>可设置 1 到 365 天，到期后不再使用这份摘要。</small>
        </div>
        <Input
          containerClassName="nwm-auto-days"
          type="number"
          min={1}
          max={365}
          step={1}
          inputMode="numeric"
          data-nwm-auto-setting="retentionDays"
          value={form.retentionDays}
          onChange={(event) => onPatch({ retentionDays: event.target.value })}
          disabled={controlsDisabled}
          aria-label="摘要保留天数"
        />
      </div>
      <div className="nwm-auto-form__actions">
        <Button
          variant="primary"
          size="md"
          data-nwm-action="save-auto-settings"
          onClick={onSave}
          disabled={controlsDisabled}
          loading={busy === true}
        >
          {busy ? '保存中…' : '保存自动记忆设置'}
        </Button>
        {footerNote ? <span className="nwm-muted">{footerNote}</span> : null}
      </div>
    </div>
  )
}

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
                    <Button variant="outline" size="sm" onClick={() => void refreshData(true)}>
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
                <div className="nwm-memories">
                  {/* Hook contract: data-nwm-field="search" on the SearchField input; the three
                      toolbar Select triggers emit data-nwm-field="category", data-nwm-field="scope"
                      and data-nwm-field="status". */}
                  <div className="wb-toolbar nwm-toolbar">
                    <SearchField
                      value={query}
                      onChange={setQuery}
                      placeholder="搜索标题、正文、标签或历史版本…"
                      ariaLabel="搜索记忆"
                      inputData={{ 'data-nwm-field': 'search' }}
                      className="nwm-search"
                      size="md"
                    />
                    {searching ? <span className="wb-spinner nwm-search-spinner" aria-hidden="true" /> : null}
                    {uiMode === 'developer' ? (
                      <div className="wb-filters nwm-filters">
                        <Select
                          label="分类"
                          value={categoryFilter}
                          onChange={(value) => setCategoryFilter(value as MemoryCategoryFilter)}
                          ariaLabel="按分类筛选"
                          triggerData={{ 'data-nwm-field': 'category' }}
                          options={[
                            { value: 'all', label: '全部分类' },
                            { value: 'profile', label: '关于我' },
                            { value: 'preference', label: '我的偏好' },
                            { value: 'business', label: '我的业务' },
                            { value: 'experience', label: '我的经验' },
                            { value: 'case', label: '优秀案例' },
                            { value: 'uncategorized', label: '未分类' },
                          ]}
                        />
                        <Select
                          label="范围"
                          value={scopeFilter}
                          onChange={(value) => setScopeFilter(value as any)}
                          ariaLabel="按作用域筛选"
                          triggerData={{ 'data-nwm-field': 'scope' }}
                          options={[
                            { value: 'all', label: '全部范围' },
                            { value: 'personal', label: '个人' },
                            { value: 'workspace', label: '工作区' },
                            { value: 'project', label: '项目' },
                          ]}
                        />
                        <Select
                          label="状态"
                          value={statusFilter}
                          onChange={(value) => setStatusFilter(value as any)}
                          ariaLabel="按状态筛选"
                          triggerData={{ 'data-nwm-field': 'status' }}
                          options={[
                            { value: 'active', label: '生效中' },
                            { value: 'archived', label: '已归档' },
                            { value: 'all', label: '全部' },
                          ]}
                        />
                        <InfoHelp label="作用域说明" className="nwm-scope-help">
                          <div className="wb-help__row">
                            <Chip tone="accent">个人</Chip>
                            <span>{SCOPE_HINT.personal}</span>
                          </div>
                          <div className="wb-help__row">
                            <Chip tone="ok">工作区</Chip>
                            <span>{SCOPE_HINT.workspace}</span>
                          </div>
                          <div className="wb-help__row">
                            <Chip>项目</Chip>
                            <span>{SCOPE_HINT.project}</span>
                          </div>
                          <p>会话级绑定见「自动记忆」中的绑定查询与 trace 范围。</p>
                        </InfoHelp>
                        {filtersActive || hasQuery ? (
                          <Pressable className="wb-link nwm-reset" onClick={clearSearchAndFilters}>
                            重置
                          </Pressable>
                        ) : null}
                      </div>
                    ) : hasQuery || categoryFilter !== 'all' ? (
                      <div className="wb-filters nwm-filters">
                        <Pressable className="wb-link nwm-reset" onClick={clearSearchAndFilters}>
                          重置
                        </Pressable>
                      </div>
                    ) : null}
                  </div>

                  {searchError ? (
                    <Banner tone="error" role="alert">
                      搜索失败：{searchError}
                    </Banner>
                  ) : null}

                  <div className="wb-list-head nwm-list__head">
                    <div className="wb-list-head__meta">
                      <span className="wb-count">
                        {hasQuery
                          ? searching
                            ? '搜索中…'
                            : `搜索“${query.trim()}” · ${categoryFilter === 'all' ? (searchResult?.total ?? listItems.length) : listItems.length} 条`
                          : `共 ${filteredDocuments.length} 条`}
                      </span>
                      {categoryFilter !== 'all' ? (
                        <span className="nwm-filter-chip" data-nwm-category-chip={categoryFilter}>
                          <Chip tone="accent">
                            {memoryCategoryLabel(categoryFilter)}
                            <Pressable
                              className="nwm-chip-clear"
                              onClick={() => setCategoryFilter('all')}
                              data-nwm-clear-category=""
                              aria-label="清除分类筛选"
                            >
                              <IconCloseOutlineRegular size={12} />
                            </Pressable>
                          </Chip>
                        </span>
                      ) : null}
                      {uiMode === 'developer' && scopeFilter !== 'all' ? (
                        <Chip>
                          {SCOPE_LABEL[scopeFilter] ?? scopeFilter}
                          <Pressable className="nwm-chip-clear" onClick={() => setScopeFilter('all')} aria-label="清除范围筛选">
                            <IconCloseOutlineRegular size={12} />
                          </Pressable>
                        </Chip>
                      ) : null}
                      {uiMode === 'developer' && statusFilter !== 'active' ? (
                        <Chip>
                          {statusFilter === 'archived' ? '已归档' : '全部状态'}
                          <Pressable className="nwm-chip-clear" onClick={() => setStatusFilter('active')} aria-label="清除状态筛选">
                            <IconCloseOutlineRegular size={12} />
                          </Pressable>
                        </Chip>
                      ) : null}
                      {uiMode === 'developer' && hasQuery && searchResult ? (
                        <span className="nwm-list-mode">服务端搜索 · {searchResult.mode === 'history' ? '含历史' : '当前版本'}</span>
                      ) : null}
                    </div>
                  </div>

                  {listItems.length === 0 ? (
                    <div className="nwm-workspace nwm-workspace--empty">
                      {searching && hasQuery ? (
                        <div className="nwm-empty-stage">
                          <SkeletonRows rows={4} label="正在搜索记忆…" />
                        </div>
                      ) : hasQuery ? (
                        <EmptyState
                          icon={<IconSearchOutlineRegular size={20} />}
                          title="没有匹配的记忆"
                          hint={
                            categoryFilter !== 'all'
                              ? `当前分类「${memoryCategoryLabel(categoryFilter)}」内没有匹配；可以清除分类限定或换关键词。`
                              : '换个关键词，或清除范围/状态筛选后再试。'
                          }
                          action={
                            <Button variant="outline" size="sm" onClick={clearSearchAndFilters}>
                              清除搜索与筛选
                            </Button>
                          }
                        />
                      ) : documents.length === 0 ? (
                        <EmptyState
                          icon={<IconDatabaseOutlineRegular size={20} />}
                          title="当前数据根还没有记忆条目"
                          hint="新建第一条记忆会通过现有 MyBrain 写入服务保存为正式版本。"
                          action={
                            uiMode === 'developer' ? (
                              <Button variant="primary" size="md" onClick={startCreate} icon={<IconPlusOutlineRegular size={16} />}>
                                新建第一条记忆
                              </Button>
                            ) : undefined
                          }
                        />
                      ) : categoryFilter !== 'all' ? (
                        <EmptyState
                          icon={<IconDatabaseOutlineRegular size={20} />}
                          title={`「${memoryCategoryLabel(categoryFilter)}」分类下没有条目`}
                          hint="未分类或自定义模板的记忆可以在「全部分类」找回，也可以切换分类或状态筛选。"
                          action={
                            <Button variant="primary" size="md" onClick={() => setCategoryFilter('all')}>
                              查看全部条目
                            </Button>
                          }
                        />
                      ) : (
                        <EmptyState
                          icon={<IconDatabaseOutlineRegular size={20} />}
                          title="当前筛选下没有条目"
                          hint="可以切换范围或状态筛选。"
                          action={
                            <Button variant="primary" size="md" onClick={clearFilters}>
                              清除筛选
                            </Button>
                          }
                        />
                      )}
                    </div>
                  ) : (
                    <div className={`nwm-workspace${isWide ? '' : ' nwm-workspace--narrow'}${showWorkspaceList ? '' : ' nwm-workspace--detail-only'}`}>
                      {showWorkspaceList ? (
                        <section className="nwm-list" aria-label="记忆列表">
                          <ul className="nwm-list__items">
                            {listItems.map(({ doc, snippet, matchedIn }: any) => (
                              <li key={doc.id}>
                                <Pressable
                                  className={`nwm-row ${selectedDoc?.id === doc.id ? 'is-active' : ''}`.trim()}
                                  onClick={() => selectDoc(doc.id)}
                                  data-doc-id={doc.id}
                                  aria-current={selectedDoc?.id === doc.id ? 'true' : undefined}
                                >
                                  <span className="nwm-row__top">
                                    <span className="nwm-row__title">{doc.title}</span>
                                    {uiMode === 'developer' ? <span className="nwm-row__rev">V{doc.revision}</span> : null}
                                  </span>
                                  <span className="nwm-row__badges">
                                    <Badge tone={doc.scope === 'workspace' ? 'ok' : doc.scope === 'project' ? 'neutral' : 'accent'}>
                                      {SCOPE_LABEL[doc.scope] ?? doc.scope}
                                    </Badge>
                                    {uiMode === 'developer' ? <Badge tone="muted">{templateName(doc.type)}</Badge> : null}
                                    {doc.privacy === 'private' ? <Badge tone="warn">私密</Badge> : null}
                                    {doc.status === 'archived' ? <Badge tone="warn">已归档</Badge> : null}
                                  </span>
                                  <span className="nwm-row__snippet">{snippet || '（正文为空）'}</span>
                                  <span className="nwm-row__foot">
                                    <span>{formatTime(doc.updatedAt)}</span>
                                    {uiMode === 'developer' && Array.isArray(matchedIn) && matchedIn.length > 0 ? (
                                      <span className="nwm-row__match">命中：{matchedIn.join(' / ')}</span>
                                    ) : null}
                                  </span>
                                </Pressable>
                              </li>
                            ))}
                          </ul>
                        </section>
                      ) : null}

                      {selectedDoc ? (
                        <section className="nwm-detail" aria-label="记忆详情">
                          <div className="nwm-detail__head">
                            <div className="nwm-detail__title">
                              {!isWide ? (
                                <IconButton
                                  label="返回列表"
                                  icon={<IconChevronLeftOutlineRegular size={18} />}
                                  onClick={backToList}
                                  data-nwm-secondary-back=""
                                  className="nwm-detail__back"
                                />
                              ) : null}
                              <div>
                                <p className="nwm-eyebrow">{uiMode === 'developer' ? `记忆详情 · ${selectedDoc.id}` : '记忆详情'}</p>
                                <h2>{selectedDoc.title}</h2>
                              </div>
                            </div>
                            <div className="nwm-detail__actions">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => startEdit(selectedDoc)}
                                icon={<IconEditOutlineRegular size={15} />}
                              >
                                编辑 / 改范围
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void openHistory(selectedDoc.id)}
                                disabled={historyLoading}
                                icon={<IconClockOutlineRegular size={15} />}
                              >
                                {historyLoading ? '读取历史…' : '版本历史'}
                              </Button>
                            </div>
                          </div>

                          <div className="nwm-detail__badges">
                            {uiMode === 'developer' ? <Badge tone="accent">V{selectedDoc.revision}</Badge> : null}
                            <Badge tone={selectedDoc.scope === 'workspace' ? 'ok' : selectedDoc.scope === 'project' ? 'neutral' : 'accent'}>
                              {SCOPE_LABEL[selectedDoc.scope] ?? selectedDoc.scope}
                              {selectedDoc.scope === 'project' && selectedDoc.projectId ? ` · ${selectedDoc.projectId}` : ''}
                            </Badge>
                            {uiMode === 'developer' ? <Badge tone="muted">{templateName(selectedDoc.type)}</Badge> : null}
                            <Badge tone={selectedDoc.privacy === 'private' ? 'warn' : 'muted'}>{PRIVACY_LABEL[selectedDoc.privacy] ?? selectedDoc.privacy}</Badge>
                            <Badge tone={selectedDoc.status === 'active' ? 'ok' : 'warn'}>
                              {DOC_STATUS_LABEL[selectedDoc.status] ?? selectedDoc.status}
                            </Badge>
                            {uiMode === 'developer' ? <Badge tone="muted">{AUTHORITY_LABEL[selectedDoc.authority] ?? selectedDoc.authority}</Badge> : null}
                          </div>

                          {uiMode === 'developer' ? (
                            <dl className="nwm-kv">
                              <div>
                                <dt>更新时间</dt>
                                <dd>{formatTime(selectedDoc.updatedAt)}</dd>
                              </div>
                              <div>
                                <dt>来源归属</dt>
                                <dd>{ATTRIBUTION_LABEL[selectedDoc.attribution] ?? selectedDoc.attribution}</dd>
                              </div>
                              <div>
                                <dt>有效期</dt>
                                <dd>
                                  {formatTime(selectedDoc.validFrom)} → {selectedDoc.validTo ? formatTime(selectedDoc.validTo) : '长期'}
                                </dd>
                              </div>
                              <div>
                                <dt>模板</dt>
                                <dd>
                                  {selectedDoc.templateKey} v{selectedDoc.templateVersion}
                                </dd>
                              </div>
                              {Object.keys(selectedDoc.bindings ?? {}).length > 0 ? (
                                <div className="nwm-kv__wide">
                                  <dt>绑定</dt>
                                  <dd>
                                    {Object.entries(selectedDoc.bindings)
                                      .map(([key, value]) => `${key}=${value}`)
                                      .join(' · ')}
                                  </dd>
                                </div>
                              ) : null}
                              {Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? (
                                <div className="nwm-kv__wide">
                                  <dt>标签</dt>
                                  <dd>
                                    <span className="nwm-tags">
                                      {selectedDoc.tags.map((tag: string) => (
                                        <span key={tag} className="nwm-tag">
                                          #{tag}
                                        </span>
                                      ))}
                                    </span>
                                  </dd>
                                </div>
                              ) : null}
                            </dl>
                          ) : (
                            <dl className="nwm-kv">
                              <div>
                                <dt>更新时间</dt>
                                <dd>{formatTime(selectedDoc.updatedAt)}</dd>
                              </div>
                              {Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? (
                                <div className="nwm-kv__wide">
                                  <dt>标签</dt>
                                  <dd>
                                    <span className="nwm-tags">
                                      {selectedDoc.tags.map((tag: string) => (
                                        <span key={tag} className="nwm-tag">
                                          #{tag}
                                        </span>
                                      ))}
                                    </span>
                                  </dd>
                                </div>
                              ) : null}
                            </dl>
                          )}

                          <article className="nwm-body">
                            <h3>正文</h3>
                            {selectedDoc.body ? <pre>{selectedDoc.body}</pre> : <p className="nwm-muted">（正文为空）</p>}
                          </article>

                          <div className="nwm-sources">
                            <h3>依据与来源</h3>
                            {Array.isArray(selectedDoc.sources) && selectedDoc.sources.length > 0 ? (
                              <ul>
                                {selectedDoc.sources.map((source: any, index: number) => (
                                  <li key={index}>
                                    {uiMode === 'developer' ? <Badge tone="muted">{source.kind}</Badge> : null}
                                    <span>{source.text || '（未附原话）'}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="nwm-muted">这条记忆没有附带来源原话。</p>
                            )}
                            {uiMode === 'developer' && selectedDoc.revisionNote ? (
                              <p className="nwm-status__meta">
                                本版说明：<span>{selectedDoc.revisionNote}</span>
                              </p>
                            ) : null}
                          </div>

                          {historyError ? (
                            <Banner tone="error" role="alert">
                              读取历史失败：{historyError}
                            </Banner>
                          ) : null}
                          {history && history.id === selectedDoc.id ? (
                            <div className="nwm-history">
                              <div className="nwm-history__head">
                                <h3>版本历史</h3>
                                <span className="nwm-muted">
                                  共 {history.revisions?.length ?? 0} 个版本 · 当前 V{history.currentRevision}
                                </span>
                              </div>
                              <ol>
                                {[...(history.revisions ?? [])].reverse().map((entry: any) => (
                                  <li key={entry.meta?.revision ?? entry.document?.revision}>
                                    <details>
                                      <summary>
                                        <span className="nwm-history__rev">V{entry.meta?.revision ?? entry.document?.revision}</span>
                                        <span className="nwm-history__title">{entry.meta?.title ?? entry.document?.title}</span>
                                        <span className="nwm-muted">{formatTime(entry.meta?.updatedAt ?? entry.document?.updatedAt)}</span>
                                          {uiMode === 'developer' && entry.meta?.revisionNote ? <span className="nwm-history__note">{entry.meta.revisionNote}</span> : null}
                                      </summary>
                                      <pre className="nwm-history__body">{entry.document?.body || '（正文为空）'}</pre>
                                    </details>
                                  </li>
                                ))}
                              </ol>
                            </div>
                          ) : null}
                        </section>
                      ) : null}
                    </div>
                  )}
                </div>
              ) : null}

              {tab === 'proposals' ? (
                <div className="nwm-proposals">
                  {reviewError ? (
                    <Banner tone="error" role="alert">
                      处理提案失败：{reviewError}
                    </Banner>
                  ) : null}
                  <section className="nwm-section">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">{uiMode === 'developer' ? '待确认提案' : 'AI 建议记住的内容'}</h2>
                        <p className="nwm-muted">
                          {uiMode === 'developer'
                            ? '提案只能由本人接受或拒绝；接受后才通过既有写入服务生成或更新正式记忆版本。'
                            : '你确认后，AI 才会保存或更新这条记忆。'}
                        </p>
                      </div>
                      <Badge tone={pendingProposals.length > 0 ? 'warn' : 'muted'}>{pendingProposals.length} 条待确认</Badge>
                    </div>
                    {pendingProposals.length === 0 ? (
                      <EmptyBlock
                        title={uiMode === 'developer' ? '没有待确认的提案' : '暂时没有需要确认的内容'}
                        hint={
                          uiMode === 'developer'
                            ? '现有捕获 / 复盘规则在对话或手动 review 后只会生成 pending 提案；本面板不制造假候选。'
                            : '新的建议出现后，会在这里等你确认。'
                        }
                      />
                    ) : (
                      <ul className="nwm-proposal-list">
                        {pendingProposals.map((proposal: any) => {
                          const busy = reviewBusy !== null && reviewBusy.endsWith(`:${proposal.id}`)
                          const proposed = proposal.proposed ?? {}
                          const changes: any[] = Array.isArray(proposal.diff?.changes) ? proposal.diff.changes : []
                          const isUpdate = Boolean(proposal.targetId)
                          const whyText =
                            (typeof proposal.rationale === 'string' && proposal.rationale.trim()) ||
                            (typeof proposal.sourceText === 'string' && proposal.sourceText.trim()) ||
                            `这条建议来自${proposal.sourceKind === 'manual' ? '手动记录' : proposal.sourceKind === 'document' ? '资料记录' : '对话记录'}，确认前不会写入正式记忆。`
                          return (
                            <li
                              key={proposal.id}
                              className={`nwm-proposal ${uiMode === 'user' ? 'nwm-proposal--user' : ''}`.trim()}
                              data-proposal-id={proposal.id}
                            >
                              {uiMode === 'developer' ? (
                                <>
                                  <div className="nwm-proposal__head">
                                    <div>
                                      <p className="nwm-eyebrow">提案 {proposal.id}</p>
                                      <h3>{proposed.title || '（无标题）'}</h3>
                                    </div>
                                    <div className="nwm-detail__badges">
                                      <Badge tone="warn">{PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind}</Badge>
                                      <Badge tone="neutral">{PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status}</Badge>
                                      <Badge tone="muted">来源：{proposal.sourceKind}</Badge>
                                    </div>
                                  </div>
                                  <div className="nwm-proposal__meta">
                                    <span>创建 {formatTime(proposal.createdAt)}</span>
                                    {proposal.targetId ? (
                                      <span>
                                        目标 <code>{proposal.targetId}</code>（base V{proposal.baseRevision ?? '—'}）
                                      </span>
                                    ) : (
                                      <span>新建条目</span>
                                    )}
                                    {proposed.scope ? (
                                      <span>
                                        作用域 {SCOPE_LABEL[proposed.scope] ?? proposed.scope}
                                        {proposed.scope === 'project' && proposed.projectId ? ` · ${proposed.projectId}` : ''}
                                      </span>
                                    ) : null}
                                    {proposed.privacy ? <span>隐私 {PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy}</span> : null}
                                  </div>
                                  {proposal.rationale ? <p className="nwm-proposal__rationale">{proposal.rationale}</p> : null}
                                  {proposal.sourceText ? (
                                    <blockquote className="nwm-quote">
                                      <span>来源原话</span>
                                      {proposal.sourceText}
                                    </blockquote>
                                  ) : null}
                                  {changes.length > 0 ? (
                                    <ProposalDiff changes={changes} />
                                  ) : (
                                    <div className="nwm-proposal__body">
                                      <span className="nwm-muted">提议正文</span>
                                      <pre>{proposed.body || '（正文为空）'}</pre>
                                    </div>
                                  )}
                                </>
                              ) : (
                                <>
                                  <div className="nwm-proposal__head">
                                    <h3>{proposed.title || '（无标题）'}</h3>
                                    <Badge tone="warn">{isUpdate ? '更新' : '新建'}</Badge>
                                  </div>
                                  <div className="nwm-proposal__body">
                                    <pre>{proposed.body || '（正文为空）'}</pre>
                                  </div>
                                  <div className="nwm-proposal__meta">
                                    <span>创建 {formatDayTime(proposal.createdAt)}</span>
                                    {proposed.scope ? (
                                      <span>
                                        适用范围 {SCOPE_LABEL[proposed.scope] ?? proposed.scope}
                                      </span>
                                    ) : null}
                                    {proposed.privacy ? <span>隐私 {PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy}</span> : null}
                                  </div>
                                  <details className="nwm-proposal__why">
                                    <summary>为什么建议记住这条？</summary>
                                    <div className="nwm-proposal__why-body">
                                      <p>{whyText}</p>
                                      {isUpdate && changes.length > 0 ? <ProposalDiff changes={changes} /> : null}
                                    </div>
                                  </details>
                                </>
                              )}
                              <div className="nwm-proposal__actions">
                                {conflictId === proposal.id ? (
                                  <>
                                    <span className="nwm-muted">目标已有新版本，请选择处理方式：</span>
                                    <Button
                                      variant="primary"
                                      size="md"
                                      data-nwm-action="keep-both"
                                      onClick={() => void reviewProposal(proposal, 'accept', 'keep_both')}
                                      disabled={busy}
                                    >
                                      {uiMode === 'developer' ? '保留双方（另存新记忆）' : '保留两者'}
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="md"
                                      data-nwm-action="overwrite"
                                      onClick={() => void reviewProposal(proposal, 'accept', 'overwrite')}
                                      disabled={busy}
                                    >
                                      {uiMode === 'developer' ? '覆盖当前目标' : '覆盖目标'}
                                    </Button>
                                  </>
                                ) : (
                                  <>
                                    <Button
                                      variant="primary"
                                      size="md"
                                      data-nwm-action="accept"
                                      onClick={() => void reviewProposal(proposal, 'accept')}
                                      disabled={busy}
                                    >
                                      {busy ? '处理中…' : uiMode === 'developer' ? '接受并写入正式记忆' : '确认记住'}
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="md"
                                      data-nwm-action="reject"
                                      onClick={() => void reviewProposal(proposal, 'reject')}
                                      disabled={busy}
                                    >
                                      {uiMode === 'developer' ? '拒绝' : '不保存'}
                                    </Button>
                                  </>
                                )}
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </section>

                  {uiMode === 'developer' && reviewedProposals.length > 0 ? (
                    <section className="nwm-section">
                      <div className="nwm-section-head">
                        <div>
                          <h2 className="nwm-section-title">最近已处理</h2>
                          <p className="nwm-muted">只读回执，来自 MyBrain 提案记录。</p>
                        </div>
                      </div>
                      <ul className="nwm-reviewed">
                        {reviewedProposals.map((proposal: any) => (
                          <li key={proposal.id}>
                            <Badge tone={proposal.status === 'accepted' ? 'ok' : 'muted'}>
                              {PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status}
                            </Badge>
                            <span className="nwm-reviewed__title">{proposal.proposed?.title ?? proposal.id}</span>
                            <span className="nwm-muted">
                              {PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind} · 审核于 {formatTime(proposal.reviewedAt)}
                              {proposal.status === 'accepted' && proposal.acceptedRevision ? ` · → V${proposal.acceptedRevision}` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                </div>
              ) : null}

              {tab === 'traces' ? (
                uiMode === 'developer' ? (
                <div className="nwm-traces" data-nwm-auto-traces="developer">
                  <section className="nwm-section nwm-auto-panel" data-workbench-memory-auto="">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">本轮原生自动记忆</h2>
                        <p className="nwm-muted">
                          来自当前空间的原生自动记忆状态（最近最多 10 轮）。阶段分别计数：检索命中 → 已组装 → 已实际携带 → 回答引用；只有引擎在实际请求中观察到本轮标记才升为“已实际携带”，组装不等于模型已收到。
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-nwm-action="refresh-auto"
                        onClick={() => void loadAutoOverview(true)}
                        disabled={autoLoading}
                        icon={<IconRefreshOutlineRegular size={15} />}
                      >
                        {autoLoading ? '读取中…' : '刷新自动记忆'}
                      </Button>
                    </div>
                    {autoOverview ? (
                      <div className="nwm-auto-policy" data-nwm-auto-policy="">
                        <div className="nwm-auto-policy__badges">
                          <Badge tone={autoNativeOnline ? 'ok' : 'warn'}>
                            <span data-nwm-native-status="">{autoNativeOnline ? '原生每轮注入 · 在线' : '原生每轮注入 · 未生效'}</span>
                          </Badge>
                          <Badge tone={autoPaused ? 'warn' : 'ok'}>
                            <span data-nwm-paused-state="">{autoPaused ? '当前暂停（本次不用）' : '原生链路运行中'}</span>
                          </Badge>
                          <Badge tone={autoSettings?.autoRecall === false ? 'muted' : 'ok'}>
                            自动召回设置：{autoSettings?.autoRecall === false ? '关闭' : '开启'}
                          </Badge>
                          <Badge tone={autoSettings?.shortNotes === false ? 'muted' : 'ok'}>
                            短规则摘记：{autoSettings?.shortNotes === false ? '关闭' : '开启'}
                          </Badge>
                          <Badge tone={settingsForm.autoPropose ? 'ok' : 'muted'}>
                            自动生成建议：{settingsForm.autoPropose ? '开启' : '关闭'}
                          </Badge>
                          <Badge tone={autoSettings?.autoAggregate === true ? 'accent' : 'muted'}>
                            全局允许归集：{autoSettings?.autoAggregate === true ? '开启' : '关闭（默认）'}
                          </Badge>
                          <Badge tone={autoKnowledgeAvailable ? 'ok' : 'muted'}>
                            知识库：{autoKnowledgeAvailable ? '可用' : '不可用'}
                          </Badge>
                        </div>
                        <p className="nwm-auto-muted">
                          短摘记默认保留 {autoSettings?.retentionDays ?? '—'} 天 · 预算 {autoSettings?.contextBudget ?? '—'} 字符 / 最多{' '}
                          {autoSettings?.maxRecallItems ?? '—'} 条 · 设置 rev {autoSettings?.revision ?? '—'}
                        </p>
                      </div>
                    ) : null}
                    {autoError ? (
                      <Banner
                        tone="error"
                        role="alert"
                        data-nwm-auto-error=""
                        action={
                          <Button variant="outline" size="sm" onClick={() => void loadAutoOverview(true)}>
                            重试
                          </Button>
                        }
                      >
                        读取原生自动记忆失败：{autoError}
                        {autoOverview ? '（下方为上次成功读取的数据）' : ''}
                      </Banner>
                    ) : null}
                    {autoLoading && !autoOverview ? (
                      <p className="nwm-muted" role="status" data-nwm-auto-loading="">
                        正在读取原生自动记忆…
                      </p>
                    ) : null}
                    {!autoError && autoOverview && autoTurns.length === 0 ? (
                      <div data-nwm-auto-empty="">
                        <EmptyBlock
                          title="还没有原生自动记忆轮次"
                          hint="在官方对话发送一条消息后，这里会显示该轮的真实自动记忆状态与阶段证据；若一直为空，请检查原生链路状态与自动召回设置。"
                        />
                      </div>
                    ) : null}
                    {autoTurns.length > 0 ? (
                      <>
                        <p className="nwm-muted nwm-trace-total">最近 {autoTurns.length} 轮（最新在前）</p>
                        <ul className="nwm-auto-turn-list" data-nwm-auto-turns="">
                          {autoTurns.map((turn: any, index: number) => {
                            const target = intentTurnKey !== null && intentTurnKey === turn.turnKey
                            return (
                              <li
                                key={turn.turnKey ?? index}
                                className={`nwm-auto-turn ${target ? 'is-intent-target' : ''}`.trim()}
                                data-auto-turn-key={turn.turnKey ?? ''}
                                data-nwm-auto-status={turn.status ?? ''}
                                data-nwm-auto-outcome={turn.recallOutcome ?? ''}
                                data-intent-target={target ? '' : undefined}
                              >
                                <div className="nwm-auto-turn__head">
                                  <div className="nwm-detail__badges">
                                    <Badge tone={AUTO_STATUS_TONE[turn.status] ?? 'neutral'}>
                                      <span data-nwm-turn-status="">{AUTO_STATUS_LABEL[turn.status] ?? turn.status ?? '—'}</span>
                                    </Badge>
                                    {turn.recallOutcome ? (
                                      <Badge tone={AUTO_OUTCOME_TONE[turn.recallOutcome] ?? 'neutral'}>
                                        <span data-nwm-turn-outcome="">召回 {AUTO_OUTCOME_LABEL[turn.recallOutcome] ?? turn.recallOutcome}</span>
                                      </Badge>
                                    ) : (
                                      <Badge tone="muted">尚无召回结果</Badge>
                                    )}
                                    <Badge tone="muted">{formatTime(autoTurnTimestamp(turn))}</Badge>
                                    {turn.paused === true ? <Badge tone="warn">本次暂停</Badge> : null}
                                    {turn.isSubagent === true ? <Badge tone="muted">子代理</Badge> : null}
                                    {turn.isReplay === true ? <Badge tone="muted">回放</Badge> : null}
                                    {turn.admitted === false && turn.paused !== true ? <Badge tone="muted">未纳入</Badge> : null}
                                  </div>
                                  <div className="nwm-auto-turn__ids">
                                    <span>轮次 {turn.turn ?? '—'}</span>
                                    <code>{turn.turnKey ?? '—'}</code>
                                  </div>
                                </div>
                                <AutoStageChain turn={turn} />
                                <AutoOutcomeNote turn={turn} />
                                <dl className="nwm-kv nwm-kv--compact nwm-auto-turn__facts">
                                  <div>
                                    <dt>认领时间</dt>
                                    <dd>{formatTime(turn.claimedAt ?? turn.createdAt)}</dd>
                                  </div>
                                  <div>
                                    <dt>已组装时间</dt>
                                    <dd>{formatTime(turn.assembledAt)}</dd>
                                  </div>
                                  <div>
                                    <dt>实际携带证据</dt>
                                    <dd>{formatTime(turn.carriedAt)}</dd>
                                  </div>
                                  {turn.completedReason ? (
                                    <div className="nwm-kv__wide">
                                      <dt>结束原因</dt>
                                      <dd data-nwm-reason="completed">
                                        <AutoReasonCode code={turn.completedReason} />
                                      </dd>
                                    </div>
                                  ) : null}
                                  {turn.noteId ? (
                                    <div>
                                      <dt>短摘记</dt>
                                      <dd>
                                        <code>{turn.noteId}</code>
                                      </dd>
                                    </div>
                                  ) : null}
                                </dl>
                                <AutoTurnItems turn={turn} emptyHint="本轮没有条目进入检索/组装/携带阶段。" />
                                <div className="nwm-auto-turn__aggregate" data-nwm-turn-aggregate="">
                                  <span className="nwm-auto-turn__aggregate-label">归集状态</span>
                                  <AutoAggregateLine aggregate={turn.aggregate} compact={false} />
                                </div>
                              </li>
                            )
                          })}
                        </ul>
                      </>
                    ) : null}
                  </section>

                  <section className="nwm-section" data-workbench-memory-auto-settings="">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">自动记忆设置</h2>
                        <p className="nwm-muted">
                          保存后写入当前空间引擎状态并立即刷新；更改只影响后续轮次，已发送请求不能追溯撤销。自动召回与短规则摘记默认开启，允许归集默认关闭且仍需按会话开启。
                        </p>
                      </div>
                    </div>
                    {autoError && !autoForm ? (
                      <Banner tone="error" role="alert" data-nwm-auto-settings-unavailable="">
                        自动记忆设置读取失败：{autoError}。恢复连接后才能修改。
                      </Banner>
                    ) : null}
                    <div className="nwm-auto-form">
                      <div className="nwm-auto-row" data-nwm-auto-setting="autoRecall">
                        <div className="nwm-auto-row__copy">
                          <b>自动召回</b>
                          <small>原生每轮在授权、会话绑定、时效与预算内检索并装配记忆上下文；关闭后不召回。</small>
                        </div>
                        <Switch
                          checked={settingsForm.autoRecall}
                          onChange={(next) => editAutoForm({ autoRecall: next })}
                          label="自动召回"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                      <div className="nwm-auto-row" data-nwm-auto-setting="shortNotes">
                        <div className="nwm-auto-row__copy">
                          <b>短规则摘记</b>
                          <small>仅成功完成的用户轮异步记录目标、结果、未完成项与来源；私有短期保存、可过期，不进入 MyBrain 正式库。</small>
                        </div>
                        <Switch
                          checked={settingsForm.shortNotes}
                          onChange={(next) => editAutoForm({ shortNotes: next })}
                          label="短规则摘记"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                      <div className="nwm-auto-row" data-nwm-auto-setting="autoPropose">
                        <div className="nwm-auto-row__copy">
                          <b>自动生成记忆建议</b>
                          <small>仅控制规则版自动候选提案；关闭后仍可查找已有记忆、保存临时摘要，并手动处理已有建议。</small>
                        </div>
                        <Switch
                          checked={settingsForm.autoPropose}
                          onChange={(next) => editAutoForm({ autoPropose: next })}
                          label="自动生成记忆建议"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                      <div className="nwm-auto-row" data-nwm-auto-setting="autoAggregate">
                        <div className="nwm-auto-row__copy">
                          <b>允许归集到知识库（默认关闭）</b>
                          <small>即使在此允许，仍需在会话右栏为本会话单独开启；只在 03 收集箱新增待确认引用，不写正式资料、不自动确认、不复制全聊。</small>
                        </div>
                        <Switch
                          checked={settingsForm.autoAggregate}
                          onChange={(next) => editAutoForm({ autoAggregate: next })}
                          label="允许归集到知识库"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                      <div className="nwm-auto-row">
                        <div className="nwm-auto-row__copy">
                          <b>短摘记保留天数</b>
                          <small>1–365 天；到期后自动过期，不再作为可用摘记携带。</small>
                        </div>
                        <Input
                          containerClassName="nwm-auto-days"
                          type="number"
                          min={1}
                          max={365}
                          step={1}
                          inputMode="numeric"
                          data-nwm-auto-setting="retentionDays"
                          value={settingsForm.retentionDays}
                          onChange={(event) => editAutoForm({ retentionDays: event.target.value })}
                          disabled={!autoForm || autoSaveBusy}
                          aria-label="短摘记保留天数"
                        />
                      </div>
                    </div>
                    <div className="nwm-auto-form__actions">
                      <Button
                        variant="primary"
                        size="md"
                        data-nwm-action="save-auto-settings"
                        onClick={() => void saveAutoSettings()}
                        disabled={!autoForm || autoSaveBusy}
                        loading={autoSaveBusy}
                      >
                        {autoSaveBusy ? '保存中…' : '保存自动记忆设置'}
                      </Button>
                      <span className="nwm-muted">
                        {!autoForm
                          ? autoError
                            ? '设置尚未读取，暂不能保存。'
                            : '正在读取自动记忆设置…'
                          : '允许归集默认关闭；会话级开关在右栏「归集到知识库（本会话）」。'}
                      </span>
                    </div>
                    {autoSaveError ? (
                      <Banner tone="error" role="alert" data-nwm-auto-settings-error="">
                        保存自动记忆设置失败：{autoSaveError}
                      </Banner>
                    ) : null}
                    {autoNotice ? (
                      <Banner tone="ok" role="status" data-nwm-auto-settings-notice="">
                        {autoNotice}
                      </Banner>
                    ) : null}
                  </section>

                  <section className="nwm-section">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">召回 traces · 只读审计</h2>
                        <p className="nwm-muted">
                          旧引擎历史召回记录只读保留，作为历史审计；它不等同于上方原生自动记忆的本轮真实阶段证据。只有真正拼入运行输入的记忆才记为“已提供”，预览不算提供。
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void loadTraces()}
                        disabled={traceLoading}
                        icon={<IconRefreshOutlineRegular size={15} />}
                      >
                        {traceLoading ? '读取中…' : '刷新记录'}
                      </Button>
                    </div>
                    {traceError ? (
                      <Banner tone="error" role="alert">
                        读取召回记录失败：{traceError}
                      </Banner>
                    ) : null}
                    {traceData && traceData.traces.length === 0 ? (
                      <EmptyBlock
                        title="还没有召回记录"
                        hint="该只读列表来自旧引擎历史审计记录，为空是正常状态；官方对话的本轮真实证据请看上方「本轮原生自动记忆」。"
                      />
                    ) : null}
                    {traceData && traceData.traces.length > 0 ? (
                      <>
                        <p className="nwm-muted nwm-trace-total">
                          显示最近 {traceData.traces.length} 条 / 共 {traceData.total} 条
                        </p>
                        <ul className="nwm-trace-list">
                          {traceData.traces.map((trace: any) => (
                            <li
                              key={trace.traceId}
                              className={`nwm-trace ${intentTraceId === trace.traceId ? 'is-intent-target' : ''}`.trim()}
                              data-trace-id={trace.traceId}
                              data-intent-target={intentTraceId === trace.traceId ? '' : undefined}
                            >
                              <div className="nwm-trace__head">
                                <div className="nwm-detail__badges">
                                  <Badge tone={OUTCOME_TONE[trace.outcome] ?? 'neutral'}>{OUTCOME_LABEL[trace.outcome] ?? trace.outcome}</Badge>
                                  <Badge tone="muted">{formatTime(trace.createdAt)}</Badge>
                                  <Badge tone="muted">{formatChars(trace.usedChars ?? 0, trace.budgetChars ?? 0)}</Badge>
                                  {trace.truncated ? <Badge tone="warn">已截断</Badge> : null}
                                </div>
                                <code className="nwm-trace__id">{trace.traceId}</code>
                              </div>
                              <dl className="nwm-kv nwm-kv--compact">
                                <div>
                                  <dt>会话</dt>
                                  <dd>
                                    {trace.conversationId ? (
                                      <Pressable className="wb-link nwm-mono" onClick={() => setBindingConvId(trace.conversationId)}>
                                        {trace.conversationId}
                                      </Pressable>
                                    ) : (
                                      '—'
                                    )}
                                  </dd>
                                </div>
                                <div>
                                  <dt>运行</dt>
                                  <dd>{trace.runId ?? '—'}</dd>
                                </div>
                                <div className="nwm-kv__wide">
                                  <dt>命中范围</dt>
                                  <dd>
                                    {[
                                      trace.scope?.projectId ? `project=${trace.scope.projectId}` : null,
                                      trace.scope?.personaId ? `persona=${trace.scope.personaId}` : null,
                                      trace.scope?.productId ? `product=${trace.scope.productId}` : null,
                                      trace.scope?.channel ? `channel=${trace.scope.channel}` : null,
                                    ]
                                      .filter(Boolean)
                                      .join(' · ') || '通用（无绑定）'}
                                  </dd>
                                </div>
                                {trace.errorCode ? (
                                  <div className="nwm-kv__wide">
                                    <dt>错误码</dt>
                                    <dd>
                                      <code>{trace.errorCode}</code>
                                    </dd>
                                  </div>
                                ) : null}
                              </dl>
                              {Array.isArray(trace.items) && trace.items.length > 0 ? (
                                <ul className="nwm-trace-items">
                                  {trace.items.map((item: any) => (
                                    <li key={`${item.id}@${item.revision}`}>
                                      <Badge tone="ok">
                                        {item.title} · V{item.revision}
                                      </Badge>
                                      <span className="nwm-muted">
                                        {item.chars} 字符{item.truncated ? '（截断）' : ''}
                                      </span>
                                      {Array.isArray(item.reasons) && item.reasons.length > 0 ? (
                                        <span className="nwm-trace-reasons">依据：{item.reasons.join('；')}</span>
                                      ) : null}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="nwm-muted nwm-trace-empty">本轮 trace 没有实际提供的条目。</p>
                              )}
                              {Array.isArray(trace.referencedIds) && trace.referencedIds.length > 0 ? (
                                <p className="nwm-status__meta">回复中明确引用：{trace.referencedIds.join('、')}</p>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                  </section>

                  <section className="nwm-section">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">会话作用域绑定 · 只读查询</h2>
                        <p className="nwm-muted">按会话 ID 读取 Memory Engine 保存的绑定范围（人设 / 产品 / 渠道 / 项目）；本面板不在此处写入绑定。</p>
                      </div>
                    </div>
                    <div className="nwm-binding-form">
                      <Input
                        containerClassName="nwm-binding-input"
                        data-nwm-field="binding-conversation"
                        value={bindingConvId}
                        onChange={(event) => setBindingConvId(event.target.value)}
                        placeholder="输入会话 ID，或点击上方 trace 中的会话"
                        aria-label="会话 ID"
                        spellCheck={false}
                      />
                      <Button variant="outline" size="sm" data-nwm-action="lookup-binding" onClick={() => void lookupBinding()} disabled={bindingLoading}>
                        {bindingLoading ? '查询中…' : '查询绑定'}
                      </Button>
                    </div>
                    {bindingError ? (
                      <Banner tone="error" role="alert">
                        {bindingError}
                      </Banner>
                    ) : null}
                    {bindingResult ? (
                      <dl className="nwm-kv nwm-kv--compact">
                        <div>
                          <dt>绑定版本</dt>
                          <dd>rev {bindingResult.revision}</dd>
                        </div>
                        <div>
                          <dt>更新时间</dt>
                          <dd>{formatTime(bindingResult.updatedAt)}</dd>
                        </div>
                        <div className="nwm-kv__wide">
                          <dt>范围</dt>
                          <dd>
                            {[
                              bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
                              bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
                              bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
                              bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || '通用（未绑定任何范围）'}
                          </dd>
                        </div>
                      </dl>
                    ) : null}
                  </section>
                </div>
                ) : (
                  <div className="nwm-traces nwm-traces--user" data-nwm-auto-traces="user">
                    <section className="nwm-auto-intro" data-workbench-memory-auto="" data-nwm-auto-policy="">
                      <div className="nwm-auto-intro__copy">
                        <h2 className="nwm-section-title">自动记忆</h2>
                        <p className="nwm-muted">
                          {settingsForm.autoPropose
                            ? 'AI 会从对话中整理出值得记住的内容，等你确认后再保存。'
                            : '已暂停生成新的记忆建议。之前保存的记忆和待确认建议都会保留。'}
                        </p>
                      </div>
                      <div className="nwm-auto-intro__control">
                        <span className="nwm-auto-intro__state" aria-live="polite">
                          {settingsForm.autoPropose ? '已开启' : '已关闭'}
                        </span>
                        <Switch
                          checked={settingsForm.autoPropose}
                          onChange={(next) => void toggleAutoMemory(next)}
                          label="自动记忆"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                    </section>

                    {autoError && !autoForm ? (
                      <Banner tone="error" role="alert" data-nwm-auto-settings-unavailable="">
                        自动记忆状态读取失败：{autoError}。恢复连接后才能修改。
                      </Banner>
                    ) : null}
                    {autoError && autoForm ? (
                      <Banner tone="error" role="alert" data-nwm-auto-error="">
                        读取自动记忆失败：{autoError}（下方为上次成功读取的数据）
                      </Banner>
                    ) : null}
                    {autoSaveError ? (
                      <Banner tone="error" role="alert" data-nwm-auto-settings-error="">
                        保存自动记忆设置失败：{autoSaveError}
                      </Banner>
                    ) : null}
                    {autoNotice ? (
                      <Banner tone="ok" role="status" data-nwm-auto-settings-notice="">
                        {autoNotice}
                      </Banner>
                    ) : null}

                    <section className="nwm-section" data-nwm-learning="">
                      <div className="nwm-section-head nwm-learning-head">
                        <h2 className="nwm-section-title">最近学习动态</h2>
                        {pendingProposals.length > 0 ? (
                          <Pressable className="wb-link" data-nwm-stat="pending" onClick={openPendingProposals}>
                            去确认 {pendingProposals.length} 条建议 ›
                          </Pressable>
                        ) : null}
                      </div>
                      {autoLoading && !autoOverview ? (
                        <p className="nwm-muted" role="status" data-nwm-auto-loading="">
                          正在读取最近的自动记忆…
                        </p>
                      ) : learningActivities.length > 0 ? (
                        <ul className="nwm-event-list" data-nwm-learning-activities="">
                          {learningActivities.slice(0, 15).map((activity) => (
                            <li
                              key={activity.proposalId}
                              className="nwm-event-row nwm-learning-row"
                              data-nwm-learning-activity={activity.proposalId}
                              data-nwm-learning-state={activity.state}
                            >
                              <time className="nwm-event-row__time">{formatDayTime(activity.activityAt)}</time>
                              <span className="nwm-event-row__copy">
                                <b>{activity.body || activity.title}</b>
                                <small>{activity.sourceLabel}</small>
                              </span>
                              <Badge tone={activity.state === 'accepted' ? 'ok' : activity.state === 'rejected' ? 'muted' : 'warn'}>
                                {activity.state === 'accepted' ? '已记住' : activity.state === 'rejected' ? '未保存' : '待确认'}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      ) : !autoError ? (
                        <EmptyBlock
                          title="还没有新的学习动态"
                          hint="在对话里聊一会儿，AI 整理出值得记住的内容后会显示在这里。"
                        />
                      ) : null}
                    </section>

                    <section className="nwm-section" data-nwm-usage="">
                      <div className="nwm-section-head nwm-usage-head">
                        <h2 className="nwm-section-title">记忆使用记录</h2>
                      </div>
                      {autoTurns.length > 0 ? (
                        <ul className="nwm-event-list" data-nwm-user-usage="">
                          {autoTurns.map((turn: any, index: number) => {
                            const turnKey = typeof turn.turnKey === 'string' && turn.turnKey ? turn.turnKey : `turn-${index}`
                            const itemTitles = turnItemTitles(turn)
                            const isOpen = expandedTurnKeys.has(turnKey)
                            const detailId = `nwm-turn-detail-${index}`
                            return (
                              <li
                                key={turnKey}
                                className="nwm-event-row nwm-usage-row-wrap"
                                data-auto-turn-key={typeof turn.turnKey === 'string' ? turn.turnKey : ''}
                                data-nwm-auto-turn-key={typeof turn.turnKey === 'string' ? turn.turnKey : ''}
                                data-intent-target={intentTurnKey !== null && intentTurnKey === turn.turnKey ? '' : undefined}
                              >
                                <div className="nwm-usage-row">
                                  <time className="nwm-event-row__time">{formatDayTime(autoTurnTimestamp(turn))}</time>
                                  <span className="nwm-event-row__copy">
                                    <b>{buildTurnUsageSummary(turn)}</b>
                                    {itemTitles.length > 0 ? <small>{itemTitles.slice(0, 3).join('、')}</small> : null}
                                  </span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="nwm-turn-detail-toggle"
                                    aria-expanded={isOpen}
                                    aria-controls={detailId}
                                    onClick={() =>
                                      setExpandedTurnKeys((current) => {
                                        const next = new Set(current)
                                        if (next.has(turnKey)) next.delete(turnKey)
                                        else next.add(turnKey)
                                        return next
                                      })
                                    }
                                  >
                                    {isOpen ? '收起' : '详情'}
                                  </Button>
                                </div>
                                {isOpen ? (
                                  <div id={detailId} className="nwm-turn-detail" data-nwm-turn-detail="">
                                    <AutoOutcomeNote turn={turn} />
                                    <ul className="nwm-turn-evidence">
                                      {buildTurnUsageEvidence(turn).map((line) => (
                                        <li key={line}>{line}</li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : null}
                              </li>
                            )
                          })}
                        </ul>
                      ) : !autoLoading && autoOverview ? (
                        <EmptyBlock
                          title="还没有使用记录"
                          hint="发送一条对话后，这里会显示自动记忆的使用情况。"
                        />
                      ) : null}
                    </section>

                    <details className="nwm-fold" data-nwm-advanced="">
                      <summary>高级设置</summary>
                      <section className="nwm-auto-settings" data-workbench-memory-auto-settings="">
                        <div className="nwm-section-head">
                          <div>
                            <h2 className="nwm-section-title">自动记忆设置</h2>
                            <p className="nwm-muted">这些设置只影响之后的对话，不会删除已经保存的记忆。</p>
                          </div>
                        </div>
                        <AutoSettingsFormView
                          form={settingsForm}
                          disabled={!autoForm}
                          busy={autoSaveBusy}
                          onPatch={editAutoForm}
                          onSave={() => void saveAutoSettings()}
                          footerNote={
                            !autoForm
                              ? autoError
                                ? '设置尚未读取，暂不能保存。'
                                : '正在读取自动记忆设置…'
                              : '如需收集资料，请在对话右侧打开「归集到知识库（本会话）」。'
                          }
                        />
                      </section>
                    </details>
                  </div>
                )
              ) : null}

              {tab === 'settings' ? (
                <div className={`nwm-settings nwm-settings--${uiMode}`}>
                  {uiMode === 'developer' ? (
                    <UiModeSwitch
                      mode={uiMode}
                      onChange={setUiMode}
                      pluginLabel="记忆"
                      idPrefix="nwm"
                      scopeNote="全工作台共用这一显示偏好：只改变界面显示，不会修改或上传任何记忆数据。"
                    />
                  ) : null}
                  {uiMode === 'developer' ? (
                    <>
                  <div className="nwm-section-head">
                    <div>
                      <div className="nwm-title-row">
                        <h2 className="nwm-section-title">数据根</h2>
                        <InfoHelp label="如实说明">
                          <p>
                            官方对话的原生每轮自动记忆已由本插件接入：本面板真实直连 MyBrain、No996 Memory Engine 与原生自动记忆状态，可读可写正式库；右栏的“本轮原生自动记忆”分别展示检索命中、已组装、已实际携带与回答引用，不把组装当成实际携带。
                          </p>
                          <p>
                            规则短摘记仅私有短期保存、不写正式库；归集到知识库默认关闭且仍需按会话开启，只进 03 收集箱待确认。跨 HOME 全局共享未启用，本插件不读取其他 HOME 的 MyBrain。
                          </p>
                        </InfoHelp>
                      </div>
                      <p className="nwm-muted">连接位置、引擎状态与写入边界；停用或卸载插件不会删除已有数据。</p>
                    </div>
                  </div>

                  <section className="nwm-status" aria-label="当前数据根与引擎状态">
                    <div
                      className="nwm-status__card nwm-status__card--root"
                      data-nwm-root-source={meta?.rootSource ?? undefined}
                      data-nwm-root-locked={meta?.rootLocked === true ? '' : undefined}
                    >
                      <div className="nwm-status__head">
                        <span className="nwm-status__label">当前数据根</span>
                        {meta?.rootLocked === true ? (
                          <Badge tone="muted">只读 · Host 配置锁定</Badge>
                        ) : (
                          <Badge tone="ok">已连接</Badge>
                        )}
                      </div>
                      <code className="nwm-path">{meta?.dataRoot}</code>
                      <p className="nwm-status__meta">
                        {ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? '—'} · 正式库身份{' '}
                        <code>{meta?.principalId}</code>
                      </p>
                      {meta?.rootLocked === true ? (
                        <p className="nwm-status__meta" data-nwm-root-locked-note="">
                          数据根由 Host 配置行或环境变量指定，面板只读展示来源，不能在界面中修改。
                        </p>
                      ) : meta?.rootLocked === false ? (
                        <div className="nwm-status__actions">
                          <Button
                            variant="outline"
                            size="sm"
                            data-nwm-action="edit-config"
                            onClick={() => {
                              setConfigError(null)
                              setShowSetup((value) => !value)
                            }}
                            disabled={configBusy || meta?.settingsEditable === false}
                          >
                            {showSetup ? '收起数据根设置' : '修改数据根…'}
                          </Button>
                          {meta?.settingsEditable === false ? (
                            <span className="nwm-muted">设置存储不可用（需显式 DSH_HOME 或 NO996_MEMORY_SETTINGS_DIR）</span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="nwm-status__card">
                      <div className="nwm-status__head">
                        <span className="nwm-status__label">MyBrain 正式库</span>
                        <Badge tone={brainStatus?.state === 'ready' ? 'ok' : 'warn'}>
                          {ENGINE_STATE_LABEL[brainStatus?.state] ?? brainStatus?.state ?? '—'}
                        </Badge>
                      </div>
                      <div className="nwm-stats">
                        <span>
                          <b>{brainStatus?.counts?.activeDocuments ?? '—'}</b> 生效
                        </span>
                        <span>
                          <b>{brainStatus?.counts?.archivedDocuments ?? 0}</b> 归档
                        </span>
                        <span>
                          <b>{brainStatus?.counts?.pendingProposals ?? pendingProposals.length}</b> 待确认
                        </span>
                        <span>
                          <b>{brainStatus?.counts?.revisions ?? '—'}</b> 修订
                        </span>
                      </div>
                      <p className="nwm-status__meta">
                        快照 rev {brainStatus?.snapshotRevision ?? '—'} · 索引 {brainStatus?.engine?.indexState ?? '—'} · 搜索{' '}
                        {brainStatus?.engine?.searchBackend === 'sqlite-fts5' ? 'SQLite FTS5' : '进程内扫描'}
                      </p>
                    </div>

                    <div className="nwm-status__card">
                      <div className="nwm-status__head">
                        <span className="nwm-status__label">No996 Memory Engine</span>
                        <Badge tone={autoEngineState === 'ready' ? 'ok' : autoEngineState ? 'warn' : 'muted'}>
                          {ENGINE_STATE_LABEL[autoEngineState] ?? autoEngineState ?? '读取中'}
                        </Badge>
                      </div>
                      <div className="nwm-pills">
                        <Badge tone={autoOverview ? (autoNativeOnline ? 'ok' : 'warn') : 'muted'}>
                          <span data-nwm-panel-native-status={autoOverview ? (autoNativeOnline ? 'online' : 'offline') : 'unknown'}>
                            {autoOverview
                              ? autoNativeOnline
                                ? '原生每轮注入 · 在线'
                                : '原生每轮注入 · 未生效'
                              : '原生自动记忆 · 读取中'}
                          </span>
                        </Badge>
                        <Badge tone={autoOverview ? (autoRecallOn ? 'ok' : 'muted') : 'muted'}>
                          {autoOverview
                            ? autoRecallOn
                              ? '自动召回 · 已开启'
                              : '自动召回 · 长期关闭'
                            : '自动召回 · 等待状态'}
                        </Badge>
                      </div>
                      <p className="nwm-status__meta">
                        原生自动记忆 v{autoEngineVersion} · 设置 rev {autoSettingsRev ?? '—'} · 自动召回 {autoRecallOn ? '开' : '关'} ·
                        短规则摘记 {autoOverview?.settings ? (autoSettings?.shortNotes === false ? '关' : '开') : '—'} · 自动建议{' '}
                        {settingsForm.autoPropose ? '开' : '关'} · 预算{' '}
                        {autoRecallBudget ?? '—'} 字符 / {autoRecallItems ?? '—'} 条
                      </p>
                    </div>
                  </section>

                  <section className="nwm-section" data-nwm-settings-binding="">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">会话绑定 · 只读查询</h2>
                        <p className="nwm-muted">按会话 ID 读取 Memory Engine 保存的绑定范围（人设 / 产品 / 渠道 / 项目）；本面板不在此处写入绑定。</p>
                      </div>
                    </div>
                    <div className="nwm-binding-form">
                      <Input
                        containerClassName="nwm-binding-input"
                        data-nwm-field="binding-conversation"
                        value={bindingConvId}
                        onChange={(event) => setBindingConvId(event.target.value)}
                        placeholder="输入会话 ID"
                        aria-label="会话 ID"
                        spellCheck={false}
                      />
                      <Button variant="outline" size="sm" data-nwm-action="lookup-binding" onClick={() => void lookupBinding()} disabled={bindingLoading}>
                        {bindingLoading ? '查询中…' : '查询绑定'}
                      </Button>
                    </div>
                    {bindingError ? (
                      <Banner tone="error" role="alert">
                        {bindingError}
                      </Banner>
                    ) : null}
                    {bindingResult ? (
                      <dl className="nwm-kv nwm-kv--compact">
                        <div>
                          <dt>绑定版本</dt>
                          <dd>rev {bindingResult.revision}</dd>
                        </div>
                        <div>
                          <dt>更新时间</dt>
                          <dd>{formatTime(bindingResult.updatedAt)}</dd>
                        </div>
                        <div className="nwm-kv__wide">
                          <dt>范围</dt>
                          <dd>
                            {[
                              bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
                              bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
                              bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
                              bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || '通用（未绑定任何范围）'}
                          </dd>
                        </div>
                      </dl>
                    ) : null}
                  </section>

                  {showSetup && meta?.rootLocked === false ? (
                    <SetupView
                      meta={meta}
                      busy={configBusy}
                      error={configError}
                      onSave={(value) => void submitConfig(value)}
                      onCancel={closeSetup}
                    />
                  ) : null}
                    </>
                  ) : (
                    <section className="nwm-section nwm-settings-simple" data-nwm-settings-simple="" data-workbench-memory-auto-settings="">
                      <div className="nwm-section-head">
                        <div>
                          <h2 className="nwm-section-title">自动记忆设置</h2>
                          <p className="nwm-muted">保存后只影响之后的对话，已保存的记忆不会被删除。</p>
                        </div>
                      </div>
                      {autoError && !autoForm ? (
                        <Banner tone="error" role="alert" data-nwm-auto-settings-unavailable="">
                          自动记忆状态读取失败：{autoError}。恢复连接后才能修改。
                        </Banner>
                      ) : null}
                      {autoSaveError ? (
                        <Banner tone="error" role="alert" data-nwm-auto-settings-error="">
                          保存自动记忆设置失败：{autoSaveError}
                        </Banner>
                      ) : null}
                      {autoNotice ? (
                        <Banner tone="ok" role="status" data-nwm-auto-settings-notice="">
                          {autoNotice}
                        </Banner>
                      ) : null}
                      <AutoSettingsFormView
                        form={settingsForm}
                        disabled={!autoForm}
                        busy={autoSaveBusy}
                        onPatch={editAutoForm}
                        onSave={() => void saveAutoSettings()}
                        footerNote={
                          !autoForm
                            ? autoError
                              ? '设置尚未读取，暂不能保存。'
                              : '正在读取自动记忆设置…'
                            : '如需收集资料，请在对话右侧打开「归集到知识库（本会话）」。'
                        }
                      />
                      <details className="nwm-fold nwm-mode-fold" data-nwm-mode-settings="">
                        <summary>显示模式</summary>
                        <UiModeSwitch
                          mode={uiMode}
                          onChange={setUiMode}
                          pluginLabel="记忆"
                          idPrefix="nwm"
                          scopeNote="全工作台共用这一显示偏好：只改变界面显示，不会修改或上传任何记忆数据。"
                        />
                      </details>
                    </section>
                  )}
                </div>
              ) : null}
            </>
          )}
        </PageBody>
      </div>

      {editor ? (
        <SideSheet
          open
          onClose={() => {
            if (saving) return
            setEditor(null)
            setEditorError(null)
          }}
          title={editor.mode === 'create' ? '新建记忆' : '编辑记忆'}
          width={520}
          data={{ 'data-nwm-sheet': 'editor' }}
          footer={
            <>
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  if (saving) return
                  setEditor(null)
                  setEditorError(null)
                }}
                disabled={saving}
              >
                取消
              </Button>
              <Button
                variant="primary"
                size="md"
                data-nwm-action="save-document"
                onClick={() => void saveEditor()}
                loading={saving}
              >
                {saving ? '保存中…' : editor.mode === 'create' ? '保存记忆' : '保存新版本'}
              </Button>
            </>
          }
        >
          {editorError ? (
            <Banner tone="error" role="alert" data-nwm-editor-error="">
              {editorError}
            </Banner>
          ) : null}
          <div className="wb-form nwm-sheet-form">
            {editor.mode === 'create' ? (
              <Select
                variant="field"
                label="分类"
                value={editor.type}
                onChange={(value) => setEditor({ ...editor, type: value })}
                ariaLabel="分类"
                triggerData={{ 'data-nwm-field': 'category' }}
                options={(templates.length > 0 ? templates : [{ key: 'blank', name: '空白' }]).map((tpl: any) => ({
                  value: tpl.key,
                  label: tpl.name,
                }))}
              />
            ) : (
              <Input label="分类" value={templateName(editor.type)} readOnly aria-readonly="true" />
            )}
            <Input
              label="标题 *"
              data-nwm-field="title"
              value={editor.title}
              maxLength={200}
              placeholder="一句话说明这条记忆"
              onChange={(event) => setEditor({ ...editor, title: event.target.value })}
            />
            <TextArea
              label="正文"
              data-nwm-field="body"
              rows={7}
              value={editor.body}
              placeholder="记忆内容；请只写入本人确认的事实、偏好或经验。"
              onChange={(event) => setEditor({ ...editor, body: event.target.value })}
            />
            <div className="wb-form-row">
              <Select
                variant="field"
                label="作用域"
                value={editor.scope}
                onChange={(value) => setEditor({ ...editor, scope: value as EditorState['scope'] })}
                ariaLabel="作用域"
                triggerData={{ 'data-nwm-field': 'scope' }}
                options={[
                  { value: 'personal', label: '个人' },
                  { value: 'workspace', label: '工作区' },
                  { value: 'project', label: '项目' },
                ]}
              />
              <Select
                variant="field"
                label="隐私级别"
                value={editor.privacy}
                onChange={(value) => setEditor({ ...editor, privacy: value as EditorState['privacy'] })}
                ariaLabel="隐私级别"
                triggerData={{ 'data-nwm-field': 'privacy' }}
                options={[
                  { value: 'private', label: '私密（不参与召回）' },
                  { value: 'internal', label: '工作台内部' },
                  { value: 'public', label: '可引用外发' },
                ]}
              />
            </div>
            <Input
              label={`项目 ID${editor.scope === 'project' ? ' *' : '（仅项目范围可填）'}`}
              data-nwm-field="projectId"
              value={editor.projectId}
              disabled={editor.scope !== 'project'}
              placeholder="例如 project_xxx"
              onChange={(event) => setEditor({ ...editor, projectId: event.target.value })}
            />
            <Input
              label="标签（逗号分隔）"
              data-nwm-field="tags"
              value={editor.tags}
              placeholder="例如 写作偏好, 朋友圈"
              onChange={(event) => setEditor({ ...editor, tags: event.target.value })}
            />
            <Input
              label="修订说明"
              data-nwm-field="revisionNote"
              value={editor.revisionNote}
              maxLength={1000}
              placeholder={editor.mode === 'create' ? '可选' : '可选：这次修改了什么'}
              onChange={(event) => setEditor({ ...editor, revisionNote: event.target.value })}
            />
            {uiMode === 'developer' ? (
              <p className="nwm-muted nwm-form-note">
                {editor.mode === 'edit'
                  ? `基于 V${editor.expectedRevision} 乐观并发保存；冲突会被原有服务拒绝。`
                  : '通过 POST /brain/document/save 写入唯一正式库。'}
              </p>
            ) : null}
          </div>
        </SideSheet>
      ) : null}
    </PageShell>
  )
}

/* -------------------- conversation session panel summary ------------------ */

/* ----------------------- session memory activity store ------------------- */

const LOADING_MEMORY_SESSION_STATE: MemorySessionState = {
  meta: null,
  phase: 'loading',
  error: null,
  auto: null,
  autoError: null,
  binding: null,
  bindingUnavailable: false,
  bindingError: null,
  traces: [],
  traceTotal: 0,
  traceError: null,
  pendingCount: null,
  snapshotError: null,
  pauseBusy: false,
  pauseError: null,
  aggregateBusy: false,
  aggregateError: null,
  restoreBusy: null,
  restoreError: null,
}

const memorySessionEntries = new Map<string, MemorySessionEntry>()

function updateMemorySessionEntry(entry: MemorySessionEntry, patch: Partial<MemorySessionState>): void {
  if (!entry.alive) return
  entry.state = { ...entry.state, ...patch }
  for (const listener of [...entry.listeners]) {
    try {
      listener()
    } catch {
      // A stale listener must never break the store or another subscriber.
    }
  }
}

function createMemorySessionEntry(sessionId: string): MemorySessionEntry {
  return {
    sessionId,
    state: LOADING_MEMORY_SESSION_STATE,
    listeners: new Set(),
    refs: 0,
    autoReq: 0,
    secondaryReq: 0,
    autoInFlight: false,
    secondaryInFlight: false,
    ticks: 0,
    alive: false,
    timer: null,
    offSignal: null,
  }
}

async function loadMemorySessionAuto(entry: MemorySessionEntry): Promise<void> {
  if (!entry.alive) return
  const req = ++entry.autoReq
  const current = () => entry.alive && req === entry.autoReq
  try {
    const info = await api('/meta')
    if (!current()) return
    if (!info?.configured) {
      updateMemorySessionEntry(entry, { meta: info ?? null, error: null, auto: null, autoError: null, phase: 'unconfigured' })
      return
    }
    if (!entry.sessionId) {
      updateMemorySessionEntry(entry, { meta: info, error: null, auto: null, autoError: '缺少当前会话 ID，无法读取本会话自动记忆。', phase: 'ready' })
      return
    }
    try {
      const overview = await fetchAutoOverview(entry.sessionId)
      if (!current()) return
      updateMemorySessionEntry(entry, {
        meta: info,
        error: null,
        auto: overview ?? null,
        autoError: null,
        phase: overview?.configured === false ? 'unconfigured' : 'ready',
      })
    } catch (err) {
      if (!current()) return
      updateMemorySessionEntry(entry, { meta: info, error: null, autoError: describeError(err), phase: 'ready' })
    }
  } catch (err) {
    if (!current()) return
    updateMemorySessionEntry(entry, { error: describeError(err), phase: 'error' })
  }
}

async function loadMemorySessionSecondary(entry: MemorySessionEntry): Promise<void> {
  if (!entry.alive) return
  const req = ++entry.secondaryReq
  const current = () => entry.alive && req === entry.secondaryReq
  const bindable = isBindableSessionId(entry.sessionId)
  const patch: Partial<MemorySessionState> = { bindingUnavailable: !bindable }
  if (!bindable) {
    patch.binding = null
    patch.bindingError = null
    patch.traces = []
    patch.traceTotal = 0
    patch.traceError = null
  }
  updateMemorySessionEntry(entry, patch)
  const tasks: Promise<void>[] = []
  tasks.push(
    api('/brain/snapshot', { method: 'POST', body: {} })
      .then((snap) => {
        if (!current()) return
        const proposals = Array.isArray(snap?.proposals) ? snap.proposals : []
        updateMemorySessionEntry(entry, {
          pendingCount: proposals.filter((proposal: any) => proposal.status === 'pending').length,
          snapshotError: null,
        })
      })
      .catch((err) => {
        if (!current()) return
        updateMemorySessionEntry(entry, { pendingCount: null, snapshotError: describeError(err) })
      }),
  )
  if (bindable) {
    tasks.push(
      api('/engine/binding/get', { method: 'POST', body: { conversationId: entry.sessionId } })
        .then((result) => {
          if (!current()) return
          updateMemorySessionEntry(entry, { binding: result?.binding ?? null, bindingError: null })
        })
        .catch((err) => {
          if (!current()) return
          updateMemorySessionEntry(entry, { binding: null, bindingError: describeError(err) })
        }),
    )
    tasks.push(
      api('/engine/traces', { method: 'POST', body: { conversationId: entry.sessionId, limit: 5 } })
        .then((result) => {
          if (!current()) return
          updateMemorySessionEntry(entry, {
            traces: Array.isArray(result?.traces) ? result.traces : [],
            traceTotal: Number(result?.total ?? 0),
            traceError: null,
          })
        })
        .catch((err) => {
          if (!current()) return
          updateMemorySessionEntry(entry, { traces: [], traceTotal: 0, traceError: describeError(err) })
        }),
    )
  }
  await Promise.all(tasks)
}

function runMemorySessionAuto(entry: MemorySessionEntry): void {
  if (!entry.alive || entry.autoInFlight) return
  entry.autoInFlight = true
  void loadMemorySessionAuto(entry).finally(() => {
    entry.autoInFlight = false
  })
}

function runMemorySessionSecondary(entry: MemorySessionEntry): void {
  if (!entry.alive || entry.secondaryInFlight) return
  entry.secondaryInFlight = true
  void loadMemorySessionSecondary(entry).finally(() => {
    entry.secondaryInFlight = false
  })
}

function startMemorySessionEntry(entry: MemorySessionEntry): void {
  entry.alive = true
  entry.ticks = 0
  entry.offSignal = subscribeAutoSignal((signal) => {
    if (!entry.alive || signal.sessionId !== entry.sessionId) return
    const auto = entry.state.auto
    if (!auto) return
    if (typeof signal.paused === 'boolean' && typeof signal.aggregateEnabled === 'boolean') {
      updateMemorySessionEntry(entry, { auto: { ...auto, paused: signal.paused, aggregateEnabled: signal.aggregateEnabled } })
    } else if (typeof signal.paused === 'boolean') {
      updateMemorySessionEntry(entry, { auto: { ...auto, paused: signal.paused } })
    } else if (typeof signal.aggregateEnabled === 'boolean') {
      updateMemorySessionEntry(entry, { auto: { ...auto, aggregateEnabled: signal.aggregateEnabled } })
    }
  })
  runMemorySessionAuto(entry)
  runMemorySessionSecondary(entry)
  entry.timer = setInterval(() => {
    if (!entry.alive) return
    entry.ticks += 1
    const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
    if (hidden && entry.ticks % 5 !== 0) return
    runMemorySessionAuto(entry)
    if (!hidden && entry.ticks % 8 === 0) runMemorySessionSecondary(entry)
  }, 2_000)
}

function stopMemorySessionEntry(entry: MemorySessionEntry): void {
  entry.alive = false
  entry.autoReq += 1
  entry.secondaryReq += 1
  if (entry.timer !== null) {
    clearInterval(entry.timer)
    entry.timer = null
  }
  entry.offSignal?.()
  entry.offSignal = null
  entry.listeners.clear()
}

function disposeMemorySessionEntries(): void {
  for (const entry of memorySessionEntries.values()) stopMemorySessionEntry(entry)
  memorySessionEntries.clear()
}

function subscribeMemorySession(sessionId: string, listener: () => void): () => void {
  if (!sessionId) return () => {}
  let entry = memorySessionEntries.get(sessionId)
  if (!entry) {
    entry = createMemorySessionEntry(sessionId)
    memorySessionEntries.set(sessionId, entry)
  }
  entry.refs += 1
  entry.listeners.add(listener)
  if (!entry.alive) startMemorySessionEntry(entry)
  let disposed = false
  return () => {
    if (disposed) return
    disposed = true
    const current = memorySessionEntries.get(sessionId)
    if (!current) return
    current.listeners.delete(listener)
    current.refs = Math.max(0, current.refs - 1)
    if (current.refs <= 0) {
      stopMemorySessionEntry(current)
      memorySessionEntries.delete(sessionId)
    }
  }
}

function getMemorySessionState(sessionId?: string | null): MemorySessionState {
  if (!sessionId) return LOADING_MEMORY_SESSION_STATE
  return memorySessionEntries.get(sessionId)?.state ?? LOADING_MEMORY_SESSION_STATE
}

function useMemorySessionState(sessionId?: string): MemorySessionState {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const subscribe = useCallback((listener: () => void) => (key ? subscribeMemorySession(key, listener) : () => {}), [key])
  const getSnapshot = useCallback(() => (key ? getMemorySessionState(key) : LOADING_MEMORY_SESSION_STATE), [key])
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

async function pauseMemorySession(sessionId?: string): Promise<void> {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const entry = key ? memorySessionEntries.get(key) : undefined
  if (!entry || entry.state.pauseBusy || !entry.state.auto) return
  const nextPaused = !(entry.state.auto.paused === true)
  updateMemorySessionEntry(entry, { pauseBusy: true, pauseError: null })
  try {
    const result = await api('/auto/pause', { method: 'POST', body: { sessionId: key, paused: nextPaused } })
    if (!entry.alive) return
    const serverPaused = typeof result?.paused === 'boolean' ? result.paused : nextPaused
    const auto = entry.state.auto
    updateMemorySessionEntry(entry, { auto: auto ? { ...auto, paused: serverPaused } : auto })
    publishAutoSignal({ sessionId: key, paused: serverPaused })
    void loadMemorySessionAuto(entry)
  } catch (err) {
    if (entry.alive) updateMemorySessionEntry(entry, { pauseError: describeError(err) })
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { pauseBusy: false })
  }
}

async function setMemorySessionAggregate(sessionId: string | undefined, enabled: boolean): Promise<void> {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const entry = key ? memorySessionEntries.get(key) : undefined
  if (!entry || entry.state.aggregateBusy || !entry.state.auto) return
  const previous = entry.state.auto.aggregateEnabled === true
  updateMemorySessionEntry(entry, {
    aggregateBusy: true,
    aggregateError: null,
    auto: { ...entry.state.auto, aggregateEnabled: enabled },
  })
  publishAutoSignal({ sessionId: key, aggregateEnabled: enabled })
  try {
    const result = await api('/auto/aggregate', { method: 'POST', body: { sessionId: key, enabled } })
    if (!entry.alive) return
    const serverEnabled = typeof result?.enabled === 'boolean' ? result.enabled : enabled
    const auto = entry.state.auto
    updateMemorySessionEntry(entry, { auto: auto ? { ...auto, aggregateEnabled: serverEnabled } : auto })
    publishAutoSignal({ sessionId: key, aggregateEnabled: serverEnabled })
    void loadMemorySessionAuto(entry)
  } catch (err) {
    if (!entry.alive) return
    const auto = entry.state.auto
    updateMemorySessionEntry(entry, {
      auto: auto ? { ...auto, aggregateEnabled: previous } : auto,
      aggregateError: describeError(err),
    })
    publishAutoSignal({ sessionId: key, aggregateEnabled: previous })
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { aggregateBusy: false })
  }
}

async function restoreMemorySessionSource(sessionId: string | undefined, source: any, busyKey: string): Promise<void> {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const entry = key ? memorySessionEntries.get(key) : undefined
  if (!entry || entry.state.restoreBusy !== null) return
  const ref = String(source?.sourceKey ?? source?.id ?? source?.rel ?? '').trim()
  if (!ref) {
    updateMemorySessionEntry(entry, { restoreError: '重新确认失败：该知识源缺少可用的来源引用。' })
    return
  }
  updateMemorySessionEntry(entry, { restoreBusy: busyKey, restoreError: null })
  try {
    const result = await api('/auto/restore', { method: 'POST', body: { ref } })
    if (!entry.alive) return
    const title = source.title || source.rel || source.id || ref
    if (result && result.restored === false) {
      updateMemorySessionEntry(entry, { restoreError: `重新确认「${title}」失败：来源仍不可用或版本尚未确认。` })
    } else {
      updateMemorySessionEntry(entry, { restoreError: null })
    }
    void loadMemorySessionAuto(entry)
  } catch (err) {
    if (entry.alive) {
      const title = source.title || source.rel || source.id || ref
      updateMemorySessionEntry(entry, { restoreError: `重新确认「${title}」失败：${describeError(err)}` })
    }
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { restoreBusy: null })
  }
}

function refreshMemorySession(sessionId?: string): void {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const entry = key ? memorySessionEntries.get(key) : undefined
  if (!entry) return
  void loadMemorySessionAuto(entry)
  void loadMemorySessionSecondary(entry)
}

function memoryActivityObservable(activityId: string, sessionId: string, openMain: (intent: MemoryIntent) => void) {
  let cachedState: MemorySessionState | null = null
  let cached: readonly any[] = []
  const compute = () => {
    const state = getMemorySessionState(sessionId)
    if (state !== cachedState) {
      cachedState = state
      if (activityId === 'no996.memory.summary') cached = buildMemoryActivityItems(state, openMain)
      else if (activityId === 'memory-recall') cached = buildRecallActivityItems(state)
      else cached = buildRunActivityItems(state)
    }
    return cached
  }
  return {
    getSnapshot: compute,
    subscribe(listener: () => void) {
      return subscribeMemorySession(sessionId, () => {
        compute()
        listener()
      })
    },
  }
}

/* -------------------------- native activity views ------------------------ */

function MemoryAutoActions({ sessionId, itemId }: { sessionId?: string; itemId?: string }) {
  const state = useMemorySessionState(sessionId)
  if (itemId === 'pending') {
    // The activity actions slot replaces the native goto fallback for every
    // row in this activity, so draw the same trailing navigation arrow for the
    // clickable pending row ourselves.
    if (state.phase === 'ready' && !state.snapshotError && state.pendingCount !== null) {
      return (
        <span className="nwm-act-goto" data-activity-action="goto" aria-hidden="true">
          <IconRightUpOutlineRegular size={14} />
        </span>
      )
    }
    return null
  }
  if (itemId !== 'auto') return null
  const auto = state.auto
  const paused = auto?.paused === true
  const canToggle = state.phase === 'ready' && !!auto
  const busy = state.pauseBusy
  const label = paused ? '恢复本轮' : '暂停本次'
  return (
    <span className="nwm-act-actions" data-workbench-memory-summary="" data-nwm-side-state={state.phase} data-nwm-paused={paused ? 'true' : 'false'}>
      {canToggle ? (
        <span data-nwm-side="pause">
          <Tooltip label={label} side="top" delayMs={300} portal maxWidth={180}>
            <Pressable
              className="nwm-act-icon-btn"
              data-nwm-side-action="pause"
              aria-pressed={paused}
              aria-label={paused ? '记忆已暂停（本次不用），点击恢复本轮自动记忆' : '暂停本次自动记忆（本轮与下一轮）'}
              disabled={busy}
              onClick={() => void pauseMemorySession(sessionId)}
            >
              {paused ? <IconPlayOutlineRegular size={14} /> : <IconPauseOutlineRegular size={14} />}
            </Pressable>
          </Tooltip>
        </span>
      ) : null}
    </span>
  )
}

function AutoMemoryDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <AutoMemoryDetailView state={state} onRefresh={() => refreshMemorySession(sessionId)} />
}

function NotesDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <NotesDetailView state={state} />
}

function ReceiptsDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <ReceiptsDetailView state={state} />
}

function AggregateDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  const auto = state.auto
  const aggregateEnabled = auto?.aggregateEnabled === true
  const latestTurn = latestAutoTurn(auto?.turns)
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="aggregate">
      <div className="nwm-side__row">
        <span>本会话归集</span>
        <span data-nwm-aggregate-enabled={aggregateEnabled ? 'true' : 'false'}>
          {aggregateEnabled ? '已开启' : '未开启（默认关闭）'}
        </span>
      </div>
      <div className="nwm-side__row">
        <span>最新一轮聚合</span>
        <span>
          <AutoAggregateLine aggregate={latestTurn?.aggregate} compact={false} />
        </span>
      </div>
      {auto?.settings?.autoAggregate === false ? (
        <p className="nwm-side__footnote">
          全局“允许归集”默认关闭；即使本会话开启，也需在「记忆 → 召回记录 → 自动记忆设置」中允许才会写入知识库 03 收集箱待确认引用。
        </p>
      ) : null}
      {aggregateEnabled && auto?.knowledgeAvailable !== true ? (
        <div className="nwm-side__warn">
          知识库当前不可用：本轮会记为不可归集或跳过，不偷偷补传或写入正式资料。
        </div>
      ) : null}
      <div className="nwm-side__switch" data-nwm-side-control="aggregate">
        <Switch
          checked={aggregateEnabled}
          onChange={(next) => void setMemorySessionAggregate(sessionId, next)}
          label="归集到知识库（仅本会话）"
          disabled={!auto || state.aggregateBusy || !sessionId}
        />
        <span>{state.aggregateBusy ? '保存中…' : '归集到知识库（本会话）'}</span>
      </div>
      {state.aggregateError ? (
        <div className="nwm-side__error" role="alert" data-nwm-side-error="aggregate">
          <p>保存归集开关失败：{state.aggregateError}</p>
        </div>
      ) : null}
    </div>
  )
}

function SourcesDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  const reviewSources = collectReviewSources(state.auto)
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="sources-review">
      {reviewSources.length === 0 ? (
        <p className="nwm-side__muted">暂无待复核、已失效或不可用的知识源。</p>
      ) : (
        <ul className="nwm-side__items">
          {reviewSources.slice(0, 5).map((source: any, index: number) => {
            const busyKey = `${source.sourceKey ?? ''}|${source.id ?? ''}|${source.rel ?? ''}|${index}`
            const restoreRef = String(source.sourceKey ?? source.id ?? source.rel ?? '').trim()
            const busy = state.restoreBusy === busyKey
            return (
              <li
                key={`${source.id ?? source.rel ?? index}:${index}`}
                data-nwm-review-source={source.id ?? source.rel ?? ''}
                data-nwm-review-state={source.state ?? ''}
              >
                <div className="nwm-side__badges">
                  <Badge tone="warn">{reviewSourceBadge(source)}</Badge>
                  <span className="nwm-auto-item__title">{source.title || source.rel || source.id}</span>
                </div>
                {source.reason ? (
                  <span className="nwm-side__reason">
                    原因：<AutoReasonCode code={source.reason} />
                  </span>
                ) : null}
                {source.rel ? <span className="nwm-side__footnote">{source.rel}</span> : null}
                <div className="nwm-side__restore-row">
                  <Button
                    variant="outline"
                    size="sm"
                    data-nwm-action="restore-source"
                    data-nwm-restore-ref={restoreRef || undefined}
                    data-nwm-restore-busy={busy ? '' : undefined}
                    aria-label={`重新确认知识源 ${source.title || source.rel || source.id || restoreRef}`}
                    disabled={state.restoreBusy !== null || !restoreRef}
                    onClick={() => void restoreMemorySessionSource(sessionId, source, busyKey)}
                  >
                    {busy ? '重新确认中…' : '重新确认'}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {reviewSources.length > 5 ? (
        <p className="nwm-side__footnote">仅显示前 5 条，共 {reviewSources.length} 条。</p>
      ) : null}
      {state.restoreError ? (
        <div className="nwm-side__error" role="alert" data-nwm-side-error="restore" data-nwm-restore-error="">
          <p>{state.restoreError}</p>
        </div>
      ) : null}
    </div>
  )
}

function ScopeDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <ScopeDetailView state={state} />
}

function LegacyDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <LegacyDetailView state={state} />
}

function MemoryActivityContent({ sessionId, itemId, openMain }: { sessionId?: string; itemId?: string; openMain?: (intent: MemoryIntent) => void }) {
  if (itemId === 'auto') return <AutoMemoryDetail sessionId={sessionId} />
  if (itemId === 'aggregate') return <AggregateDetail sessionId={sessionId} />
  if (itemId === 'scope') return <ScopeDetail sessionId={sessionId} />
  if (itemId === 'notes') return <NotesDetail sessionId={sessionId} />
  if (itemId === 'receipts') return <ReceiptsDetail sessionId={sessionId} />
  if (itemId === 'sources') return <SourcesDetail sessionId={sessionId} />
  if (itemId === 'legacy') return <LegacyDetail sessionId={sessionId} />
  if (itemId === 'pending') {
    return (
      <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="pending">
        <PendingDetail sessionId={sessionId} openMain={openMain} />
      </div>
    )
  }
  return null
}

function PendingDetail({ sessionId, openMain }: { sessionId?: string; openMain?: (intent: MemoryIntent) => void }) {
  const state = useMemorySessionState(sessionId)
  return <PendingDetailView state={state} sessionId={sessionId} openMain={openMain} />
}

function RecallActivityContent({ sessionId, itemId }: { sessionId?: string; itemId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <RecallActivityContentView state={state} itemId={itemId} />
}

function RunActivityContent({ sessionId, itemId, openMain }: { sessionId?: string; itemId?: string; openMain?: (intent: MemoryIntent) => void }) {
  const state = useMemorySessionState(sessionId)
  const turns = sortedAutoTurns(state.auto)
  const turn = turns.find((candidate: any, index: number) => String(candidate.turnKey || `run-${index}`) === itemId)
  if (!turn) return null
  return (
    <div
      className="nwm-side nwm-act-detail wb-ui"
      data-nwm-side="auto-turn"
      data-nwm-turn-key={turn.turnKey ?? undefined}
      data-nwm-auto-status={turn.status ?? undefined}
      data-nwm-auto-outcome={turn.recallOutcome ?? undefined}
    >
      <div className="nwm-side__badges">
        <Badge tone={AUTO_STATUS_TONE[turn.status] ?? 'neutral'}>
          <span data-nwm-turn-status="">{AUTO_STATUS_LABEL[turn.status] ?? turn.status ?? '—'}</span>
        </Badge>
        {turn.recallOutcome ? (
          <Badge tone={AUTO_OUTCOME_TONE[turn.recallOutcome] ?? 'neutral'}>
            <span data-nwm-turn-outcome="">召回 {AUTO_OUTCOME_LABEL[turn.recallOutcome] ?? turn.recallOutcome}</span>
          </Badge>
        ) : null}
        <span className="nwm-side__muted" data-nwm-turn-time="">
          {formatTime(autoTurnTimestamp(turn))}
        </span>
      </div>
      <AutoStageChain turn={turn} />
      <AutoOutcomeNote turn={turn} />
      {turn.completedReason ? (
        <div className="nwm-side__reason" data-nwm-reason="completed">
          结束原因：<AutoReasonCode code={turn.completedReason} />
        </div>
      ) : null}
      {turn.paused === true && turn.recallOutcome !== 'paused' ? (
        <div className="nwm-auto-reason nwm-auto-reason--warn">本轮因“本次不用”而暂停，未召回、未记短摘记、未归集。</div>
      ) : null}
      <AutoTurnItems turn={turn} emptyHint="本轮没有条目进入检索/组装/携带阶段。" />
      <div className="nwm-side__footnote">
        阶段按真实记录分别计数：已组装不等于实际携带，回答引用只计显式引用。
        {turn.turn ? ` 轮次 ${turn.turn}。` : ''}
      </div>
      {openMain ? (
        <div className="nwm-side__actions">
          <Button
            variant="outline"
            size="sm"
            data-nwm-side-action="provenance"
            onClick={() =>
              openMain({
                kind: 'provenance',
                conversationId: sessionId ?? null,
                traceId: turn.traceId ?? null,
                turnKey: turn.turnKey ?? null,
              })
            }
          >
            查看依据
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/* ------------------ composer input row: session memory toggle ------------- */

function MemoryInputToggle({ sessionId }: { sessionId?: string }) {
  const [meta, setMeta] = useState<any | null>(null)
  const [overview, setOverview] = useState<any | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const aliveRef = useRef(true)
  const reqRef = useRef(0)
  const sessionKey = typeof sessionId === 'string' ? sessionId : ''

  useEffect(() => {
    aliveRef.current = true
    setMeta(null)
    setOverview(null)
    setLoadError(null)
    setActionError(null)
    setBusy(false)
    if (!sessionKey) {
      return () => {
        aliveRef.current = false
        reqRef.current += 1
      }
    }
    let ticks = 0
    let inFlight = false
    const refresh = async () => {
      const req = ++reqRef.current
      try {
        const info = await api('/meta')
        if (!aliveRef.current || req !== reqRef.current) return
        setMeta(info)
        if (!info.configured) {
          setOverview(null)
          setLoadError(null)
          return
        }
        const auto = await fetchAutoOverview(sessionKey)
        if (!aliveRef.current || req !== reqRef.current) return
        setOverview(auto ?? null)
        setLoadError(null)
      } catch (err) {
        if (aliveRef.current && req === reqRef.current) setLoadError(describeError(err))
      }
    }
    const run = async () => {
      if (inFlight) return
      inFlight = true
      try {
        await refresh()
      } finally {
        inFlight = false
      }
    }
    void run()
    // Keep the composer control in sync with the session summary and the
    // engine (which auto-restores after a turn completes): 2s visible / 10s hidden.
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
    const offSignal = subscribeAutoSignal((signal) => {
      if (!aliveRef.current || signal.sessionId !== sessionKey) return
      if (typeof signal.paused === 'boolean') {
        setOverview((prev) => (prev ? { ...prev, paused: signal.paused } : prev))
      }
    })
    return () => {
      aliveRef.current = false
      reqRef.current += 1
      clearInterval(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      offSignal()
    }
  }, [sessionKey])

  const toggle = useCallback(async () => {
    if (!overview || busy || !sessionKey) return
    const nextPaused = !(overview.paused === true)
    setBusy(true)
    setActionError(null)
    try {
      const result = await api('/auto/pause', { method: 'POST', body: { sessionId: sessionKey, paused: nextPaused } })
      if (!aliveRef.current) return
      const serverPaused = typeof result?.paused === 'boolean' ? result.paused : nextPaused
      setOverview((prev) => (prev ? { ...prev, paused: serverPaused } : prev))
      publishAutoSignal({ sessionId: sessionKey, paused: serverPaused })
      // Drop any older in-flight polling reply, then re-read Host truth.
      const req = ++reqRef.current
      fetchAutoOverview(sessionKey)
        .then((fresh) => {
          if (!aliveRef.current || req !== reqRef.current) return
          if (fresh) setOverview(fresh)
        })
        .catch(() => {})
    } catch (err) {
      if (aliveRef.current) setActionError(describeError(err))
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [overview, busy, sessionKey])

  if (!sessionKey) return null

  const configured = meta?.configured === true
  const knownUnconfigured = meta !== null && configured === false
  const paused = overview?.paused === true
  const autoRecallOff = overview?.settings?.autoRecall === false
  const titleUnconfigured = '记忆未连接：请先在「记忆」面板配置数据根后再使用自动记忆开关。'

  if (knownUnconfigured) {
    const tooltipLabel = '记忆未连接，请先配置数据根'
    return (
      <Tooltip label={tooltipLabel} side="top" delayMs={250} portal maxWidth={240}>
        <span className="nwm-input wb-ui">
          <Pressable
            className="nwm-input__toggle is-disabled is-unconfigured wb-ui"
            data-workbench-memory-toggle=""
            data-nwm-action="toggle-pause"
            data-nwm-auto-state="unconfigured"
            data-nwm-connection="disconnected"
            disabled
            aria-pressed={false}
            aria-label={titleUnconfigured}
          >
            <MemoryBrainGlyph />
          </Pressable>
        </span>
      </Tooltip>
    )
  }

  if (loadError && !overview) {
    const unknownTitle = loadError ? `记忆未连接 · 状态未知：${loadError}` : '记忆未连接 · 状态未知'
    return (
      <Tooltip label="记忆未连接 · 状态未知" side="top" delayMs={250} portal maxWidth={240}>
        <span className="nwm-input wb-ui">
          <Pressable
            className="nwm-input__toggle is-disabled is-error wb-ui"
            data-workbench-memory-toggle=""
            data-nwm-action="toggle-pause"
            data-nwm-auto-state="error"
            data-nwm-connection="disconnected"
            data-nwm-toggle-error={loadError}
            disabled
            aria-pressed={false}
            aria-label={unknownTitle}
          >
            <MemoryBrainGlyph />
          </Pressable>
        </span>
      </Tooltip>
    )
  }

  if (!overview || !configured) return null

  const state = paused ? 'paused' : autoRecallOff ? 'disabled' : 'enabled'
  const tooltipLabel = paused
    ? '记忆已暂停 · 点击恢复'
    : autoRecallOff
      ? '记忆已开启 · 自动召回关闭'
      : actionError
        ? '记忆已开启 · 上次切换失败'
        : '记忆已开启 · 点击暂停'
  const ariaLabel = paused
    ? '记忆已暂停，点击恢复本轮自动记忆'
    : autoRecallOff
      ? '记忆已开启：自动召回长期关闭'
      : actionError
        ? `记忆已开启：点击暂停本次与下一轮自动记忆（上次切换失败：${actionError}）`
        : '记忆已开启，点击暂停本次与下一轮自动记忆'

  return (
    <Tooltip label={tooltipLabel} side="top" delayMs={250} portal maxWidth={240}>
      <span className="nwm-input wb-ui">
        <Pressable
          className={`nwm-input__toggle ${paused ? 'is-paused' : ''} ${autoRecallOff ? 'is-off' : ''} ${busy ? 'is-busy' : ''}`.replace(/\s+/g, ' ').trim()}
          data-workbench-memory-toggle=""
          data-nwm-action="toggle-pause"
          data-nwm-auto-state={state}
          data-nwm-connection="connected"
          aria-pressed={paused}
          aria-label={ariaLabel}
          aria-busy={busy || undefined}
          disabled={busy || autoRecallOff}
          onClick={() => void toggle()}
        >
          <MemoryBrainGlyph />
          {busy ? <span className="nwm-sr" role="status">正在切换自动记忆</span> : null}
        </Pressable>
        {actionError ? (
          <span className="nwm-sr" role="alert">自动记忆切换失败：{actionError}</span>
        ) : null}
      </span>
    </Tooltip>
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
