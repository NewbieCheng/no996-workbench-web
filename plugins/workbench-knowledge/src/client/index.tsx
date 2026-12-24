/**
 * No996 Workbench Knowledge — official DSH Web Client half.
 *
 * Additive seats only:
 *   - sidebar.panellist entry "知识库" (id/order 45)
 *   - main keyed panel with the SAME key (`no996.workbench-knowledge`)
 *   - conversation.session.panel.section `no996.knowledge.summary` (order 60)
 *
 * Every row is live Host data from the same-origin `/api/workbench-knowledge`
 * routes. No sample data, no iframe, no second theme, no automatic panel
 * selection, no model calls. The session sidebar only reads the real
 * `sessionId` handed in by the Session panel runtime.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  IconBrowseOutlineRegular,
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconClockOutlineRegular,
  IconCompareSplitOutlineRegular,
  IconCopyOutlineRegular,
  IconEditOutlineRegular,
  IconEllipsisOutlineRegular,
  IconEyeOutlineRegular,
  IconFolderCloseRegular,
  IconFolderOpenRegular,
  IconLayersOutlineRegular,
  IconListPenOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconSearchOutlineRegular,
  IconSettingsOutlineRegular,
  IconSkillOutlineRegular,
  IconTrashOutlineRegular,
  MarkdownDelegateProvider,
  MarkdownText,
  fileSizeText,
  writeClipboard,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Banner,
  Button,
  Chip,
  ConfirmDialog,
  Dialog,
  EmptyState,
  IconButton,
  Input,
  MenuButton,
  PageBody,
  PageHeader,
  PageShell,
  Pressable,
  SearchField,
  Segmented,
  Select,
  acquireSharedStyle,
  SkeletonRows,
  TextArea,
} from '../../../../shared/workbench-ui/client/ui'
import {
  createApiClient,
  describeWorkbenchError,
  errorCodeOf,
  isAbortError,
  isApiError,
} from '../../../../shared/workbench-ui/client/api'
import {
  UiModeSwitch,
  uiModeStorageKey,
  useUiMode,
} from '../../../../shared/workbench-ui/client/ui-mode'
import css from './styles.css'
import onboardingCss from './onboarding.css'
import panelCss from './panel.css'
import {
  KNOWLEDGE_TAB_DEFS,
  knowledgeConnectionState,
  knowledgeDefaultTab,
  knowledgeHeaderStatus,
  knowledgeHomeView,
  knowledgePermissionState,
  knowledgeRootSourceLabel,
} from './ui-mode-model'
import {
  deliveryLabelOf,
  deliveryStateOf,
  fileNameOfRel,
  filterProjects,
  filterRecentDays,
  filterSkills,
  formatClockTime,
  formatDayLabel,
  formatRelativeDateTime,
  groupRecentChanges,
  libraryKeyOfMeta,
  parseStarredProjects,
  projectCategories,
  projectCategory,
  projectDisplayName,
  projectHistoryFromChanges,
  projectProgressText,
  projectStatusLabel,
  projectUpdatedAt,
  skillCategories,
  sortProjects,
  starredStorageKey,
  toggleStarredProject,
  topProjects,
  type ProjectSortMode,
  type RecentKindFilter,
} from './knowledge/project-model'
import { KnowledgeOnboarding } from './onboarding'
import {
  KnowledgeComposerButton,
  KnowledgePanelTab,
  KnowledgeSourcesTail,
  KnowledgeSummary,
} from './panel'
import {
  KnowledgeErrorView,
  KnowledgeLoadingView,
  KnowledgeOverview,
  KnowledgeUnconfiguredView,
} from './overview'
import {
  buildKnowledgeOverview,
  filterKnowledgeTree,
  knowledgeCategoryLabel,
  knowledgeCategoryOfRel,
  type ChangeLogState,
  type KnowledgeCategory,
} from './overview-model'
import {
  buildDirOptions,
  canReconfigureRoot,
  changeTypeLabel,
  changeTypeTone,
  clickableChangeRel,
  countFiles,
  derivePanelState,
  deriveSideState,
  editorModeOf,
  editorStateFromDoc,
  effectiveEditorView,
  explainRootError,
  filterSearchResultsByCategory,
  filterSidebarFiles,
  formatFullTime,
  formatTime,
  invalidSkillsOf,
  isoFromMtime,
  libKeyOf,
  mergeChangeLog,
  normalizeTemplateChildren,
  panelEmptyLibrary,
  panelOffline,
  panelReadOnly,
  pendingDraftsByProject,
  shortHash,
  skillHash,
  skillIsValid,
  skillSourceText,
  walkDirs,
  walkFiles,
  buildSideProjectOptions,
  type EditorState,
  type TreeNode,
} from './knowledge/model'
import {
  resolveLocalDocumentRel,
  resolveLocalImageUrl,
  resolveMentionRel,
} from './knowledge/markdown-links'
import {
  friendlySplitOpenError,
  readSeen,
  recordPendingSplitFeedback,
  requestKnowledgeIntent,
  seenStorageKey,
  setSidebarService,
  sidebarRuntime,
  subscribeKnowledgeIntent,
  takePendingIntent,
  takePendingSplitFeedback,
  waitForSidebarSession,
  waitSidebarDelay,
  waitSidebarFrame,
  writeSeen,
  type Tab,
} from './knowledge/sidebar-runtime'

import { KnowledgeGlyph } from './knowledge/glyphs'
import { api, errorStatus } from './knowledge/transport'
import { HIDDEN_POLL_MS, LONG_POLL_TIMEOUT_MS, LONG_POLL_WAIT_MS, NO_SESSION_SPLIT_MESSAGE, PANEL_CONTENT_KEY, PANEL_KIND, PANEL_TAB_ID, PANEL_KEY, POLL_MS, READER_CONTENT_KEY, READER_KIND, READER_TAB_ID } from './knowledge/constants'
import { MarkdownReader } from './knowledge/reader'
import { SetupView } from './knowledge/setup-view'
import { TreeBranch } from './knowledge/tree-branch'
import { EditorPane } from './knowledge/editor-pane'
import { HomeView } from './knowledge/home-view'
import { LibraryTreeView } from './knowledge/library-tree-view'
import { NewDocDialog, NewFolderDialog } from './knowledge/library-dialogs'
import { ProjectsView } from './knowledge/projects-view'
import { SkillsView } from './knowledge/skills-view'
import { RecentView } from './knowledge/recent-view'
import { KnowledgeSettingsView } from './knowledge/settings-view'
import { KnowledgeBanners, KnowledgePanelHeader } from './knowledge/panel-chrome'
import { KnowledgeSidebar } from './knowledge/sidebar-panel'
import { ReaderTab, ReaderTabTitle } from './knowledge/reader-tab'
import { createApply } from './knowledge/plugin-slots'
import { useKnowledgeEditor } from './knowledge/use-knowledge-editor'
export const name = 'no996-workbench-knowledge-client'
export const inject = ['slots', 'layout']

/* transport / polling constants live in ./knowledge/transport and ./knowledge/constants */

/* markdown reader lives in ./knowledge/reader */

/* glyph / constants live in ./knowledge/glyphs and ./knowledge/constants */

/* setup view lives in ./knowledge/setup-view */
/* tree branch lives in ./knowledge/tree-branch */
/* editor pane lives in ./knowledge/editor-pane */
/* ------------------------------- main panel ------------------------------ */

function KnowledgePanel({ layout, openInSidebar, pickDirectory, openConversationPanel }: {
  layout?: any
  openInSidebar?: (rel: string) => Promise<void>
  pickDirectory?: () => Promise<string | null>
  openConversationPanel?: () => void
}) {
  const [meta, setMeta] = useState<any | null>(null)
  const [tree, setTree] = useState<TreeNode[]>([])
  const [projects, setProjects] = useState<any[]>([])
  const [skills, setSkills] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [uiMode, setUiMode] = useUiMode(uiModeStorageKey('knowledge'))
  const [tab, setTab] = useState<Tab>(() => knowledgeDefaultTab(uiMode))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<KnowledgeCategory>('all')
  const [showSetup, setShowSetup] = useState(false)
  // Once onboarding starts (or the panel opens unconfigured), keep it mounted
  // through the in-progress and completion screens until the user enters the
  // library, even if a live /meta poll reports `initialized` a moment earlier.
  const [onboardingVisible, setOnboardingVisible] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [editorNotice, setEditorNotice] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [includeArchive, setIncludeArchive] = useState(false)
  const [results, setResults] = useState<any[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [newDocDir, setNewDocDir] = useState('')
  const [newDocName, setNewDocName] = useState('')
  const [showNewDoc, setShowNewDoc] = useState(false)
  const [newFolderParent, setNewFolderParent] = useState('')
  const [newFolderName, setNewFolderName] = useState('')
  const [showNewFolder, setShowNewFolder] = useState(false)
  const [newProject, setNewProject] = useState({ name: '', category: '', owner: '', goal: '', next: '' })
  const [showNewProject, setShowNewProject] = useState(false)
  const [deliveryPick, setDeliveryPick] = useState<Record<string, string>>({})
  const [expanding, setExpanding] = useState(false)
  const [reconfiguring, setReconfiguring] = useState(false)
  const [changeLog, setChangeLog] = useState<any[]>([])
  const [changeLogReset, setChangeLogReset] = useState(false)
  const [changeLogState, setChangeLogState] = useState<ChangeLogState>('idle')
  const [syncError, setSyncError] = useState<string | null>(null)
  const [lastRefreshOkAt, setLastRefreshOkAt] = useState<string | null>(null)
  const [mobileDetail, setMobileDetail] = useState(false)
  const [focusProjectId, setFocusProjectId] = useState<string | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [projectCategoryFilter, setProjectCategoryFilter] = useState('全部')
  const [projectQuery, setProjectQuery] = useState('')
  const [projectSort, setProjectSort] = useState<ProjectSortMode>('pinned')
  const [starredProjects, setStarredProjects] = useState<string[]>([])
  const [skillCategoryFilter, setSkillCategoryFilter] = useState('全部')
  const [skillQuery, setSkillQuery] = useState('')
  const [recentKindFilter, setRecentKindFilter] = useState<RecentKindFilter>('all')
  const [recentQuery, setRecentQuery] = useState('')
  const [syncDetailsOpen, setSyncDetailsOpen] = useState(false)
  const [intentTick, setIntentTick] = useState(0)
  const [splitNotice, setSplitNotice] = useState<string | null>(() => takePendingSplitFeedback())
  const [splitAvailable, setSplitAvailable] = useState(() => Boolean(sidebarRuntime.service))

  const metaRef = useRef<any | null>(null)
  const revRef = useRef<number>(-1)
  const keyRef = useRef<string | null>(null)
  const genRef = useRef(0)
  const aliveRef = useRef(true)
  const reloadingRef = useRef(false)
  const reloadQueuedRef = useRef(false)
  const opControllersRef = useRef<Set<AbortController>>(new Set())
  const editorRef = useRef<EditorState | null>(null)
  const queryRef = useRef(query)
  const includeArchiveRef = useRef(includeArchive)
  const tabRef = useRef(tab)
  const newProjectRef = useRef(newProject)
  const tabStatesRef = useRef<Record<string, number>>({})
  const searchSeqRef = useRef(0)
  const resultsRef = useRef<any[] | null>(null)
  const runSearchRef = useRef<(() => Promise<void>) | null>(null)
  const openDocSeqRef = useRef(0)
  const editorSyncSeqRef = useRef(0)
  const savingRef = useRef(false)
  const busyRef = useRef(false)
  const logMapRef = useRef<Map<string, any>>(new Map())
  const userInteractedRef = useRef(false)
  const projectReturnRef = useRef<{ tab: Tab; scrollTop: number; focusSelector: string | null } | null>(null)
  const starredLibraryKeyRef = useRef('')
  editorRef.current = editor
  queryRef.current = query
  includeArchiveRef.current = includeArchive
  resultsRef.current = results
  tabRef.current = tab
  newProjectRef.current = newProject
  busyRef.current = busy

  /* ---------------------------- lifecycle basics --------------------------- */

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      genRef.current += 1
      for (const ctrl of opControllersRef.current) { try { ctrl.abort() } catch { /* ignore */ } }
      opControllersRef.current.clear()
    }
  }, [])

  useEffect(() => {
    const sync = () => setSplitAvailable(Boolean(sidebarRuntime.service))
    sync()
    sidebarRuntime.listeners.add(sync)
    return () => { sidebarRuntime.listeners.delete(sync) }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => { if (aliveRef.current) setNotice(null) }, 4500)
    return () => clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!editorNotice) return
    const timer = setTimeout(() => { if (aliveRef.current) setEditorNotice(null) }, 4500)
    return () => clearTimeout(timer)
  }, [editorNotice])

  const editorDirty = Boolean(editor?.dirty)
  useEffect(() => {
    if (!editorDirty || typeof window === 'undefined') return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
      return ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [editorDirty])

  /* --------------------------- library reset helper ------------------------ */

  const resetForLibrarySwitch = useCallback(() => {
    genRef.current += 1
    for (const ctrl of opControllersRef.current) { try { ctrl.abort() } catch { /* ignore */ } }
    opControllersRef.current.clear()
    revRef.current = -1
    logMapRef.current = new Map()
    searchSeqRef.current += 1
    openDocSeqRef.current += 1
    editorSyncSeqRef.current += 1
    setTree([])
    setProjects([])
    setSkills([])
    setEditor(null)
    setResults(null)
    setChangeLog([])
    setChangeLogReset(false)
    setChangeLogState('idle')
    setCategoryFilter('all')
    setShowSetup(false)
    setError(null)
    setNotice(null)
    setSaveError(null)
    setEditorNotice(null)
    setSyncError(null)
    setReconfiguring(false)
    setSettingsOpen(false)
    setShowNewDoc(false)
    setShowNewFolder(false)
    setNewFolderParent('')
    setNewFolderName('')
    setShowNewProject(false)
    setSearching(false)
    setBusy(false)
    setSaving(false)
    setExpanding(false)
    setDeliveryPick({})
    setQuery('')
    setIncludeArchive(false)
    setMobileDetail(false)
    setFocusProjectId(null)
    setNewDocDir('')
    setNewDocName('')
  }, [])

  /* ------------------------------ change log ------------------------------- */

  const mergeChanges = useCallback((incoming: any[]) => {
    const merged = mergeChangeLog(logMapRef.current, incoming)
    if (merged) setChangeLog(merged)
  }, [])

  const fetchChangeHistory = useCallback(async (gen: number) => {
    if (aliveRef.current && gen === genRef.current) {
      setChangeLogState((prev) => (prev === 'ready' ? prev : 'loading'))
    }
    try {
      const res = await api('/changes?since=0&wait=0&all=1', { timeoutMs: 15000 })
      if (!aliveRef.current || gen !== genRef.current) return
      const changes = Array.isArray(res?.changes) ? res.changes : []
      if (changes.length > 0) mergeChanges(changes)
      const resetEmpty = Boolean(res?.reset) && changes.length === 0
      setChangeLogReset(resetEmpty)
      setChangeLogState('ready')
      if (resetEmpty && logMapRef.current.size === 0) {
        const rev = typeof res?.revision === 'number' ? res.revision : revRef.current
        if (rev > 0) {
          try {
            const back = await api(`/changes?since=${Math.max(0, rev - 1)}&wait=0`, { timeoutMs: 15000 })
            if (aliveRef.current && gen === genRef.current && Array.isArray(back?.changes)) mergeChanges(back.changes)
          } catch { /* history is auxiliary */ }
        }
      }
    } catch {
      /* history is auxiliary; the live loop still works */
      if (aliveRef.current && gen === genRef.current) setChangeLogState('error')
    }
  }, [mergeChanges])

  /* --------------------------- silent editor refresh ----------------------- */

  const refreshEditorFromDisk = useCallback(async (gen: number) => {
    const cur = editorRef.current
    if (!cur || cur.loading || cur.dirty) return
    if (cur.binary || cur.tooLarge || !cur.editable) return
    const seq = ++editorSyncSeqRef.current
    try {
      const doc = await api('/document/read', { method: 'POST', body: { rel: cur.rel } })
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return
      const now = editorRef.current
      if (!now || now.rel !== cur.rel || now.dirty) return
      setEditor(editorStateFromDoc(doc, cur.rel))
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return
      if (errorStatus(e) === 404) {
        const now = editorRef.current
        if (now && now.rel === cur.rel && !now.dirty) {
          setEditor(null)
          setEditorNotice('当前打开的文档已在外部删除，已关闭编辑区。')
        }
      }
    }
  }, [])

  /* ------------------------------- full load ------------------------------- */

  const doReload = useCallback(async () => {
    const gen = genRef.current
    let fetched: [any, any, any, any]
    try {
      fetched = await Promise.all([
        api('/meta', { timeoutMs: 12000 }),
        api('/tree', { timeoutMs: 15000 }),
        api('/projects', { timeoutMs: 15000 }),
        api('/skills', { timeoutMs: 15000 }),
      ])
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return
      if (isAbortError(e)) return
      const msg = describeWorkbenchError(e)
      setSyncError(msg)
      if (metaRef.current === null) { setLoadError(msg); setLoading(false) }
      else setLoadError(msg)
      return
    }
    if (!aliveRef.current || gen !== genRef.current) return
    const [m, t, p, s] = fetched
    const key = libKeyOf(m)
    if (keyRef.current !== null && key !== keyRef.current) {
      resetForLibrarySwitch()
      keyRef.current = key
    } else {
      keyRef.current = key
    }
    if (!aliveRef.current) return
    const activeGen = genRef.current
    metaRef.current = m
    setMeta(m)
    setLoading(false)
    setLoadError(null)
    setSyncError(null)
    setLastRefreshOkAt(new Date().toISOString())
    if (m && m.configured && m.initialized) {
      setTree(Array.isArray(t?.children) ? t.children : [])
      setProjects(Array.isArray(p?.projects) ? p.projects : [])
      setSkills(Array.isArray(s?.skills) ? s.skills : [])
      revRef.current = typeof m.revision === 'number' ? m.revision : 0
      void fetchChangeHistory(activeGen)
      void refreshEditorFromDisk(activeGen)
      // Keep an already-open search result list consistent with newly indexed
      // content: external file edits bump the revision and land here.
      if (resultsRef.current !== null && queryRef.current.trim()) void runSearchRef.current?.()
    } else {
      revRef.current = -1
      setTree([])
      setProjects([])
      setSkills([])
    }
  }, [fetchChangeHistory, refreshEditorFromDisk, resetForLibrarySwitch])

  const reloadAll = useCallback(async function reloadAllFn(_reason?: string): Promise<void> {
    if (!aliveRef.current) return
    if (reloadingRef.current) { reloadQueuedRef.current = true; return }
    reloadingRef.current = true
    try {
      await doReload()
    } finally {
      reloadingRef.current = false
      if (reloadQueuedRef.current && aliveRef.current) {
        reloadQueuedRef.current = false
        void reloadAllFn('queued')
      } else {
        reloadQueuedRef.current = false
      }
    }
  }, [doReload])

  const mergeStatus = useCallback((res: any) => {
    const prev = metaRef.current
    if (!prev || !res || typeof res !== 'object') return
    const next: any = { ...prev }
    let changed = false
    for (const k of ['lastScanAt', 'lastChangeAt', 'watcher', 'missingRoot', 'initialized'] as const) {
      if (res[k] !== undefined && next[k] !== res[k]) { next[k] = res[k]; changed = true }
    }
    if (changed) {
      metaRef.current = next
      setMeta(next)
    }
  }, [])

  const applyMeta = useCallback((m: any) => {
    if (!aliveRef.current || !m || typeof m !== 'object') return
    const prev = metaRef.current
    const nextKey = libKeyOf(m)
    const prevKey = keyRef.current
    const switched = prevKey !== null && nextKey !== prevKey
    const first = prevKey === null
    if (switched) resetForLibrarySwitch()
    keyRef.current = nextKey
    metaRef.current = m
    let same = false
    try { same = Boolean(prev) && JSON.stringify(prev) === JSON.stringify(m) } catch { same = false }
    if (!same || switched) setMeta(m)
    setLoading(false)
    setLoadError(null)
    setSyncError(null)
    const usable = Boolean(m.configured && m.initialized)
    if (!usable) {
      const hadLibrary = Boolean(prev && prev.configured && prev.initialized)
      if (switched || first || hadLibrary) {
        if (hadLibrary) {
          genRef.current += 1
          logMapRef.current = new Map()
          setChangeLog([]); setChangeLogReset(false)
          setChangeLogState('idle')
          setCategoryFilter('all')
          setShowSetup(false)
        }
        setSettingsOpen(false)
        revRef.current = -1
        setTree([]); setProjects([]); setSkills([]); setEditor(null); setResults(null)
      }
      return
    }
    if (switched || first || revRef.current !== m.revision) {
      void reloadAll(switched ? 'switch' : first ? 'init' : 'revision')
    }
  }, [reloadAll, resetForLibrarySwitch])

  /* ------------------------------- initial load ---------------------------- */

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const m = await api('/meta', { timeoutMs: 12000 })
        if (!aliveRef.current || cancelled) return
        applyMeta(m)
      } catch (e) {
        if (!aliveRef.current || cancelled) return
        setLoadError(describeWorkbenchError(e))
        setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [applyMeta])

  /* --------------------- auto refresh: long poll + meta -------------------- */

  const ready = Boolean(meta && meta.configured && meta.initialized)
  const readyKey = ready && meta ? libKeyOf(meta) : 'none'

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    let longController: AbortController | null = null
    let metaTimer: ReturnType<typeof setTimeout> | null = null
    let sleepTimer: ReturnType<typeof setTimeout> | null = null
    let waking: (() => void) | null = null

    const isHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden'
    const sleep = (ms: number) => new Promise<void>((resolve) => {
      waking = resolve
      sleepTimer = setTimeout(() => { waking = null; sleepTimer = null; resolve() }, ms)
    })
    const wake = () => {
      if (waking) { const w = waking; waking = null; w() }
      if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null }
    }

    const longPoll = async () => {
      while (!cancelled && aliveRef.current) {
        if (isHidden()) { await sleep(2000); continue }
        const since = revRef.current >= 0 ? revRef.current : 0
        const ctrl = new AbortController()
        longController = ctrl
        const started = Date.now()
        try {
          const res = await api(`/changes?since=${encodeURIComponent(String(since))}&wait=${LONG_POLL_WAIT_MS}`, { signal: ctrl.signal, timeoutMs: LONG_POLL_TIMEOUT_MS })
          if (cancelled || !aliveRef.current) break
          if (!res || typeof res !== 'object') { await sleep(1800); continue }
          if (Array.isArray(res.changes) && res.changes.length > 0) mergeChanges(res.changes)
          const respRev = typeof res.revision === 'number' ? res.revision : since
          if (res.reset === true || respRev !== since) {
            await reloadAll('changes')
          } else {
            mergeStatus(res)
          }
          if (Date.now() - started < 800) await sleep(1600)
        } catch (e) {
          if (cancelled || !aliveRef.current) break
          if (isAbortError(e)) { await sleep(250); continue }
          await sleep(2000)
        } finally {
          if (longController === ctrl) longController = null
        }
      }
    }

    const metaTick = async () => {
      if (cancelled || !aliveRef.current) return
      try {
        const m = await api('/meta', { timeoutMs: 12000 })
        if (cancelled || !aliveRef.current) return
        applyMeta(m)
      } catch (e) {
        if (cancelled || !aliveRef.current) return
        if (!isAbortError(e)) {
          const msg = describeWorkbenchError(e)
          setSyncError(msg)
          setLoadError(msg)
        }
      }
      if (!cancelled && aliveRef.current) {
        metaTimer = setTimeout(() => { void metaTick() }, isHidden() ? HIDDEN_POLL_MS : POLL_MS)
      }
    }

    const onVisibility = () => {
      if (cancelled) return
      if (isHidden()) {
        wake()
        try { longController?.abort() } catch { /* ignore */ }
      } else {
        wake()
        try { longController?.abort() } catch { /* ignore */ }
        void reloadAll('visible')
      }
    }

    void longPoll()
    metaTimer = setTimeout(() => { void metaTick() }, POLL_MS)
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      wake()
      if (metaTimer) clearTimeout(metaTimer)
      if (sleepTimer) clearTimeout(sleepTimer)
      try { longController?.abort() } catch { /* ignore */ }
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [ready, readyKey, reloadAll, applyMeta, mergeChanges, mergeStatus])

  const {
    openDoc,
    reloadDoc,
    handleOpFailure,
    saveDoc,
    createDoc,
    createFolder,
    openNewFolderDialog,
    moveDoc,
    deleteDoc,
    createProject,
    setDelivery,
    runSearch,
    syncNow,
    expandSubdirs,
    handleSetupDone,
    switchTab,
  } = useKnowledgeEditor({
    aliveRef, genRef, metaRef, editorRef, openDocSeqRef, savingRef, busyRef, queryRef, includeArchiveRef,
    searchSeqRef, newProjectRef, tabRef, revRef, userInteractedRef, expanding, uiMode, newDocDir, newDocName,
    newFolderParent, newFolderName, setTab, setMobileDetail, setError, setNotice, setSaveError, setEditorNotice,
    setEditor, setSelectedProjectId, setSettingsOpen, setSaving, setShowNewDoc, setNewDocName, setBusy,
    setShowNewFolder, setNewFolderName, setNewFolderParent, setNewProject, setShowNewProject, setDeliveryPick,
    setResults, setSearching, setSyncError, setExpanding, setReconfiguring, setShowSetup, setCategoryFilter,
    runSearchRef, reloadAll,
  })

  /* ------------------------------- intent ---------------------------------- */

  useEffect(() => {
    const onIntent = () => setIntentTick((t) => t + 1)
    const unsubscribe = subscribeKnowledgeIntent(onIntent)
    onIntent()
    return unsubscribe
  }, [])

  useEffect(() => {
    if (!meta || !meta.configured || !meta.initialized) return
    const intent = takePendingIntent()
    if (!intent) return
    setReconfiguring(false)
    setSettingsOpen(false)
    setShowSetup(false)
    setCategoryFilter('all')
    if (intent.projectId) setFocusProjectId(intent.projectId)
    if (intent.tab) {
      setSelectedProjectId(null)
      setTab(intent.tab)
      setMobileDetail(false)
    }
    if (intent.docRel) {
      void openDoc(intent.docRel)
    } else if (intent.projectId) {
      projectReturnRef.current = { tab: 'projects', scrollTop: 0, focusSelector: null }
      setTab('projects')
      setSelectedProjectId(intent.projectId)
      setMobileDetail(false)
    } else if (!intent.tab && !userInteractedRef.current) {
      setSelectedProjectId(null)
      setTab(knowledgeDefaultTab(uiMode))
      setMobileDetail(false)
    }
  }, [intentTick, meta?.configured, meta?.initialized, meta?.root, meta?.libraryId, openDoc, uiMode])

  useEffect(() => {
    if (tab !== 'projects' || selectedProjectId || !focusProjectId || typeof document === 'undefined') return
    const target = Array.from(document.querySelectorAll('[data-nkb-project-id]')).find((el) => el.getAttribute('data-nkb-project-id') === focusProjectId) as HTMLElement | undefined
    if (!target) return
    try { target.scrollIntoView({ block: 'center' }) } catch { /* ignore */ }
    try { target.focus({ preventScroll: true }) } catch { /* ignore */ }
  }, [tab, focusProjectId, projects, selectedProjectId])

  /* -------------------------------- derived -------------------------------- */

  const allFiles = useMemo(() => walkFiles(tree), [tree])
  const allDirs = useMemo(() => walkDirs(tree), [tree])
  const allFileRels = useMemo(() => new Set(allFiles.map((f: any) => String(f.rel))), [allFiles])
  const homeDoc = useMemo(() => allFiles.find((f) => f.rel === '00-总控台/README.md') ?? allFiles.find((f) => f.rel.startsWith('00-总控台/') && f.kind === 'document') ?? null, [allFiles])
  const projectOf = editor ? projects.find((p: any) => editor.rel.startsWith(`${p.rel}/`)) ?? null : null
  const offline = panelOffline(meta)
  const readOnly = panelReadOnly(meta)
  const emptyLibrary = panelEmptyLibrary(meta, tree)
  const scanError = meta?.lastScanError || null
  const overviewModel = useMemo(
    () => buildKnowledgeOverview({ meta, tree, projects, changeLog, changeLogState }),
    [meta, tree, projects, changeLog, changeLogState],
  )
  const filteredTree = useMemo(() => filterKnowledgeTree(tree, categoryFilter), [tree, categoryFilter])
  const visibleResults = useMemo(() => {
    if (results === null) return null
    return filterSearchResultsByCategory(results, categoryFilter, knowledgeCategoryOfRel)
  }, [results, categoryFilter])

  const panelState = derivePanelState(meta, loading)

  useEffect(() => {
    if (panelState === 'unconfigured' || panelState === 'uninitialized') setOnboardingVisible(true)
  }, [panelState])

  // Starred projects are a per-library browser preference (never session pins).
  const libraryKey = libraryKeyOfMeta(meta)
  useEffect(() => {
    const key = libraryKeyOfMeta(metaRef.current)
    starredLibraryKeyRef.current = key
    let starred: string[] = []
    try {
      starred = parseStarredProjects(typeof window === 'undefined' ? null : window.localStorage.getItem(starredStorageKey(key)))
    } catch { starred = [] }
    setStarredProjects(starred)
    setSelectedProjectId(null)
    projectReturnRef.current = null
  }, [libraryKey])

  useEffect(() => {
    if (projectCategoryFilter !== '全部' && !projectCategories(projects).includes(projectCategoryFilter)) {
      setProjectCategoryFilter('全部')
    }
  }, [projects, projectCategoryFilter])

  useEffect(() => {
    if (skillCategoryFilter !== '全部' && !skillCategories(skills).includes(skillCategoryFilter)) {
      setSkillCategoryFilter('全部')
    }
  }, [skills, skillCategoryFilter])

  const tabDefs: Array<{ id: Tab; label: string }> = [
    ...KNOWLEDGE_TAB_DEFS,
  ]

  const reconfigureAllowed = canReconfigureRoot(meta) && !readOnly

  /* --------------------------- overview navigation -------------------------- */

  const panelRoot = () => (typeof document === 'undefined' ? null : document.querySelector('[data-workbench-knowledge-panel]'))

  const drawPanelBodyScrollEl = () => {
    if (typeof document === 'undefined') return null
    const root = document.querySelector('[data-workbench-knowledge-panel]')
    return (root?.querySelector('.wb-page__body') as HTMLElement | null) ?? (root as HTMLElement | null)
  }

  const openProjectDetail = (projectId: string, sourceTab: Tab, focusSelector?: string | null) => {
    if (!projectId) return
    const scrollEl = drawPanelBodyScrollEl()
    projectReturnRef.current = {
      tab: sourceTab,
      scrollTop: scrollEl?.scrollTop ?? 0,
      focusSelector: focusSelector ?? null,
    }
    userInteractedRef.current = true
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    if (sourceTab !== 'projects' && !switchTab('projects')) return
    setFocusProjectId(projectId)
    setSelectedProjectId(projectId)
    setMobileDetail(false)
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        const el = drawPanelBodyScrollEl()
        if (el) el.scrollTop = 0
      }, 0)
    }
  }

  const closeProjectDetail = useCallback(() => {
    const saved = projectReturnRef.current
    setSelectedProjectId(null)
    if (!saved) return
    if (saved.tab !== 'projects') setTab(saved.tab)
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        const scrollEl = drawPanelBodyScrollEl()
        if (scrollEl) scrollEl.scrollTop = saved.scrollTop
        if (saved.focusSelector) {
          try {
            const target = document.querySelector(saved.focusSelector) as HTMLElement | null
            target?.focus({ preventScroll: true })
          } catch { /* best effort */ }
        }
      }, 0)
    }
  }, [])

  const toggleProjectStar = (projectId: string) => {
    const key = starredStorageKey(starredLibraryKeyRef.current || libraryKeyOfMeta(metaRef.current))
    setStarredProjects((prev) => {
      const next = toggleStarredProject(prev, projectId)
      try { window.localStorage.setItem(key, JSON.stringify(next)) } catch { /* preference only */ }
      return next
    })
  }

  const clearLibrarySearch = () => {
    searchSeqRef.current += 1
    setQuery('')
    setResults(null)
    setSearching(false)
  }

  const openEntry = (key: KnowledgeCategory) => {
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    clearLibrarySearch()
    setMobileDetail(false)
    setReconfiguring(false)
    if (key === 'all' || key === 'corpus' || key === 'styles') {
      setCategoryFilter(key)
      setTab('library')
    } else if (key === 'projects') {
      setCategoryFilter('all')
      setTab('projects')
    } else {
      setCategoryFilter('all')
      setTab('recent')
    }
  }

  const openAddMaterial = () => {
    if (readOnly || offline) return
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    clearLibrarySearch()
    setCategoryFilter('all')
    setTab('library')
    setMobileDetail(false)
    setShowNewDoc(true)
  }

  const openSearchMaterial = () => {
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    clearLibrarySearch()
    setCategoryFilter('all')
    setTab('library')
    setMobileDetail(false)
    setTimeout(() => {
      const root = panelRoot()
      const target = root?.querySelector('[data-nkb-search-input]') as HTMLElement | null
      if (target) {
        try { target.focus({ preventScroll: true }) } catch { /* best effort */ }
      }
    }, 0)
  }

  const openHome = () => {
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    setCategoryFilter('all')
    setTab('home')
    setMobileDetail(false)
  }

  const openSkills = () => {
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    setCategoryFilter('all')
    setTab('skills')
    setMobileDetail(false)
  }

  const openSettings = () => {
    setError(null)
    setNotice(null)
    setSettingsOpen(true)
  }

  const closeSettings = () => {
    setSettingsOpen(false)
    setTimeout(() => {
      const root = panelRoot()
      const target = (root?.querySelector('[data-nkb-open-settings]') ?? root?.querySelector('[data-nkb-status-menu]')) as HTMLElement | null
      if (!target) return
      try { target.focus({ preventScroll: true }) } catch { /* best effort */ }
    }, 0)
  }

  const openProjectFromHome = (projectId: string) => {
    openProjectDetail(projectId, 'home', `[data-nkb-home-open-project="${projectId}"]`)
  }

  const openLibraryFromSettings = () => {
    setError(null)
    setNotice(null)
    setMobileDetail(false)
    switchTab('library')
  }

  const startReconfigureFromSettings = () => {
    if (!reconfigureAllowed) return
    if (editorRef.current?.dirty && typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改，重新配置知识库位置将离开当前文档。继续吗？')) return
    setSettingsOpen(false)
    setNotice(null)
    setError(null)
    setReconfiguring(true)
  }

  const closeSetupLanding = () => {
    setShowSetup(false)
    setTimeout(() => {
      const root = panelRoot()
      if (!root) return
      const target = (root.querySelector('[data-nkb-action="setup-root"]') ?? root.querySelector('[data-nkb-reconfigure]')) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
    }, 0)
  }

  const handleRootKeyDown = (event: any) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    const target = event.target as HTMLElement | null
    if (target && typeof target.closest === 'function' && target.closest('.wb-menu, .wb-select__menu, [role="dialog"]')) return
    if (showSetup) {
      event.preventDefault()
      closeSetupLanding()
      return
    }
    if (panelState !== 'ready') return
    if (settingsOpen) {
      event.preventDefault()
      closeSettings()
      return
    }
    if (editorRef.current) {
      if (editorRef.current.dirty) return
      event.preventDefault()
      setEditor(null)
      setSaveError(null)
      setEditorNotice(null)
      return
    }
    if (selectedProjectId && !showNewProject) {
      event.preventDefault()
      closeProjectDetail()
      return
    }
    if (tabRef.current !== 'home') {
      event.preventDefault()
      switchTab('home')
    }
  }

  useEffect(() => {
    if (!showSetup) return
    const timer = setTimeout(() => {
      const root = panelRoot()
      if (!root) return
      const target = (root.querySelector('[data-nkb-root-input]') ?? root.querySelector('[data-nkb-setup-cancel]')) as HTMLElement | null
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

  /* --------------------------------- render -------------------------------- */

  const rootAttrs: any = {
    'data-workbench-knowledge-panel': '',
    'data-nkb-state': panelState,
    'data-nkb-offline': offline ? 'true' : 'false',
    'data-nkb-readonly': readOnly ? 'true' : 'false',
    'data-nkb-empty': emptyLibrary ? 'true' : 'false',
    'data-nkb-revision': meta && typeof meta.revision === 'number' ? String(meta.revision) : '',
    'data-nkb-reconfiguring': reconfiguring ? 'true' : 'false',
    'data-nkb-ui-mode': uiMode,
    'data-nkb-settings-open': settingsOpen ? 'true' : 'false',
    'data-nkb-screen': panelState === 'ready' ? 'workspace' : panelState,
    'data-nkb-category': categoryFilter,
    onKeyDown: handleRootKeyDown,
  }

/* header status / home view derive inside their controlled components */
  const showSettings = panelState === 'ready' && settingsOpen && !showSetup && !reconfiguring
  const showTabs = panelState === 'ready' && !showSetup && !reconfiguring && !settingsOpen
  const headerTabs = tabDefs.map((t) => ({
    key: t.id,
    label: t.label,
    data: {
      'data-nkb-tab': t.id,
      id: `nkb-tab-${t.id}`,
      'aria-controls': `nkb-panel-${t.id}`,
    },
  }))

/* page header and banners live in ./knowledge/panel-chrome */

  const shellClass = 'nkb-root'

  const newDocDirOptions = buildDirOptions(allDirs, newDocDir)
  const projectReturnTab = projectReturnRef.current?.tab ?? null

  const createHomeDoc = async () => {
    setError(null)
    try {
      const content = ['---', 'title: 总控台', '---', '', '# 总控台', '', '## 目标', '', '待补充', '', '## 负责人', '', '待补充', '', '## 下一步', '', '待补充', ''].join('\n')
      const res = await api('/document/create', { method: 'POST', body: { dir: '00-总控台', name: 'README.md', content } })
      await reloadAll('create-home')
      if (res?.rel) await openDoc(res.rel)
    } catch (e) { handleOpFailure(e) }
  }

  const pageHeader = (
    <KnowledgePanelHeader
      uiMode={uiMode}
      meta={meta}
      readOnly={readOnly}
      offline={offline}
      busy={busy}
      showSettings={showSettings}
      showTabs={showTabs}
      showActions={panelState === 'ready' && !showSetup && !reconfiguring && !showSettings}
      headerTabs={headerTabs}
      tab={tab}
      syncNow={syncNow}
      openSettings={openSettings}
      openNewProject={() => { setError(null); if (switchTab('projects')) setShowNewProject(true) }}
      openAddMaterial={openAddMaterial}
      onTabChange={(next) => {
        if (switchTab(next)) {
          setShowSetup(false)
          setReconfiguring(false)
          setMobileDetail(false)
          setSettingsOpen(false)
        }
      }}
      onBack={closeSettings}
    />
  )

  const banners = (
    <KnowledgeBanners
      loadError={loadError}
      offline={offline}
      meta={meta}
      readOnly={readOnly}
      scanError={scanError}
      error={error}
      showNewProject={showNewProject}
      notice={notice}
      splitNotice={splitNotice}
      reloadAll={reloadAll}
      setError={setError}
      setSplitNotice={setSplitNotice}
    />
  )


  if (panelState === 'loading') {
    return (
      <PageShell className={shellClass} {...rootAttrs}>
        {pageHeader}
        <PageBody className="nkb-body">
          <KnowledgeLoadingView />
        </PageBody>
      </PageShell>
    )
  }

  if (panelState === 'error') {
    return (
      <PageShell className={shellClass} {...rootAttrs}>
        {pageHeader}
        <PageBody className="nkb-body">
          <KnowledgeErrorView
            message={loadError || '知识库服务暂时不可用。'}
            onRetry={() => void reloadAll('retry')}
          />
        </PageBody>
      </PageShell>
    )
  }

  if (panelState === 'unconfigured' || panelState === 'uninitialized' || onboardingVisible) {
    return (
      <PageShell className={shellClass} {...rootAttrs}>
        {pageHeader}
        <PageBody className="nkb-body nkb-onboarding-body">
          {banners}
          <KnowledgeOnboarding
            meta={meta}
            pickDirectory={pickDirectory}
            onFinished={async () => { setOnboardingVisible(false); setSelectedProjectId(null); setTab(knowledgeDefaultTab(uiMode)); await reloadAll('onboarding') }}
            onOpenConversation={() => { setOnboardingVisible(false); setSelectedProjectId(null); setTab(knowledgeDefaultTab(uiMode)); void reloadAll('onboarding'); openConversationPanel?.() }}
          />
        </PageBody>
      </PageShell>
    )
  }

  const isLibraryTab = tab === 'library' && !(reconfiguring && reconfigureAllowed) && !showSettings

  return (
    <PageShell className={shellClass} {...rootAttrs}>
      {pageHeader}
      <PageBody fill={isLibraryTab} className="nkb-body">
        {banners}
        {reconfiguring && reconfigureAllowed ? (
          <SetupView
            meta={meta}
            mode="reconfigure"
            onDone={handleSetupDone}
            onCancel={() => setReconfiguring(false)}
            onBack={() => setReconfiguring(false)}
          />
        ) : showSettings ? (
          <KnowledgeSettingsView
            uiMode={uiMode}
            setUiMode={setUiMode}
            meta={meta}
            readOnly={readOnly}
            reconfigureAllowed={reconfigureAllowed}
            openLibraryFromSettings={openLibraryFromSettings}
            startReconfigureFromSettings={startReconfigureFromSettings}
            closeSettings={closeSettings}
            syncNow={syncNow}
            busy={busy}
            switchTab={switchTab}
          />
        ) : (
          <>
            {tab === 'home' ? (
              <div role="tabpanel" id="nkb-panel-home" aria-labelledby="nkb-tab-home" className="nkb-tabpanel" data-nkb-panel="home">
                <HomeView
                  overviewModel={overviewModel}
                  homeView={knowledgeHomeView(uiMode)}
                  emptyLibrary={emptyLibrary}
                  readOnly={readOnly}
                  offline={offline}
                  openAddMaterial={openAddMaterial}
                  openSearchMaterial={openSearchMaterial}
                  openEntry={openEntry}
                  openHome={openHome}
                  openSkills={openSkills}
                  homeDoc={homeDoc}
                  openDoc={openDoc}
                  meta={meta}
                  busy={busy}
                  onCreateHome={createHomeDoc}
                  projects={projects}
                  starredProjects={starredProjects}
                  openProjectFromHome={(id) => openProjectFromHome(id)}
                  expandSubdirs={expandSubdirs}
                  expanding={expanding}
                  switchTab={switchTab}
                  setNewDocDir={setNewDocDir}
                  setTab={setTab}
                  setMobileDetail={setMobileDetail}
                  setShowNewDoc={setShowNewDoc}
                />
              </div>
            ) : null}
            {tab === 'library' ? (
              <div role="tabpanel" id="nkb-panel-library" aria-labelledby="nkb-tab-library" className="nkb-tabpanel nkb-tabpanel--fill" data-nkb-panel="library">
                <div className={`nkb-library nkb-tabpanel--fill ${mobileDetail ? 'nkb-library--detail' : ''}`.trim()} data-nkb-view={mobileDetail ? 'detail' : 'list'}>
                  <div className="nkb-library__split">
                    <LibraryTreeView
                      categoryFilter={categoryFilter}
                      setCategoryFilter={setCategoryFilter}
                      query={query}
                      setQuery={setQuery}
                      runSearch={runSearch}
                      showNewDoc={showNewDoc}
                      setShowNewDoc={setShowNewDoc}
                      readOnly={readOnly}
                      showNewFolder={showNewFolder}
                      setShowNewFolder={setShowNewFolder}
                      openNewFolderDialog={openNewFolderDialog}
                      searching={searching}
                      includeArchive={includeArchive}
                      setIncludeArchive={setIncludeArchive}
                      results={results}
                      clearLibrarySearch={clearLibrarySearch}
                      visibleResults={visibleResults}
                      filteredTree={filteredTree}
                      tree={tree}
                      editor={editor}
                      openDoc={openDoc}
                    />
                    <section className="nkb-panel nkb-library__main" data-nkb-detail="">
                      <EditorPane
                        editor={editor}
                        meta={meta}
                        saving={saving}
                        busy={busy}
                        readOnly={readOnly}
                        saveError={saveError}
                        notice={editorNotice}
                        projectOf={projectOf}
                        allDirs={allDirs}
                        knownFiles={allFileRels}
                        openInSidebar={splitAvailable ? openInSidebar : undefined}
                        onOpenFile={(rel) => { void openDoc(rel) }}
                        onChange={(value) => setEditor((cur) => cur ? { ...cur, content: value, dirty: value !== cur.saved } : cur)}
                        onSave={() => void saveDoc()}
                        onReload={() => void reloadDoc()}
                        onDiscard={() => {
                          const cur = editorRef.current
                          if (!cur) return
                          if (cur.dirty && typeof window !== 'undefined' && !window.confirm('放弃未保存的更改并重新载入磁盘版本？')) return
                          void reloadDoc()
                        }}
                        onDelete={() => { if (editor) void deleteDoc(editor.rel) }}
                        onMove={(toDir, newName) => editor ? moveDoc(editor.rel, toDir, newName) : Promise.resolve(false)}
                        onSetDelivery={projectOf ? () => { if (editor) void setDelivery(projectOf.id, editor.rel) } : undefined}
                        onBack={() => setMobileDetail(false)}
                      />
                    </section>
                  </div>
                </div>
                <NewDocDialog
                  showNewDoc={showNewDoc}
                  readOnly={readOnly}
                  busy={busy}
                  setShowNewDoc={setShowNewDoc}
                  createDoc={createDoc}
                  newDocDir={newDocDir}
                  setNewDocDir={setNewDocDir}
                  newDocName={newDocName}
                  setNewDocName={setNewDocName}
                  newDocDirOptions={newDocDirOptions}
                />
                <NewFolderDialog
                  showNewFolder={showNewFolder}
                  readOnly={readOnly}
                  busy={busy}
                  allDirs={allDirs}
                  setShowNewFolder={setShowNewFolder}
                  newFolderParent={newFolderParent}
                  setNewFolderParent={setNewFolderParent}
                  newFolderName={newFolderName}
                  setNewFolderName={setNewFolderName}
                  createFolder={createFolder}
                />
              </div>
            ) : null}
            {tab === 'projects' ? (
              <div role="tabpanel" id="nkb-panel-projects" aria-labelledby="nkb-tab-projects" className="nkb-tabpanel" data-nkb-panel="projects">
                <ProjectsView
                  projects={projects}
                  allFiles={allFiles}
                  changeLog={changeLog}
                  readOnly={readOnly}
                  busy={busy}
                  error={error}
                  setError={setError}
                  starredProjects={starredProjects}
                  selectedProjectId={selectedProjectId}
                  focusProjectId={focusProjectId}
                  projectCategoryFilter={projectCategoryFilter}
                  setProjectCategoryFilter={setProjectCategoryFilter}
                  projectQuery={projectQuery}
                  setProjectQuery={setProjectQuery}
                  projectSort={projectSort}
                  setProjectSort={setProjectSort}
                  projectReturnTab={projectReturnTab}
                  closeProjectDetail={closeProjectDetail}
                  openProjectDetail={openProjectDetail}
                  toggleProjectStar={toggleProjectStar}
                  openDoc={openDoc}
                  deliveryPick={deliveryPick}
                  setDeliveryPick={setDeliveryPick}
                  setDelivery={setDelivery}
                  newProject={newProject}
                  setNewProject={setNewProject}
                  showNewProject={showNewProject}
                  setShowNewProject={setShowNewProject}
                  createProject={createProject}
                  meta={meta}
                />
              </div>
            ) : null}
            {tab === 'skills' ? (
              <div role="tabpanel" id="nkb-panel-skills" aria-labelledby="nkb-tab-skills" className="nkb-tabpanel" data-nkb-panel="skills">
                <SkillsView
                  uiMode={uiMode}
                  skills={skills}
                  skillCategoryFilter={skillCategoryFilter}
                  setSkillCategoryFilter={setSkillCategoryFilter}
                  skillQuery={skillQuery}
                  setSkillQuery={setSkillQuery}
                  openDoc={openDoc}
                />
              </div>
            ) : null}
            {tab === 'recent' ? (
              <div role="tabpanel" id="nkb-panel-recent" aria-labelledby="nkb-tab-recent" className="nkb-tabpanel" data-nkb-panel="recent">
                <RecentView
                  projects={projects}
                  skills={skills}
                  meta={meta}
                  error={error}
                  syncError={syncError}
                  readOnly={readOnly}
                  busy={busy}
                  changeLog={changeLog}
                  changeLogReset={changeLogReset}
                  lastRefreshOkAt={lastRefreshOkAt}
                  recentKindFilter={recentKindFilter}
                  setRecentKindFilter={setRecentKindFilter}
                  recentQuery={recentQuery}
                  setRecentQuery={setRecentQuery}
                  syncDetailsOpen={syncDetailsOpen}
                  setSyncDetailsOpen={setSyncDetailsOpen}
                  allFileRels={allFileRels}
                  syncNow={syncNow}
                  openDoc={openDoc}
                  switchTab={switchTab}
                  openProjectDetail={openProjectDetail}
                />
              </div>
            ) : null}
          </>
        )}
      </PageBody>
    </PageShell>
  )
}

/* conversation sidebar lives in ./knowledge/sidebar-panel; reader tab in ./knowledge/reader-tab */

export const apply = createApply({
  KnowledgePanel,
  KnowledgeGlyph,
  KnowledgeSummary,
  KnowledgePanelTab,
  KnowledgeComposerButton,
  KnowledgeSourcesTail,
  ReaderTab,
  ReaderTabTitle,
})
