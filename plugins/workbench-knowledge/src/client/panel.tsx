/**
 * 知识库 V2 面板组件（仅新增，不改动官方对话）。
 *
 * 导出四个原生扩展位组件：
 *   - KnowledgePanelTab：原生右侧栏独立标签页（列表 / 启用开关 / 内联引导）
 *   - KnowledgeComposerButton：输入区紧凑书本按钮（仅打开面板，不自绘浮层）
 *   - KnowledgeSummary：会话摘要区紧凑替代面板
 *   - KnowledgeSourcesTail：轮次末尾的本轮检索来源（无命中不渲染）
 *
 * 所有数据来自同源 `/api/workbench-knowledge/*` 路由；无示例数据、无自动切换，
 * 会话信息始终基于传入的真实 sessionId。
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconEllipsisOutlineRegular,
  IconFolderOpenRegular,
  IconPlusOutlineRegular,
  IconSettingsOutlineRegular,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Banner,
  Button,
  Chip,
  EmptyState,
  IconButton,
  MenuButton,
  Pressable,
  SearchField,
  SideSheet,
  SkeletonRows,
} from '../../../../shared/workbench-ui/client/ui'
import {
  createApiClient,
  describeWorkbenchError,
  isAbortError,
} from '../../../../shared/workbench-ui/client/api'
import { KnowledgeOnboarding } from './onboarding'

const API_PREFIX = '/api/workbench-knowledge'
const PANEL_KEY = 'no996.workbench-knowledge'
const PANEL_POLL_MS = 3000
const COMPOSER_POLL_MS = 3500
const HIDDEN_POLL_MS = 12000
const SELECTION_EVENT = 'no996:knowledge-selection-changed'

const api = createApiClient(API_PREFIX, {
  networkMessage: '无法连接到知识库服务，请确认当前 DSH Host 仍在运行。',
  readFailedMessage: '读取知识库响应失败，请稍后重试。',
  forbiddenMessage: '当前身份无权访问该知识库。',
  notFoundMessage: '知识库接口未挂载（404），请确认插件版本与工作台匹配。',
})

/* --------------------------------- types --------------------------------- */

type KnowledgeStatus = {
  initialized?: boolean
  docsCount?: number | null
  readOnly?: boolean
  missingRoot?: boolean
  lastScanError?: string | null
  indexing?: unknown
}

type KnowledgeLibrary = {
  id: string
  name: string
  root?: string
  mode?: string
  structure?: string
  active?: boolean
  status?: KnowledgeStatus | null
}

type SelectionResponse = {
  sessionId?: string
  enabled: boolean
  libraryId: string | null
  library: KnowledgeLibrary | null
  libraries: KnowledgeLibrary[]
}

type SourceItem = {
  id?: string
  rel?: string
  title: string
  libraryId?: string
  libraryName?: string
  hash?: string
  excerpt: string
}

/* ------------------------------- normalizers ----------------------------- */

function normalizeLibrary(raw: any): KnowledgeLibrary | null {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id) return null
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : '未命名知识库'
  return {
    id: raw.id,
    name,
    root: typeof raw.root === 'string' ? raw.root : undefined,
    mode: typeof raw.mode === 'string' ? raw.mode : undefined,
    structure: typeof raw.structure === 'string' ? raw.structure : undefined,
    active: raw.active === true,
    status: raw.status && typeof raw.status === 'object' ? raw.status as KnowledgeStatus : null,
  }
}

function normalizeLibraries(raw: unknown): KnowledgeLibrary[] {
  if (!Array.isArray(raw)) return []
  const out: KnowledgeLibrary[] = []
  for (const item of raw) {
    const lib = normalizeLibrary(item)
    if (lib && !out.some((existing) => existing.id === lib.id)) out.push(lib)
  }
  return out
}

function normalizeSelection(raw: any, fallbackLibraries: KnowledgeLibrary[] = []): SelectionResponse {
  const libraries = Array.isArray(raw?.libraries) ? normalizeLibraries(raw.libraries) : fallbackLibraries
  const libraryRaw = normalizeLibrary(raw?.library)
  const rawId = typeof raw?.libraryId === 'string' && raw.libraryId ? raw.libraryId : null
  const library = libraryRaw ?? (rawId ? libraries.find((lib) => lib.id === rawId) ?? null : null)
  return {
    sessionId: typeof raw?.sessionId === 'string' ? raw.sessionId : undefined,
    enabled: raw?.enabled === true,
    libraryId: rawId ?? libraryRaw?.id ?? null,
    library,
    libraries,
  }
}

function isInitialized(lib: KnowledgeLibrary | null | undefined): boolean {
  if (!lib) return false
  if (!lib.status) return true
  return lib.status.initialized !== false
}

function isReadOnly(lib: KnowledgeLibrary | null | undefined): boolean {
  return lib?.mode === 'readonly' || lib?.status?.readOnly === true
}

function isIndexing(lib: KnowledgeLibrary | null | undefined): boolean {
  return Boolean(lib?.status?.indexing)
}

function isMissingRoot(lib: KnowledgeLibrary | null | undefined): boolean {
  return lib?.status?.missingRoot === true
}

function scanErrorOf(lib: KnowledgeLibrary | null | undefined): string {
  const raw = lib?.status?.lastScanError
  return typeof raw === 'string' && raw.trim() ? raw.trim() : ''
}

function docsCountOf(lib: KnowledgeLibrary | null | undefined): number | null {
  const raw = lib?.status?.docsCount
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : null
}

function normalizeSourceItems(raw: unknown): SourceItem[] {
  if (!Array.isArray(raw)) return []
  const out: SourceItem[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const item = entry as Record<string, unknown>
    const rel = typeof item.rel === 'string' && item.rel.trim() ? item.rel.trim() : undefined
    const rawTitle = typeof item.title === 'string' ? item.title.trim() : ''
    const title = rawTitle || (rel ? rel.split('/').pop() || rel : '未命名资料')
    out.push({
      id: typeof item.id === 'string' && item.id ? item.id : undefined,
      rel,
      title,
      libraryId: typeof item.libraryId === 'string' && item.libraryId ? item.libraryId : undefined,
      libraryName: typeof item.libraryName === 'string' && item.libraryName.trim() ? item.libraryName.trim() : undefined,
      hash: typeof item.hash === 'string' && item.hash ? item.hash : undefined,
      excerpt: typeof item.excerpt === 'string' ? item.excerpt.trim() : '',
    })
  }
  return out
}

/* ----------------------------- cross-surface sync ------------------------ */

function emitSelectionChanged(sessionId: string): void {
  if (!sessionId || typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent(SELECTION_EVENT, { detail: { sessionId } }))
  } catch { /* in-memory fallback is the poll */ }
}

function subscribeSelectionChanged(handler: (sessionId: string) => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onEvent = (event: Event) => {
    const detail = (event as CustomEvent<{ sessionId?: string }>).detail
    const sid = typeof detail?.sessionId === 'string' ? detail.sessionId : ''
    if (sid) handler(sid)
  }
  window.addEventListener(SELECTION_EVENT, onEvent)
  return () => window.removeEventListener(SELECTION_EVENT, onEvent)
}

/* --------------------------------- glyph --------------------------------- */

function KnowledgeBookGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-nkb-book-glyph=""
    >
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      <path d="M9 7.5h6.5M9 11h4.5" />
    </svg>
  )
}

function libraryChips(lib: KnowledgeLibrary): Array<{ key: string; label: string; tone: 'accent' | 'warn' | 'danger'; title?: string }> {
  const chips: Array<{ key: string; label: string; tone: 'accent' | 'warn' | 'danger'; title?: string }> = []
  if (isIndexing(lib)) chips.push({ key: 'indexing', label: '正在索引', tone: 'accent', title: '后台正在建立或更新索引' })
  if (!isInitialized(lib)) chips.push({ key: 'uninitialized', label: '未初始化', tone: 'warn' })
  if (isReadOnly(lib)) chips.push({ key: 'readonly', label: '只读', tone: 'warn', title: '只读模式：可检索，不可写入' })
  if (isMissingRoot(lib)) chips.push({ key: 'missing', label: '目录失联', tone: 'danger', title: '知识库目录暂时无法访问' })
  const err = scanErrorOf(lib)
  if (err) chips.push({ key: 'scan-error', label: '索引异常', tone: 'danger', title: err })
  return chips
}

/* ---------------------------- panel: library row ------------------------- */

function PanelLibraryRow({
  lib,
  active,
  selectable,
  busy,
  canManage,
  onSelect,
  onInit,
  onActivate,
  onManage,
}: {
  lib: KnowledgeLibrary
  active: boolean
  selectable: boolean
  busy: boolean
  canManage: boolean
  onSelect: (lib: KnowledgeLibrary) => void
  onInit: (lib: KnowledgeLibrary) => void
  onActivate: (lib: KnowledgeLibrary) => void
  onManage: (lib: KnowledgeLibrary) => void
}) {
  const initialized = isInitialized(lib)
  const docs = docsCountOf(lib)
  const err = scanErrorOf(lib)
  const chips = libraryChips(lib)
  const statusTokens = [
    initialized ? 'initialized' : 'uninitialized',
    isIndexing(lib) ? 'indexing' : '',
    isReadOnly(lib) ? 'readonly' : '',
    isMissingRoot(lib) ? 'missing-root' : '',
    err ? 'scan-error' : '',
    lib.active ? 'active' : '',
  ].filter(Boolean).join(' ')

  return (
    <div
      className={`nkb-panel-item ${active ? 'is-active' : ''} ${initialized ? '' : 'is-uninitialized'}`.replace(/\s+/g, ' ').trim()}
      data-nkb-kb-item={lib.id}
      data-nkb-panel-library-row={lib.id}
      data-nkb-kb-status={statusTokens}
      data-nkb-kb-active={active ? 'true' : 'false'}
    >
      <Pressable
        className="nkb-panel-item-main"
        role="radio"
        aria-checked={active}
        aria-label={initialized ? `使用知识库 ${lib.name}` : `${lib.name}（尚未初始化）`}
        disabled={!selectable || !initialized}
        onClick={() => onSelect(lib)}
        data-nkb-panel-library-select={lib.id}
      >
        <span className={`nkb-panel-radio ${active ? 'is-on' : ''}`.trim()} aria-hidden="true">
          <span className="nkb-panel-radio-dot" />
        </span>
        <span className="nkb-panel-item-text">
          <span className="nkb-panel-item-name" title={lib.name}>{lib.name}</span>
          <span className="nkb-panel-item-meta">
            {docs !== null ? <span className="nkb-panel-item-docs">{docs} 份文档</span> : null}
            {active ? <span className="nkb-panel-item-current">当前启用</span> : null}
          </span>
          {chips.length > 0 ? (
            <span className="nkb-panel-chips">
              {chips.map((chip) => (
                <Chip
                  key={chip.key}
                  tone={chip.tone}
                  title={chip.title}
                  className={`nkb-panel-chip nkb-panel-chip--${chip.tone}`}
                >
                  {chip.label}
                </Chip>
              ))}
            </span>
          ) : null}
          {err ? <span className="nkb-panel-item-error" title={err}>{err}</span> : null}
        </span>
      </Pressable>
      <div className="nkb-panel-item-side">
        {!initialized ? (
          <Button
            variant="outline"
            size="sm"
            className="nkb-panel-init-btn"
            disabled={busy}
            onClick={() => onInit(lib)}
            data-nkb-panel-library-init={lib.id}
          >
            初始化
          </Button>
        ) : (
          <MenuButton
            className="nkb-panel-more"
            items={[
              {
                key: 'manage',
                label: '管理知识库',
                icon: <IconSettingsOutlineRegular size={15} />,
                disabled: !canManage,
                onSelect: () => onManage(lib),
                data: { 'data-nkb-kb-manage': lib.id },
              },
              {
                key: 'activate',
                label: lib.active ? '已是当前面板库' : '设为当前面板库',
                icon: <IconFolderOpenRegular size={15} />,
                disabled: busy || lib.active === true,
                onSelect: () => onActivate(lib),
                data: { 'data-nkb-kb-activate': lib.id },
              },
            ]}
            icon={<IconEllipsisOutlineRegular size={15} />}
            tooltip={`${lib.name} · 更多操作`}
            variant="ghost"
            size="sm"
            align="end"
            menuWidth={184}
            triggerData={{ 'data-nkb-kb-more': lib.id }}
            menuData={{ 'data-nkb-kb-menu': lib.id }}
          />
        )}
      </div>
    </div>
  )
}

/* --------------------------- 1) right-sidebar tab ------------------------- */

export function KnowledgePanelTab({
  sessionId,
  layout,
  pickDirectory,
}: {
  sessionId?: string
  layout?: any
  pickDirectory?: () => Promise<string | null>
}): JSX.Element {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const [libraries, setLibraries] = useState<KnowledgeLibrary[]>([])
  const [selection, setSelection] = useState<SelectionResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadedOnce, setLoadedOnce] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [onboarding, setOnboarding] = useState<{ intent: 'init' | 'connect'; meta: any } | null>(null)
  const [onboardingBusy, setOnboardingBusy] = useState<'init' | 'connect' | null>(null)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const busyRef = useRef(false)
  const sidRef = useRef(sid)
  const refreshRef = useRef<(mode?: 'poll' | 'initial') => void>(() => {})
  sidRef.current = sid

  const fetchSnapshot = useCallback(async (): Promise<void> => {
    const seq = ++seqRef.current
    const currentSid = sid
    try {
      let next: SelectionResponse
      if (currentSid) {
        const raw = await api('/session/selection/get', {
          method: 'POST',
          body: { sessionId: currentSid },
          timeoutMs: 12000,
        })
        next = normalizeSelection(raw)
      } else {
        const raw = await api('/libraries', { timeoutMs: 12000 })
        const libs = normalizeLibraries(raw?.libraries)
        const activeId = typeof raw?.activeId === 'string' ? raw.activeId : null
        next = {
          sessionId: undefined,
          enabled: false,
          libraryId: activeId,
          library: activeId ? libs.find((lib) => lib.id === activeId) ?? null : null,
          libraries: libs,
        }
      }
      if (!aliveRef.current || seq !== seqRef.current) return
      setSelection(next)
      setLibraries(next.libraries)
      setLoadError(null)
      setLoading(false)
      setLoadedOnce(true)
    } catch (err) {
      if (!aliveRef.current || seq !== seqRef.current || isAbortError(err)) return
      setLoadError(describeWorkbenchError(err, '读取知识库信息失败，请稍后重试。'))
      setLoading(false)
      setLoadedOnce(true)
    }
  }, [sid])

  useEffect(() => {
    aliveRef.current = true
    seqRef.current += 1
    busyRef.current = false
    setSelection(null)
    setLibraries([])
    setLoadError(null)
    setActionError(null)
    setNotice(null)
    setBusy(null)
    setQuery('')
    setOnboarding(null)
    setOnboardingBusy(null)
    setLoadedOnce(false)
    setLoading(true)

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let inFlight = false
    let again = false

    const schedule = () => {
      if (cancelled) return
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
      timer = setTimeout(() => {
        timer = null
        void run()
      }, hidden ? HIDDEN_POLL_MS : PANEL_POLL_MS)
    }
    const run = async () => {
      if (cancelled) return
      if (inFlight) {
        again = true
        return
      }
      inFlight = true
      try {
        await fetchSnapshot()
      } finally {
        inFlight = false
        if (cancelled) return
        if (again) {
          again = false
          void run()
        } else {
          schedule()
        }
      }
    }

    refreshRef.current = (mode = 'poll') => {
      if (cancelled) return
      if (mode === 'initial' && !inFlight) {
        setLoadedOnce(false)
        setLoading(true)
      }
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      if (inFlight) again = true
      else void run()
    }
    refreshRef.current('initial')

    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') refreshRef.current('poll')
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    const offSelection = subscribeSelectionChanged((changedSid) => {
      if (changedSid === sid) refreshRef.current('poll')
    })

    return () => {
      cancelled = true
      aliveRef.current = false
      seqRef.current += 1
      if (timer) clearTimeout(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      offSelection()
      refreshRef.current = () => {}
    }
  }, [sid, fetchSnapshot])

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => {
      if (aliveRef.current) setNotice(null)
    }, 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const applySelection = useCallback((res: SelectionResponse) => {
    seqRef.current += 1
    setSelection(res)
    setLibraries(res.libraries)
    setLoadError(null)
    setLoading(false)
    setLoadedOnce(true)
  }, [])

  const handleToggle = useCallback(async () => {
    if (!sid || busyRef.current) return
    const next = !(selection?.enabled === true)
    busyRef.current = true
    setBusy('toggle')
    setActionError(null)
    setNotice(null)
    try {
      const raw = await api('/session/selection/set', {
        method: 'POST',
        body: { sessionId: sid, enabled: next },
        timeoutMs: 15000,
      })
      if (!aliveRef.current || sidRef.current !== sid) return
      const res = normalizeSelection(raw, libraries)
      applySelection(res)
      const name = res.library?.name
      setNotice(next ? (name ? `已为当前对话启用：${name}` : '已为当前对话启用知识库') : '已停用当前对话的知识库')
      emitSelectionChanged(sid)
    } catch (err) {
      if (!aliveRef.current || sidRef.current !== sid || isAbortError(err)) return
      setActionError(describeWorkbenchError(err, '切换知识库启用状态失败，请稍后重试。'))
      refreshRef.current('poll')
    } finally {
      busyRef.current = false
      if (aliveRef.current) setBusy(null)
    }
  }, [sid, selection, libraries, applySelection])

  const handleSelect = useCallback(async (lib: KnowledgeLibrary) => {
    if (!sid || busyRef.current || !isInitialized(lib)) return
    busyRef.current = true
    setBusy(`select:${lib.id}`)
    setActionError(null)
    setNotice(null)
    try {
      const raw = await api('/session/selection/set', {
        method: 'POST',
        body: { sessionId: sid, libraryId: lib.id, enabled: true },
        timeoutMs: 15000,
      })
      if (!aliveRef.current || sidRef.current !== sid) return
      const res = normalizeSelection(raw, libraries)
      applySelection(res)
      setNotice(`当前对话已切换到：${res.library?.name ?? lib.name}`)
      emitSelectionChanged(sid)
    } catch (err) {
      if (!aliveRef.current || sidRef.current !== sid || isAbortError(err)) return
      setActionError(describeWorkbenchError(err, '切换知识库失败，请稍后重试。'))
      refreshRef.current('poll')
    } finally {
      busyRef.current = false
      if (aliveRef.current) setBusy(null)
    }
  }, [sid, libraries, applySelection])

  const handleActivate = useCallback(async (lib: KnowledgeLibrary) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(`activate:${lib.id}`)
    setActionError(null)
    setNotice(null)
    try {
      await api('/libraries/activate', {
        method: 'POST',
        body: { id: lib.id },
        timeoutMs: 15000,
      })
      if (!aliveRef.current) return
      setNotice(`已设为当前面板库：${lib.name}`)
      refreshRef.current('poll')
    } catch (err) {
      if (!aliveRef.current || isAbortError(err)) return
      setActionError(describeWorkbenchError(err, '切换当前面板库失败，请稍后重试。'))
    } finally {
      busyRef.current = false
      if (aliveRef.current) setBusy(null)
    }
  }, [])

  const startOnboarding = useCallback(async (intent: 'init' | 'connect') => {
    if (onboardingBusy) return
    setOnboardingBusy(intent)
    setActionError(null)
    try {
      const meta = await api('/meta', { timeoutMs: 12000 })
      if (!aliveRef.current) return
      setOnboarding({ intent, meta })
    } catch (err) {
      if (!aliveRef.current || isAbortError(err)) return
      setActionError(describeWorkbenchError(err, '读取知识库设置失败，请稍后重试。'))
    } finally {
      if (aliveRef.current) setOnboardingBusy(null)
    }
  }, [onboardingBusy])

  const finishOnboarding = useCallback(() => {
    if (!aliveRef.current) return
    setOnboarding(null)
    setActionError(null)
    refreshRef.current('poll')
    if (sid) emitSelectionChanged(sid)
  }, [sid])

  const closeOnboarding = useCallback(() => {
    setOnboarding(null)
  }, [])

  const canManage = Boolean(layout && typeof layout.selectPanel === 'function')
  const openManage = useCallback(() => {
    if (!canManage) return
    try {
      const result = layout.selectPanel(PANEL_KEY)
      if (result && typeof result.catch === 'function') {
        result.catch((err: unknown) => {
          if (aliveRef.current) setActionError(describeWorkbenchError(err, '打开知识库管理页失败，请稍后重试。'))
        })
      }
    } catch (err) {
      if (aliveRef.current) setActionError(describeWorkbenchError(err, '打开知识库管理页失败，请稍后重试。'))
    }
  }, [layout, canManage])

  const enabled = selection?.enabled === true
  const selectedId = selection?.libraryId ?? null
  const currentLib = selection?.library ?? (selectedId ? libraries.find((lib) => lib.id === selectedId) ?? null : null)
  const filterText = query.trim().toLowerCase()
  const filteredLibraries = filterText
    ? libraries.filter((lib) => lib.name.toLowerCase().includes(filterText))
    : libraries
  const canSwitch = Boolean(sid) && loadedOnce && selection !== null && !busy && (enabled || libraries.some((lib) => isInitialized(lib)))
  const toggleDisabled = !canSwitch
  const canSelectBase = Boolean(sid) && !busy

  let panelState = 'disabled'
  if (!sid) panelState = 'no-session'
  else if (loading && !selection) panelState = 'loading'
  else if (loadError && !selection) panelState = 'error'
  else if (libraries.length === 0) panelState = 'empty'
  else if (enabled) panelState = 'enabled'

  const toggleLabel = !sid
    ? '当前没有会话，无法启用知识库'
    : enabled
      ? '当前对话已启用知识库，点击停用'
      : '当前对话未启用知识库，点击启用'
  const onboardingTitle = onboarding?.intent === 'connect' ? '连接已有知识库' : '添加知识库'

  return (
    <div
      className="nkb-panel-root wb-ui"
      data-nkb-panel=""
      data-nkb-panel-tab=""
      data-nkb-panel-ready={loadedOnce ? 'true' : 'false'}
      data-nkb-panel-state={panelState}
      data-nkb-panel-session={sid}
      data-nkb-panel-enabled={enabled ? 'true' : 'false'}
      data-nkb-panel-library={selectedId ?? ''}
      role="region"
      aria-label="知识库面板"
    >
      <header className="nkb-panel-head">
        <span className="nkb-panel-head-icon" aria-hidden="true"><KnowledgeBookGlyph size={18} /></span>
        <h2 className="nkb-panel-title">知识库</h2>
        <div className={`nkb-panel-head-side ${enabled ? 'is-on' : ''}`.trim()}>
          <span className="nkb-panel-head-label">当前对话</span>
          <span className="nkb-panel-head-state">{enabled ? '已启用' : '未启用'}</span>
          <Pressable
            className={`nkb-panel-switch ${enabled ? 'is-on' : ''}`.trim()}
            role="switch"
            aria-checked={enabled}
            aria-label={toggleLabel}
            disabled={toggleDisabled}
            onClick={() => { void handleToggle() }}
            data-nkb-panel-toggle=""
          >
            <span className="nkb-panel-switch-thumb" aria-hidden="true" />
          </Pressable>
        </div>
      </header>

      <div className="nkb-panel-body">
        {loadError && selection ? (
          <Banner
            tone="warn"
            role="status"
            data-nkb-panel-stale=""
            action={<Button variant="ghost" size="sm" onClick={() => refreshRef.current('poll')} data-nkb-panel-retry="">重试</Button>}
          >
            状态刷新失败：{loadError}
          </Banner>
        ) : null}
        {!sid ? (
          <Banner tone="info" role="status" data-nkb-panel-no-session="">
            当前没有会话。请先新建或选择一个对话，再启用知识库。
          </Banner>
        ) : null}
        {actionError ? (
          <Banner
            tone="error"
            role="alert"
            data-nkb-panel-error=""
            action={<Button variant="ghost" size="sm" onClick={() => setActionError(null)} data-nkb-panel-error-dismiss="">关闭</Button>}
          >
            {actionError}
          </Banner>
        ) : null}
        {notice ? (
          <div className="nkb-panel-notice" role="status" aria-live="polite" data-nkb-panel-notice="">{notice}</div>
        ) : null}

        {loading && !selection && !loadError ? (
          <div className="nkb-panel-loading" data-nkb-panel-loading="">
            <SkeletonRows rows={4} label="正在读取知识库列表…" />
          </div>
        ) : null}

        {loadError && !selection ? (
          <div className="nkb-panel-error" data-nkb-panel-error-view="">
            <Banner
              tone="error"
              role="alert"
              action={<Button variant="ghost" size="sm" onClick={() => refreshRef.current('initial')} data-nkb-panel-retry="">重试</Button>}
            >
              无法读取知识库：{loadError}
            </Banner>
          </div>
        ) : null}

        {selection ? (
          libraries.length === 0 ? (
            <div className="nkb-panel-empty">
              <EmptyState
                icon={<KnowledgeBookGlyph size={20} />}
                title="还没有可用的知识库"
                hint="添加一个新的知识库，或连接已有的本地知识库文件夹。启用后，当前对话会自动检索其中的资料。"
                action={(
                  <div className="nkb-panel-empty-actions">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<IconPlusOutlineRegular size={14} />}
                      loading={onboardingBusy === 'init'}
                      disabled={onboardingBusy !== null}
                      onClick={() => { void startOnboarding('init') }}
                      data-nkb-panel-empty-add=""
                    >
                      初始化知识库
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<IconFolderOpenRegular size={14} />}
                      loading={onboardingBusy === 'connect'}
                      disabled={onboardingBusy !== null}
                      onClick={() => { void startOnboarding('connect') }}
                      data-nkb-panel-empty-connect=""
                    >
                      连接已有知识库
                    </Button>
                  </div>
                )}
                data-nkb-panel-empty=""
              />
            </div>
          ) : (
            <>
              {libraries.length > 1 ? (
                <SearchField
                  className="nkb-panel-search"
                  size="sm"
                  fullWidth
                  value={query}
                  onChange={setQuery}
                  placeholder="搜索知识库名称…"
                  ariaLabel="搜索知识库名称"
                  clearLabel="清除搜索"
                  inputData={{ 'data-nkb-panel-search': '' }}
                />
              ) : null}
              {filteredLibraries.length === 0 ? (
                <div className="nkb-panel-nomatch" data-nkb-panel-no-match="">
                  <p>没有匹配「{query.trim()}」的知识库。</p>
                  <Button variant="ghost" size="sm" onClick={() => setQuery('')}>清除搜索</Button>
                </div>
              ) : (
                <div className="nkb-panel-list" role="radiogroup" aria-label="可用知识库">
                  {filteredLibraries.map((lib) => (
                    <PanelLibraryRow
                      key={lib.id}
                      lib={lib}
                      active={enabled && selectedId === lib.id}
                      selectable={canSelectBase}
                      busy={Boolean(busy)}
                      canManage={canManage}
                      onSelect={(target) => { void handleSelect(target) }}
                      onInit={() => { void startOnboarding('init') }}
                      onActivate={(target) => { void handleActivate(target) }}
                      onManage={() => openManage()}
                    />
                  ))}
                </div>
              )}
            </>
          )
        ) : null}

        {selection && libraries.length > 0 && !enabled ? (
          <p className="nkb-panel-hint" data-nkb-panel-hint="">
            {sid
              ? '选择一个已就绪的知识库，即可为当前对话启用检索。'
              : '知识库将仅作用于单个对话；进入对话后再启用。'}
          </p>
        ) : null}
        {enabled && currentLib && (isReadOnly(currentLib) || isMissingRoot(currentLib) || scanErrorOf(currentLib)) ? (
          <p className="nkb-panel-hint nkb-panel-hint--warn" data-nkb-panel-warn-hint="">
            {isMissingRoot(currentLib)
              ? '当前启用的知识库目录暂时失联，恢复后会自动继续检索。'
              : scanErrorOf(currentLib)
                ? `当前启用的知识库索引异常：${scanErrorOf(currentLib)}`
                : '当前启用的知识库为只读模式：可检索，不可写入。'}
          </p>
        ) : null}
      </div>

      <footer className="nkb-panel-foot">
        <div className="nkb-panel-foot-row">
          <Button
            variant="primary"
            size="sm"
            className="nkb-panel-foot-btn"
            icon={<IconPlusOutlineRegular size={14} />}
            loading={onboardingBusy === 'init'}
            disabled={onboardingBusy !== null}
            onClick={() => { void startOnboarding('init') }}
            data-nkb-panel-add=""
          >
            添加知识库
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="nkb-panel-foot-btn"
            icon={<IconFolderOpenRegular size={14} />}
            loading={onboardingBusy === 'connect'}
            disabled={onboardingBusy !== null}
            onClick={() => { void startOnboarding('connect') }}
            data-nkb-panel-connect=""
          >
            连接已有知识库
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="nkb-panel-manage"
          icon={<IconSettingsOutlineRegular size={14} />}
          disabled={!canManage}
          title={canManage ? '打开知识库管理页' : '当前界面无法打开知识库管理页'}
          onClick={openManage}
          data-nkb-panel-manage=""
        >
          管理知识库
        </Button>
      </footer>

      {onboarding ? (
        <div
          className="nkb-panel-onboard"
          role="dialog"
          aria-modal="true"
          aria-label={onboardingTitle}
          data-nkb-panel-onboarding={onboarding.intent}
        >
          <header className="nkb-panel-onboard-head">
            <IconButton
              label="返回知识库列表"
              icon={<IconChevronLeftOutlineRegular size={18} />}
              size="sm"
              onClick={closeOnboarding}
              data-nkb-panel-onboarding-back=""
            />
            <span className="nkb-panel-onboard-title">{onboardingTitle}</span>
          </header>
          <div className="nkb-panel-onboard-body">
            <KnowledgeOnboarding
              meta={onboarding.meta}
              initialIntent={onboarding.intent}
              pickDirectory={pickDirectory}
              compact
              onFinished={finishOnboarding}
              onOpenConversation={finishOnboarding}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------ 2) composer book button ------------------------ */

type ComposerState = 'on' | 'off' | 'unconfigured' | 'error'

export function KnowledgeComposerButton({
  sessionId,
  openPanel,
  pickDirectory,
  layout,
}: {
  sessionId?: string
  openPanel?: () => boolean | void
  pickDirectory?: () => Promise<string | null>
  layout?: any
}): JSX.Element {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const [selection, setSelection] = useState<SelectionResponse | null>(null)
  const [meta, setMeta] = useState<any | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  // Local drawer fallback when no native right-sidebar session surface is
  // mounted yet (for example on the workbench home / a fresh blank session).
  const [fallbackOpen, setFallbackOpen] = useState(false)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const refreshRef = useRef<() => void>(() => {})

  useEffect(() => {
    aliveRef.current = true
    seqRef.current += 1
    setSelection(null)
    setMeta(null)
    setLoadError(null)
    setLoaded(false)

    if (!sid) {
      refreshRef.current = () => {}
      return () => {
        aliveRef.current = false
        seqRef.current += 1
      }
    }

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let inFlight = false
    let again = false
    let controller: AbortController | null = null

    const schedule = () => {
      if (cancelled) return
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
      timer = setTimeout(() => {
        timer = null
        void run()
      }, hidden ? HIDDEN_POLL_MS : COMPOSER_POLL_MS)
    }

    const fetchOnce = async () => {
      const seq = ++seqRef.current
      const ctrl = new AbortController()
      controller = ctrl
      try {
        const [selResult, metaResult] = await Promise.allSettled([
          api('/session/selection/get', {
            method: 'POST',
            body: { sessionId: sid },
            timeoutMs: 10000,
            signal: ctrl.signal,
          }),
          api('/meta', { timeoutMs: 10000, signal: ctrl.signal }),
        ])
        if (cancelled || seq !== seqRef.current || !aliveRef.current) return
        const selError = selResult.status === 'rejected' ? selResult.reason : null
        const metaError = metaResult.status === 'rejected' ? metaResult.reason : null
        if ((selError && isAbortError(selError)) || (metaError && isAbortError(metaError))) return
        if (selError || metaError) {
          setLoadError(describeWorkbenchError(selError ?? metaError, '读取知识库状态失败，请稍后重试。'))
          setLoaded(true)
          return
        }
        const nextSelection = normalizeSelection(selResult.status === 'fulfilled' ? selResult.value : null)
        setSelection(nextSelection)
        setMeta(metaResult.status === 'fulfilled' ? metaResult.value : null)
        setLoadError(null)
        setLoaded(true)
      } catch (err) {
        if (cancelled || seq !== seqRef.current || !aliveRef.current || isAbortError(err)) return
        setLoadError(describeWorkbenchError(err, '读取知识库状态失败，请稍后重试。'))
        setLoaded(true)
      } finally {
        if (controller === ctrl) controller = null
      }
    }

    const run = async () => {
      if (cancelled) return
      if (inFlight) {
        again = true
        return
      }
      inFlight = true
      try {
        await fetchOnce()
      } finally {
        inFlight = false
        if (cancelled) return
        if (again) {
          again = false
          void run()
        } else {
          schedule()
        }
      }
    }

    refreshRef.current = () => {
      if (cancelled) return
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      if (inFlight) again = true
      else void run()
    }

    void run()

    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible' && aliveRef.current) {
        refreshRef.current()
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    const offSelection = subscribeSelectionChanged((changedSid) => {
      if (changedSid === sid) refreshRef.current()
    })

    return () => {
      cancelled = true
      aliveRef.current = false
      seqRef.current += 1
      if (timer) clearTimeout(timer)
      try { controller?.abort() } catch { /* ignore */ }
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      offSelection()
      refreshRef.current = () => {}
    }
  }, [sid])

  const libs = selection?.libraries ?? []
  const lib = selection?.library
    ?? (selection?.libraryId ? libs.find((item) => item.id === selection.libraryId) ?? null : null)

  let state: ComposerState = 'off'
  if (loadError) {
    state = 'error'
  } else if (!sid) {
    state = 'off'
  } else if (selection) {
    if (selection.enabled) {
      state = lib && isInitialized(lib) ? 'on' : 'unconfigured'
    } else {
      const anyReady = libs.length > 0
        ? libs.some((item) => isInitialized(item))
        : meta?.configured === true && meta?.initialized === true
      state = anyReady && meta?.configured !== false ? 'off' : 'unconfigured'
    }
  }

  const notes: string[] = []
  if (state === 'on' && lib) {
    if (isIndexing(lib)) notes.push('正在索引')
    if (isMissingRoot(lib)) notes.push('目录失联')
    if (scanErrorOf(lib)) notes.push('索引异常')
    if (isReadOnly(lib)) notes.push('只读')
  }

  let dotTone: 'warn' | 'danger' | null = null
  if (state === 'error') dotTone = 'danger'
  else if (state === 'unconfigured') dotTone = 'warn'
  else if (state === 'on' && notes.length > 0) {
    dotTone = isMissingRoot(lib) || scanErrorOf(lib) ? 'danger' : 'warn'
  }

  let tooltipLabel: string
  let ariaLabel: string
  if (!sid) {
    tooltipLabel = '未获取到当前会话，无法启用知识库'
    ariaLabel = '知识库：未启用'
  } else if (state === 'error') {
    tooltipLabel = `知识库服务暂不可用：${loadError ?? '请稍后重试'}`
    ariaLabel = '知识库：服务异常'
  } else if (!loaded || !selection) {
    tooltipLabel = '正在读取知识库状态…'
    ariaLabel = '知识库：正在读取状态'
  } else if (state === 'on' && lib) {
    const suffix = notes.length > 0 ? `（${notes.join('、')}）` : ''
    tooltipLabel = `当前对话已启用：${lib.name}${suffix} · 点击打开知识库面板`
    ariaLabel = `知识库：已启用 ${lib.name}`
  } else if (state === 'unconfigured') {
    tooltipLabel = '知识库未启用：请先初始化或连接知识库 · 点击打开知识库面板'
    ariaLabel = '知识库：未启用（尚未初始化）'
  } else {
    tooltipLabel = '知识库未启用 · 点击打开知识库面板'
    ariaLabel = '知识库：未启用'
  }

  const disabled = !sid
  const handleClick = useCallback(() => {
    if (!sid || typeof openPanel !== 'function') return
    try {
      const opened = openPanel()
      if (opened === false) setFallbackOpen(true)
    } catch { setFallbackOpen(true) }
  }, [sid, openPanel])

  return (
    <>
      <Tooltip label={tooltipLabel} side="top" delayMs={250} portal maxWidth={280}>
        <span className="nkb-kp-wrap wb-ui">
          <Pressable
            type="button"
            className={`nkb-kp-composer wb-ui is-${state}`}
            data-nkb-composer-button=""
            data-nkb-composer-state={state}
            data-nkb-composer-library={state === 'on' && lib ? lib.id : ''}
            data-nkb-composer-session={sid}
            aria-label={ariaLabel}
            disabled={disabled}
            onClick={handleClick}
          >
            <KnowledgeBookGlyph size={17} />
            {dotTone ? <span className={`nkb-kp-composer-dot is-${dotTone}`} aria-hidden="true" /> : null}
          </Pressable>
          {state === 'error' && loadError ? (
            <span className="nkb-kp-sr" role="alert">知识库状态读取失败：{loadError}</span>
          ) : null}
        </span>
      </Tooltip>
      <SideSheet
        open={fallbackOpen}
        onClose={() => setFallbackOpen(false)}
        title="知识库"
        width={388}
        className="nkb-kp-fallback wb-ui"
        bodyClassName="nkb-kp-sheet-body"
      >
        {fallbackOpen ? (
          <div className="nkb-kp-sheet-inner">
            <KnowledgePanelTab sessionId={sid} layout={layout} pickDirectory={pickDirectory} />
          </div>
        ) : null}
      </SideSheet>
    </>
  )
}

/* --------------------------- 3) session summary -------------------------- */

export function KnowledgeSummary({
  sessionId,
  presentation,
  openPanel,
}: {
  sessionId?: string
  presentation?: string
  openPanel?: () => void
  layout?: any
}): JSX.Element {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const [selection, setSelection] = useState<SelectionResponse | null>(null)
  const [loading, setLoading] = useState(Boolean(sid))
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const busyRef = useRef(false)
  const loadedRef = useRef(false)
  const librariesRef = useRef<KnowledgeLibrary[]>([])
  const sidRef = useRef(sid)
  sidRef.current = sid
  librariesRef.current = selection?.libraries ?? []

  const fetchSelection = useCallback(async (): Promise<void> => {
    if (!sid) return
    const seq = ++seqRef.current
    if (!loadedRef.current) setLoading(true)
    try {
      const raw = await api('/session/selection/get', {
        method: 'POST',
        body: { sessionId: sid },
        timeoutMs: 12000,
      })
      if (!aliveRef.current || seq !== seqRef.current) return
      const next = normalizeSelection(raw)
      setSelection(next)
      setLoadError(null)
      setLoading(false)
      setLoaded(true)
      loadedRef.current = true
    } catch (err) {
      if (!aliveRef.current || seq !== seqRef.current || isAbortError(err)) return
      setLoadError(describeWorkbenchError(err, '读取知识库状态失败，请稍后重试。'))
      setLoading(false)
      setLoaded(true)
      loadedRef.current = true
    }
  }, [sid])

  useEffect(() => {
    aliveRef.current = true
    seqRef.current += 1
    busyRef.current = false
    loadedRef.current = false
    setSelection(null)
    setLoadError(null)
    setActionError(null)
    setBusy(false)
    setLoaded(false)
    setLoading(Boolean(sid))
    if (!sid) {
      return () => {
        aliveRef.current = false
        seqRef.current += 1
      }
    }
    void fetchSelection()
    const offSelection = subscribeSelectionChanged((changedSid) => {
      if (changedSid === sid) void fetchSelection()
    })
    const onFocus = () => { void fetchSelection() }
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') void fetchSelection()
    }
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      aliveRef.current = false
      seqRef.current += 1
      offSelection()
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [sid, fetchSelection])

  const handleToggle = useCallback(async () => {
    if (!sid || busyRef.current) return
    const next = !(selection?.enabled === true)
    busyRef.current = true
    setBusy(true)
    setActionError(null)
    try {
      const raw = await api('/session/selection/set', {
        method: 'POST',
        body: { sessionId: sid, enabled: next },
        timeoutMs: 15000,
      })
      if (!aliveRef.current || sidRef.current !== sid) return
      seqRef.current += 1
      const res = normalizeSelection(raw, librariesRef.current)
      setSelection(res)
      setLoadError(null)
      setLoading(false)
      setLoaded(true)
      loadedRef.current = true
      emitSelectionChanged(sid)
    } catch (err) {
      if (!aliveRef.current || sidRef.current !== sid || isAbortError(err)) return
      setActionError(describeWorkbenchError(err, '切换知识库启用状态失败，请稍后重试。'))
    } finally {
      busyRef.current = false
      if (aliveRef.current) setBusy(false)
    }
  }, [sid, selection])

  const retry = useCallback(() => {
    loadedRef.current = false
    setLoading(true)
    void fetchSelection()
  }, [fetchSelection])

  const enabled = selection?.enabled === true
  const libraries = selection?.libraries ?? []
  const selectedId = selection?.libraryId ?? null
  const lib = selection?.library
    ?? (selectedId ? libraries.find((item) => item.id === selectedId) ?? null : null)
  const libName = lib?.name
    ?? (libraries.length === 0 ? '尚未连接知识库' : selectedId ? '未知知识库' : '尚未选择知识库')
  const docs = docsCountOf(lib)
  const chips = lib ? libraryChips(lib) : []
  const toggleDisabled = !sid || busy || loading || !selection
    || (!enabled && !libraries.some((item) => isInitialized(item)))

  let summaryState = 'disabled'
  if (!sid) summaryState = 'no-session'
  else if (loading && !selection) summaryState = 'loading'
  else if (loadError && !selection) summaryState = 'error'
  else if (selection) summaryState = enabled ? 'enabled' : 'disabled'

  const toggleLabel = !sid
    ? '当前没有会话，无法启用知识库'
    : enabled
      ? '当前对话已启用知识库，点击停用'
      : '当前对话未启用知识库，点击启用'

  return (
    <div
      className={`nkb-ksum-root wb-ui ${presentation === 'overlay' ? 'is-overlay' : ''}`.replace(/\s+/g, ' ').trim()}
      data-nkb-summary=""
      data-nkb-side-session={sid}
      data-nkb-side-presentation={presentation ?? ''}
      data-nkb-summary-state={summaryState}
      data-nkb-summary-enabled={enabled ? 'true' : 'false'}
      data-nkb-summary-library={selectedId ?? ''}
      role="group"
      aria-label="知识库会话设置"
    >
      {!sid ? (
        <p className="nkb-ksum-note" data-nkb-ksum-no-session="">请先选择会话，再启用知识库。</p>
      ) : null}

      {sid && loading && !selection && !loadError ? (
        <div className="nkb-ksum-loading" data-nkb-ksum-loading="">
          <SkeletonRows rows={2} label="正在读取知识库状态…" />
        </div>
      ) : null}

      {sid && loadError ? (
        <Banner
          tone={selection ? 'warn' : 'error'}
          role={selection ? 'status' : 'alert'}
          data-nkb-ksum-load-error=""
          action={<Button variant="ghost" size="sm" onClick={retry} data-nkb-summary-retry="">重试</Button>}
        >
          {selection ? `状态刷新失败：${loadError}` : `无法读取知识库状态：${loadError}`}
        </Banner>
      ) : null}

      {sid && selection ? (
        <>
          <div className={`nkb-ksum-row ${enabled ? 'is-on' : ''}`.trim()}>
            <span className="nkb-ksum-icon" aria-hidden="true"><KnowledgeBookGlyph size={17} /></span>
            <div className="nkb-ksum-main">
              <div className="nkb-ksum-name" title={libName}>{libName}</div>
              <div className="nkb-ksum-meta">
                {enabled ? '当前对话已启用' : '当前对话未启用'}
                {docs !== null ? ` · ${docs} 份文档` : ''}
              </div>
            </div>
            <Pressable
              className={`nkb-ksum-switch ${enabled ? 'is-on' : ''}`.trim()}
              role="switch"
              aria-checked={enabled}
              aria-label={toggleLabel}
              disabled={toggleDisabled}
              onClick={() => { void handleToggle() }}
              data-nkb-summary-toggle=""
              data-nkb-side-toggle=""
            >
              <span className="nkb-ksum-switch-thumb" aria-hidden="true" />
            </Pressable>
          </div>

          {chips.length > 0 ? (
            <div className="nkb-ksum-status" data-nkb-ksum-status="">
              {chips.map((chip) => (
                <Chip
                  key={chip.key}
                  tone={chip.tone}
                  title={chip.title}
                  className={`nkb-ksum-chip nkb-ksum-chip--${chip.tone}`}
                >
                  {chip.label}
                </Chip>
              ))}
            </div>
          ) : null}

          {enabled && !lib ? (
            <div className="nkb-ksum-status" data-nkb-ksum-status="">
              <Chip tone="warn" className="nkb-ksum-chip">未找到所选知识库</Chip>
            </div>
          ) : null}

          {actionError ? (
            <Banner
              tone="error"
              role="alert"
              data-nkb-ksum-action-error=""
              action={<Button variant="ghost" size="sm" onClick={() => setActionError(null)}>关闭</Button>}
            >
              {actionError}
            </Banner>
          ) : null}

          <div className="nkb-ksum-actions">
            <Button
              variant="ghost"
              size="sm"
              className="nkb-ksum-open"
              onClick={() => {
                if (typeof openPanel !== 'function') return
                try { openPanel() } catch { /* native side-panel opener owns its own errors */ }
              }}
              disabled={typeof openPanel !== 'function'}
              title={typeof openPanel === 'function' ? '在右侧打开知识库面板' : '当前界面无法打开知识库面板'}
              data-nkb-summary-open=""
              data-nkb-side-open=""
            >
              选择知识库
            </Button>
          </div>
        </>
      ) : null}

      {sid && !selection && loaded && !loadError ? (
        <p className="nkb-ksum-note" data-nkb-ksum-empty="">暂未获取到知识库信息，请稍后重试。</p>
      ) : null}
    </div>
  )
}

/* ------------------------- 4) turn sources tail -------------------------- */

export function KnowledgeSourcesTail({
  sessionId,
  turn,
}: {
  sessionId?: string
  turn?: { turn?: number }
}): JSX.Element | null {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const rawTurn = turn?.turn
  const turnNo = typeof rawTurn === 'number' && Number.isFinite(rawTurn) ? Math.trunc(rawTurn) : null
  const queryKey = sid && turnNo !== null ? `${sid}:${turnNo}` : ''
  const listId = useId()

  const [items, setItems] = useState<SourceItem[]>([])
  const [defaultLibraryName, setDefaultLibraryName] = useState('')
  const [loadedKey, setLoadedKey] = useState('')
  const [expanded, setExpanded] = useState(false)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
    }
  }, [])

  useEffect(() => {
    const seq = ++seqRef.current
    setItems([])
    setDefaultLibraryName('')
    setLoadedKey('')
    setExpanded(false)
    if (!queryKey || !sid || turnNo === null) return undefined
    const ctrl = new AbortController()
    api('/session/sources', {
      method: 'POST',
      body: { sessionId: sid, turn: turnNo },
      timeoutMs: 12000,
      signal: ctrl.signal,
    })
      .then((raw: any) => {
        if (!aliveRef.current || seq !== seqRef.current) return
        setItems(normalizeSourceItems(raw?.items))
        setDefaultLibraryName(typeof raw?.libraryName === 'string' ? raw.libraryName.trim() : '')
        setLoadedKey(queryKey)
      })
      .catch((err) => {
        if (!aliveRef.current || seq !== seqRef.current || isAbortError(err)) return
        // 来源是辅助信息：读取失败时保持安静，不打断原生对话布局。
        setItems([])
        setLoadedKey(queryKey)
      })
    return () => {
      try { ctrl.abort() } catch { /* ignore */ }
    }
  }, [queryKey, sid, turnNo])

  if (!queryKey || loadedKey !== queryKey || items.length === 0) return null
  const count = items.length

  return (
    <section
      className="nkb-src-root wb-ui"
      data-nkb-sources=""
      data-nkb-sources-count={count}
      data-nkb-sources-key={queryKey}
      aria-label="本轮检索到的知识来源"
    >
      <Pressable
        className={`nkb-src-toggle ${expanded ? 'is-open' : ''}`.trim()}
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={() => setExpanded((value) => !value)}
        data-nkb-sources-toggle=""
      >
        <span className="nkb-src-toggle-icon" aria-hidden="true"><KnowledgeBookGlyph size={15} /></span>
        <span className="nkb-src-toggle-label">本轮检索到的知识来源 · {count}</span>
        <span className="nkb-src-toggle-chevron" aria-hidden="true">
          {expanded ? <IconChevronDownOutlineRegular size={14} /> : <IconChevronRightOutlineRegular size={14} />}
        </span>
      </Pressable>

      {expanded ? (
        <div className="nkb-src-panel" id={listId} data-nkb-sources-panel="">
          <ol className="nkb-src-list">
            {items.map((item, index) => {
              const libName = item.libraryName || defaultLibraryName
              const key = `${item.id ?? item.rel ?? 'hit'}-${index}`
              return (
                <li
                  key={key}
                  className="nkb-src-item"
                  data-nkb-source-item={item.id ?? item.rel ?? String(index)}
                  data-nkb-source-library={libName}
                >
                  <div className="nkb-src-item-head">
                    <span className="nkb-src-item-index" aria-hidden="true">{index + 1}</span>
                    <span className="nkb-src-item-title" title={item.rel ?? item.title}>{item.title}</span>
                    {libName ? (
                      <Chip className="nkb-src-item-lib" title={`所在知识库：${libName}`}>{libName}</Chip>
                    ) : null}
                  </div>
                  {item.excerpt ? <p className="nkb-src-item-excerpt">{item.excerpt}</p> : null}
                </li>
              )
            })}
          </ol>
          <p className="nkb-src-note">检索命中表示已检索到相关资料，不代表每条都被引用。</p>
        </div>
      ) : null}
    </section>
  )
}
