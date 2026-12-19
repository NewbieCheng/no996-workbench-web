/**
 * No996 Workbench Memory — official DSH Web Client half.
 *
 * Adds ONLY two additive seats:
 *   - `sidebar.panellist` entry "我的记忆"
 *   - `main` keyed panel with the SAME key (`no996.workbench-memory`)
 *
 * Every row shown here comes from the current Host's authenticated
 * `/api/workbench-memory/*` routes, which in turn call the existing
 * `server/brain` and `server/memory-engine` services against the injected
 * space data root. No sample data, no iframe, no external shell, no second
 * memory store, and no automatic panel selection.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import css from './panel.css'

export const name = 'no996-workbench-memory-client'
export const inject = ['slots']

const PANEL_KEY = 'no996.workbench-memory'
const API_PREFIX = '/api/workbench-memory'

/* ------------------------------- transport ------------------------------- */

class ApiError extends Error {
  status: number
  code: string | null
  action: string | null
  constructor(message: string, status: number, code?: string | null, action?: string | null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code ?? null
    this.action = action ?? null
  }
}

async function api<T = any>(path: string, options?: { method?: string; body?: unknown }): Promise<T> {
  const hasBody = options?.body !== undefined
  let response: Response
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method: options?.method ?? (hasBody ? 'POST' : 'GET'),
      credentials: 'same-origin',
      headers: hasBody ? { 'content-type': 'application/json' } : undefined,
      body: hasBody ? JSON.stringify(options?.body) : undefined,
    })
  } catch {
    throw new ApiError('无法连接到当前空间的记忆服务，请确认官方 Host 仍在运行。', 0, 'NETWORK_ERROR')
  }
  const text = await response.text()
  let payload: any = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }
  if (!response.ok) {
    const error = payload && typeof payload === 'object' ? payload.error : null
    const fallback =
      response.status === 401
        ? '未授权或登录已失效，请重新连接当前空间。'
        : response.status === 403
          ? '当前身份无权访问该记忆数据根。'
          : response.status === 404
            ? '记忆插件路由未挂载（404）。'
            : `请求失败（HTTP ${response.status}）`
    throw new ApiError(error?.message || fallback, response.status, error?.code, error?.action)
  }
  return payload as T
}

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    const code = error.code ? `（${error.code}）` : ''
    return `${error.message}${code}`
  }
  if (error instanceof Error) return error.message
  return '未知错误'
}

/* --------------------------------- labels -------------------------------- */

const SCOPE_LABEL: Record<string, string> = { personal: '个人', workspace: '工作区', project: '项目' }
const SCOPE_HINT: Record<string, string> = {
  personal: '仅属于本人，不默认跨项目提供',
  workspace: '当前工作区内共用',
  project: '需绑定项目 ID，仅该项目可用',
}
const PRIVACY_LABEL: Record<string, string> = { private: '私密', internal: '工作台内部', public: '可引用外发' }
const AUTHORITY_LABEL: Record<string, string> = {
  user_confirmed: '本人确认',
  user_authored: '本人编写',
  imported: '导入',
  ai_proposed: 'AI 提议',
  policy_auto: '策略自动',
}
const ATTRIBUTION_LABEL: Record<string, string> = { self: '本人', quoted: '引用', derived: '整理', other: '其他', ai: 'AI' }
const DOC_STATUS_LABEL: Record<string, string> = { active: '生效中', archived: '已归档' }
const PROPOSAL_KIND_LABEL: Record<string, string> = { new: '新建', update: '修改', conflict: '冲突' }
const PROPOSAL_STATUS_LABEL: Record<string, string> = { pending: '待确认', accepted: '已接受', rejected: '已拒绝' }
const OUTCOME_LABEL: Record<string, string> = { provided: '已提供', empty: '无匹配', disabled: '已关闭', degraded: '降级' }
const OUTCOME_TONE: Record<string, Tone> = { provided: 'ok', empty: 'neutral', disabled: 'muted', degraded: 'warn' }
const ENGINE_STATE_LABEL: Record<string, string> = { ready: '就绪', degraded: '降级' }
const ROOT_SOURCE_LABEL: Record<string, string> = {
  config: 'Host 配置注入 · config.dataRoot',
  'env:WORKBENCH_MEMORY_DATA_ROOT': '环境变量 · WORKBENCH_MEMORY_DATA_ROOT',
  'env:WORKBENCH_DATA_ROOT': '环境变量 · WORKBENCH_DATA_ROOT',
}
const ROOT_ERROR_MESSAGE: Record<string, string> = {
  DATA_ROOT_UNCONFIGURED: '当前 Host 尚未注入记忆数据根。',
  DATA_ROOT_NOT_ABSOLUTE: '注入的数据根不是绝对路径，已拒绝访问。',
  DATA_ROOT_UNSAFE: '注入的数据根指向用户主目录或 DSH_HOME，已拒绝访问。',
}

function formatTime(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function formatChars(count: number, total: number): string {
  return `${count} / ${total} 字符`
}

function truncate(text: string, max: number): string {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}

/* --------------------------------- icons --------------------------------- */

function MemoryGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="3.5" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" />
    </svg>
  )
}

function RefreshGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 11a8 8 0 0 0-14.3-4.2L4 8.5" />
      <path d="M4 4v4.5h4.5" />
      <path d="M4 13a8 8 0 0 0 14.3 4.2L20 15.5" />
      <path d="M20 20v-4.5h-4.5" />
    </svg>
  )
}

function SearchGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  )
}

function PlusGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

/* ------------------------------- components ------------------------------ */

type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger' | 'muted'

function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`nwm-badge nwm-badge--${tone}`}>{children}</span>
}

function EmptyBlock({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="nwm-empty">
      <div className="nwm-empty__mark" aria-hidden="true">✦</div>
      <p className="nwm-empty__title">{title}</p>
      {hint ? <p className="nwm-empty__hint">{hint}</p> : null}
      {action ? <div className="nwm-empty__action">{action}</div> : null}
    </div>
  )
}

interface EditorState {
  mode: 'create' | 'edit'
  id?: string
  expectedRevision?: number
  expectedHash?: string
  type: string
  title: string
  body: string
  scope: 'personal' | 'workspace' | 'project'
  projectId: string
  privacy: 'private' | 'internal' | 'public'
  tags: string
  revisionNote: string
}

type Tab = 'memories' | 'proposals' | 'traces'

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

  const [tab, setTab] = useState<Tab>('memories')
  const [query, setQuery] = useState('')
  const [scopeFilter, setScopeFilter] = useState<'all' | 'personal' | 'workspace' | 'project'>('all')
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active')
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

  const aliveRef = useRef(true)
  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  const refreshData = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true)
    try {
      const [status, engineOverview, snap] = await Promise.all([
        api('/brain/status'),
        api('/engine/overview'),
        api('/brain/snapshot', { method: 'POST', body: {} }),
      ])
      if (!aliveRef.current) return
      setBrainStatus(status)
      setOverview(engineOverview)
      setSnapshot(snap)
      setLoadError(null)
      setDataVersion((value) => value + 1)
      setSelectedId((current) => {
        if (current && Array.isArray(snap?.documents) && snap.documents.some((doc: any) => doc.id === current)) return current
        return snap?.documents?.[0]?.id ?? null
      })
    } catch (error) {
      if (!aliveRef.current) return
      setLoadError(describeError(error))
    } finally {
      if (aliveRef.current && silent) setRefreshing(false)
    }
  }, [])

  const boot = useCallback(async () => {
    setLoading(true)
    setMetaError(null)
    setLoadError(null)
    try {
      const info = await api('/meta')
      if (!aliveRef.current) return
      setMeta(info)
      if (!info.configured) {
        setBrainStatus(null)
        setOverview(null)
        setSnapshot(null)
        return
      }
      await refreshData(false)
    } catch (error) {
      if (!aliveRef.current) return
      setMetaError(describeError(error))
    } finally {
      if (aliveRef.current) setLoading(false)
    }
  }, [refreshData])

  useEffect(() => {
    void boot()
  }, [boot])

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
    setSearching(true)
    setSearchError(null)
    const timer = setTimeout(async () => {
      try {
        const filters: Record<string, unknown> = { status: statusFilter }
        if (scopeFilter !== 'all') filters.scope = scopeFilter
        const result = await api('/brain/search', {
          method: 'POST',
          body: { query: q, mode: 'current', limit: 50, filters },
        })
        if (!cancelled) setSearchResult(result)
      } catch (error) {
        if (!cancelled) {
          setSearchResult(null)
          setSearchError(describeError(error))
        }
      } finally {
        if (!cancelled) setSearching(false)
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
    (key: string) => templates.find((item) => item.key === key)?.name ?? key,
    [templates],
  )

  const documents: any[] = useMemo(() => {
    const list = Array.isArray(snapshot?.documents) ? [...snapshot.documents] : []
    list.sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
    return list
  }, [snapshot])

  const filteredDocuments = useMemo(
    () =>
      documents.filter(
        (doc) =>
          (scopeFilter === 'all' || doc.scope === scopeFilter) &&
          (statusFilter === 'all' || doc.status === statusFilter),
      ),
    [documents, scopeFilter, statusFilter],
  )

  const hasQuery = query.trim().length > 0
  const listItems: any[] = useMemo(() => {
    if (hasQuery) {
      const items = Array.isArray(searchResult?.items) ? searchResult.items : []
      return items.map((item: any) => ({
        doc: item.document,
        snippet: item.snippet,
        matchedIn: item.matchedIn,
        score: item.score,
      }))
    }
    return filteredDocuments.map((doc) => ({
      doc,
      snippet: truncate(doc.body, 96),
      matchedIn: null,
      score: null,
    }))
  }, [hasQuery, searchResult, filteredDocuments])

  const selectedDoc = useMemo(() => {
    if (selectedId) {
      const hit = documents.find((doc) => doc.id === selectedId)
      if (hit) return hit
    }
    return listItems[0]?.doc ?? null
  }, [documents, selectedId, listItems])

  const proposals: any[] = Array.isArray(snapshot?.proposals) ? snapshot.proposals : []
  const pendingProposals = useMemo(() => proposals.filter((p) => p.status === 'pending'), [proposals])
  const reviewedProposals = useMemo(
    () =>
      proposals
        .filter((p) => p.status !== 'pending')
        .sort((a, b) => String(b.reviewedAt ?? b.updatedAt ?? '').localeCompare(String(a.reviewedAt ?? a.updatedAt ?? '')))
        .slice(0, 8),
    [proposals],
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
    const fallback = templates.some((t) => t.key === 'preference') ? 'preference' : templates[0]?.key ?? 'blank'
    setEditor({
      mode: 'create',
      type: fallback,
      title: '',
      body: '',
      scope: 'personal',
      projectId: '',
      privacy: 'internal',
      tags: '',
      revisionNote: '',
    })
    setEditorError(null)
    setTab('memories')
  }, [templates])

  const startEdit = useCallback((doc: any) => {
    setEditor({
      mode: 'edit',
      id: doc.id,
      expectedRevision: doc.revision,
      expectedHash: doc.hash,
      type: doc.type,
      title: doc.title ?? '',
      body: doc.body ?? '',
      scope: doc.scope,
      projectId: doc.projectId ?? '',
      privacy: doc.privacy,
      tags: Array.isArray(doc.tags) ? doc.tags.join(', ') : '',
      revisionNote: '',
    })
    setEditorError(null)
  }, [])

  const saveEditor = useCallback(async () => {
    if (!editor) return
    const title = editor.title.trim()
    if (!title) {
      setEditorError('请填写标题。')
      return
    }
    if (editor.scope === 'project' && !editor.projectId.trim()) {
      setEditorError('项目范围必须填写项目 ID（projectId）。')
      return
    }
    const payload: Record<string, unknown> = {
      title,
      body: editor.body,
      scope: editor.scope,
      projectId: editor.scope === 'project' ? editor.projectId.trim() : null,
      privacy: editor.privacy,
      tags: editor.tags
        .split(/[,，\n]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      revisionNote: editor.revisionNote.trim(),
    }
    if (editor.mode === 'create') {
      payload.type = editor.type
    } else {
      payload.id = editor.id
      payload.expectedRevision = editor.expectedRevision
      payload.expectedHash = editor.expectedHash
    }
    setSaving(true)
    setEditorError(null)
    try {
      const result = await api('/brain/document/save', { method: 'POST', body: payload })
      if (!aliveRef.current) return
      const doc = result?.document
      setEditor(null)
      setNotice(
        result?.changed
          ? result?.created
            ? `已新建记忆「${doc?.title ?? title}」V${doc?.revision ?? 1}`
            : `已保存「${doc?.title ?? title}」为 V${doc?.revision ?? '?'}`
          : '内容没有变化，未生成新版本。',
      )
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
        const body: Record<string, unknown> = { proposalId: proposal.id, decision }
        if (resolution) body.resolution = resolution
        const result = await api('/brain/proposal/review', { method: 'POST', body })
        if (!aliveRef.current) return
        if (result?.outcome === 'conflict') {
          setConflictId(proposal.id)
          setNotice('目标记忆已有新版本：请选择“保留双方（另存新记忆）”或“覆盖当前目标”。')
        } else if (result?.outcome === 'accepted') {
          setConflictId(null)
          setNotice(`已接受提案，写入正式记忆「${result.document?.title ?? proposal.proposed?.title ?? ''}」V${result.document?.revision ?? '?'}。`)
        } else if (result?.outcome === 'rejected') {
          setConflictId(null)
          setNotice('已拒绝该提案，正式记忆未被修改。')
        } else {
          setConflictId(null)
          setNotice('提案已处理。')
        }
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
    setTraceLoading(true)
    setTraceError(null)
    try {
      const result = await api('/engine/traces', { method: 'POST', body: { limit: 30 } })
      if (!aliveRef.current) return
      setTraceData({ traces: Array.isArray(result?.traces) ? result.traces : [], total: Number(result?.total ?? 0) })
    } catch (error) {
      if (aliveRef.current) {
        setTraceError(describeError(error))
        setTraceData(null)
      }
    } finally {
      if (aliveRef.current) setTraceLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tab === 'traces' && meta?.configured) void loadTraces()
  }, [tab, meta?.configured, loadTraces])

  const lookupBinding = useCallback(async () => {
    const conversationId = bindingConvId.trim()
    if (!conversationId) {
      setBindingError('请输入会话 ID（UUID）。')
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
    if (tab === 'traces') await loadTraces()
  }, [meta?.configured, boot, refreshData, tab, loadTraces])

  /* -------------------------------- render ------------------------------- */

  const configured = Boolean(meta?.configured)

  return (
    <div className="nwm-root" data-workbench-memory-panel="">
      <div className="nwm-frame">
        <header className="nwm-hero">
          <div className="nwm-hero__title">
            <span className="nwm-hero__mark" aria-hidden="true">
              <MemoryGlyph size={22} />
            </span>
            <div>
              <h1>我的记忆</h1>
              <p>MyBrain 唯一正式库 · No996 Memory Engine · 当前空间实时数据</p>
            </div>
          </div>
          <div className="nwm-hero__actions">
            {configured ? (
              <button type="button" className="nwm-btn nwm-btn--ghost" onClick={startCreate} disabled={!snapshot}>
                <PlusGlyph /> 新建记忆
              </button>
            ) : null}
            <button
              type="button"
              className="nwm-btn nwm-btn--ghost"
              onClick={() => void manualRefresh()}
              disabled={loading || refreshing || Boolean(metaError)}
            >
              <RefreshGlyph /> {refreshing ? '刷新中…' : '刷新'}
            </button>
          </div>
        </header>

        {loading ? (
          <div className="nwm-loading" role="status">
            <span className="nwm-spinner" aria-hidden="true" />
            正在连接当前空间的记忆数据根…
          </div>
        ) : metaError ? (
          <div className="nwm-blocker" role="alert">
            <p className="nwm-blocker__title">记忆未连接</p>
            <p className="nwm-blocker__text">{metaError}</p>
            <button type="button" className="nwm-btn nwm-btn--primary" onClick={() => void boot()}>
              重试
            </button>
          </div>
        ) : !configured ? (
          <div className="nwm-blocker" role="status" data-nwm-unconfigured="">
            <p className="nwm-blocker__title">记忆未连接 · 数据根未注入</p>
            <p className="nwm-blocker__text">
              {ROOT_ERROR_MESSAGE[meta?.rootError] ?? '当前 Host 尚未提供可用的空间数据根。'}
            </p>
            <p className="nwm-blocker__hint">
              请由启动器为官方 Host 进程注入 <code>WORKBENCH_MEMORY_DATA_ROOT</code>（或{' '}
              <code>WORKBENCH_DATA_ROOT</code>），或在 Host 配置行设置 <code>dataRoot</code>。 本插件不会回退读取任何用户主目录或其他 HOME 的记忆库。
            </p>
          </div>
        ) : loadError && !snapshot ? (
          <div className="nwm-blocker" role="alert">
            <p className="nwm-blocker__title">读取正式记忆库失败</p>
            <p className="nwm-blocker__text">{loadError}</p>
            <button type="button" className="nwm-btn nwm-btn--primary" onClick={() => void refreshData(true)}>
              重试
            </button>
          </div>
        ) : (
          <>
            {/* ---------------------------- status strip --------------------------- */}
            <section className="nwm-status" aria-label="当前数据根与引擎状态">
              <div className="nwm-status__card nwm-status__card--root">
                <div className="nwm-status__head">
                  <span className="nwm-status__label">当前数据根</span>
                  <Badge tone="ok">已连接</Badge>
                </div>
                <code className="nwm-path" title={meta?.dataRoot ?? ''}>
                  {meta?.dataRoot}
                </code>
                <p className="nwm-status__meta">
                  {ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? '—'} · 正式库身份{' '}
                  <code>{meta?.principalId}</code>
                </p>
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
                  快照 rev {brainStatus?.snapshotRevision ?? '—'} · 索引{' '}
                  {brainStatus?.engine?.indexState ?? '—'} · 搜索{' '}
                  {brainStatus?.engine?.searchBackend === 'sqlite-fts5' ? 'SQLite FTS5' : '进程内扫描'}
                </p>
              </div>

              <div className="nwm-status__card">
                <div className="nwm-status__head">
                  <span className="nwm-status__label">No996 Memory Engine</span>
                  <Badge tone={overview?.status?.state === 'ready' ? 'ok' : 'warn'}>
                    {ENGINE_STATE_LABEL[overview?.status?.state] ?? overview?.status?.state ?? '—'}
                  </Badge>
                </div>
                <div className="nwm-pills">
                  <Badge tone={overview?.status?.pluginConnected ? 'ok' : 'muted'}>
                    {overview?.status?.pluginConnected ? '召回执行器在线' : '召回执行器未挂载'}
                  </Badge>
                  <Badge tone={overview?.status?.recallActive ? 'ok' : 'muted'}>
                    {overview?.status?.recallActive ? '本轮召回已生效' : '本轮召回未生效'}
                  </Badge>
                </div>
                <p className="nwm-status__meta">
                  v{overview?.status?.version ?? '0.1.0'} · 设置 rev {overview?.settings?.revision ?? '—'} · 自动召回{' '}
                  {overview?.settings?.autoRecall ? '开' : '关'} · 预算 {overview?.settings?.contextBudget ?? '—'} 字符 /{' '}
                  {overview?.settings?.maxRecallItems ?? '—'} 条
                  {overview?.status?.lastErrorCode ? (
                    <>
                      {' '}
                      · <code>{overview.status.lastErrorCode}</code>
                    </>
                  ) : null}
                </p>
              </div>
            </section>

            <div className="nwm-honest" role="note">
              <strong>如实说明</strong>
              <span>
                官方对话的每轮自动召回 / 上下文注入尚未接入本插件；本面板真实直连 MyBrain 与引擎状态，可读可写正式库并查看历史召回记录，但“本轮召回已生效”只反映既有 SDK 适配器心跳，不代表官方对话已使用记忆。跨 HOME 全局共享未启用，本插件不读取其他 HOME 的 MyBrain。
              </span>
            </div>

            {notice ? (
              <div className="nwm-notice" role="status">
                <span>{notice}</span>
                <button type="button" className="nwm-link" onClick={() => setNotice(null)} aria-label="关闭提示">
                  关闭
                </button>
              </div>
            ) : null}
            {loadError ? (
              <div className="nwm-notice nwm-notice--error" role="alert">
                <span>刷新失败：{loadError}</span>
                <button type="button" className="nwm-link" onClick={() => void refreshData(true)}>
                  重试
                </button>
              </div>
            ) : null}

            {/* ------------------------------- tabs ------------------------------ */}
            <div className="nwm-tabs" role="tablist" aria-label="记忆视图">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'memories'}
                data-nwm-tab="memories"
                className={`nwm-tab ${tab === 'memories' ? 'is-active' : ''}`}
                onClick={() => setTab('memories')}
              >
                记忆条目 <span className="nwm-tab__count">{documents.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'proposals'}
                data-nwm-tab="proposals"
                className={`nwm-tab ${tab === 'proposals' ? 'is-active' : ''}`}
                onClick={() => setTab('proposals')}
              >
                待确认{' '}
                <span className={`nwm-tab__count ${pendingProposals.length > 0 ? 'is-hot' : ''}`}>
                  {pendingProposals.length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'traces'}
                data-nwm-tab="traces"
                className={`nwm-tab ${tab === 'traces' ? 'is-active' : ''}`}
                onClick={() => setTab('traces')}
              >
                召回记录 <span className="nwm-tab__count">只读</span>
              </button>
            </div>

            {tab === 'memories' ? (
              <div className="nwm-memories">
                <div className="nwm-toolbar">
                  <label className="nwm-search">
                    <SearchGlyph />
                    <input
                      type="search"
                      value={query}
                      data-nwm-field="search"
                      placeholder="搜索标题、正文、标签或历史版本…"
                      aria-label="搜索记忆"
                      onChange={(event) => setQuery(event.target.value)}
                    />
                    {searching ? <span className="nwm-spinner nwm-spinner--sm" aria-hidden="true" /> : null}
                  </label>
                  <div className="nwm-filters">
                    <label className="nwm-select">
                      <span>范围</span>
                      <select value={scopeFilter} onChange={(event) => setScopeFilter(event.target.value as any)} aria-label="按作用域筛选">
                        <option value="all">全部范围</option>
                        <option value="personal">个人</option>
                        <option value="workspace">工作区</option>
                        <option value="project">项目</option>
                      </select>
                    </label>
                    <label className="nwm-select">
                      <span>状态</span>
                      <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as any)} aria-label="按状态筛选">
                        <option value="active">生效中</option>
                        <option value="archived">已归档</option>
                        <option value="all">全部</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="nwm-scope-note">
                  <span>
                    <Badge tone="accent">个人</Badge> {SCOPE_HINT.personal}
                  </span>
                  <span>
                    <Badge tone="ok">工作区</Badge> {SCOPE_HINT.workspace}
                  </span>
                  <span>
                    <Badge tone="neutral">项目</Badge> {SCOPE_HINT.project}
                  </span>
                  <span>
                    <Badge tone="muted">会话</Badge> 会话级绑定见“召回记录”中的绑定查询与 trace 范围
                  </span>
                </div>

                {searchError ? (
                  <div className="nwm-notice nwm-notice--error" role="alert">
                    搜索失败：{searchError}
                  </div>
                ) : null}

                <div className="nwm-workspace">
                  <section className="nwm-list" aria-label="记忆列表">
                    <div className="nwm-list__head">
                      <span>
                        {hasQuery
                          ? searching
                            ? '搜索中…'
                            : `搜索“${query.trim()}” · ${searchResult?.total ?? listItems.length} 条`
                          : `共 ${filteredDocuments.length} 条`}
                      </span>
                      {hasQuery && searchResult ? <span className="nwm-muted">服务端搜索 · {searchResult.mode === 'history' ? '含历史' : '当前版本'}</span> : null}
                    </div>
                    {listItems.length === 0 ? (
                      hasQuery && !searching ? (
                        <EmptyBlock title="没有匹配的记忆" hint="换一个关键词，或调整范围 / 状态筛选。" />
                      ) : documents.length === 0 ? (
                        <EmptyBlock
                          title="当前数据根还没有记忆条目"
                          hint="新建第一条记忆会通过现有 MyBrain 写入服务保存为正式版本。"
                          action={
                            <button type="button" className="nwm-btn nwm-btn--primary" onClick={startCreate}>
                              <PlusGlyph /> 新建第一条记忆
                            </button>
                          }
                        />
                      ) : (
                        <EmptyBlock title="当前筛选下没有条目" hint="可以切换范围或状态筛选。" />
                      )
                    ) : (
                      <ul className="nwm-list__items">
                        {listItems.map(({ doc, snippet, matchedIn }: any) => (
                          <li key={doc.id}>
                            <button
                              type="button"
                              className={`nwm-row ${selectedDoc?.id === doc.id ? 'is-active' : ''}`}
                              onClick={() => selectDoc(doc.id)}
                              data-doc-id={doc.id}
                            >
                              <span className="nwm-row__top">
                                <span className="nwm-row__title">{doc.title}</span>
                                <span className="nwm-row__rev">V{doc.revision}</span>
                              </span>
                              <span className="nwm-row__badges">
                                <Badge tone={doc.scope === 'workspace' ? 'ok' : doc.scope === 'project' ? 'neutral' : 'accent'}>
                                  {SCOPE_LABEL[doc.scope] ?? doc.scope}
                                </Badge>
                                <Badge tone="muted">{templateName(doc.type)}</Badge>
                                {doc.privacy === 'private' ? <Badge tone="warn">私密</Badge> : null}
                                {doc.status === 'archived' ? <Badge tone="warn">已归档</Badge> : null}
                              </span>
                              <span className="nwm-row__snippet">{snippet || '（正文为空）'}</span>
                              <span className="nwm-row__foot">
                                <span>{formatTime(doc.updatedAt)}</span>
                                {Array.isArray(matchedIn) && matchedIn.length > 0 ? (
                                  <span className="nwm-row__match">命中：{matchedIn.join(' / ')}</span>
                                ) : null}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="nwm-detail" aria-label="记忆详情">
                    {editor ? (
                      <div className="nwm-editor">
                        <div className="nwm-detail__head">
                          <div>
                            <p className="nwm-eyebrow">{editor.mode === 'create' ? '新建记忆' : `编辑 ${editor.id?.slice(0, 14) ?? ''}…`}</p>
                            <h2>{editor.mode === 'create' ? '写入 MyBrain 正式库' : '保存为新版本'}</h2>
                          </div>
                          <button type="button" className="nwm-btn nwm-btn--ghost" onClick={() => setEditor(null)} disabled={saving}>
                            取消
                          </button>
                        </div>
                        {editorError ? (
                          <div className="nwm-notice nwm-notice--error" role="alert">
                            {editorError}
                          </div>
                        ) : null}
                        <div className="nwm-form">
                          <label className="nwm-field nwm-field--wide">
                            <span>模板类型</span>
                            {editor.mode === 'create' ? (
                              <select data-nwm-field="type" value={editor.type} onChange={(e) => setEditor({ ...editor, type: e.target.value })}>
                                {(templates.length > 0 ? templates : [{ key: 'blank', name: '空白' }]).map((tpl: any) => (
                                  <option key={tpl.key} value={tpl.key}>
                                    {tpl.name}（{tpl.key}）
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input value={templateName(editor.type)} readOnly aria-readonly="true" />
                            )}
                          </label>
                          <label className="nwm-field nwm-field--wide">
                            <span>标题 *</span>
                            <input
                              data-nwm-field="title"
                              value={editor.title}
                              maxLength={200}
                              placeholder="一句话说明这条记忆"
                              onChange={(e) => setEditor({ ...editor, title: e.target.value })}
                            />
                          </label>
                          <label className="nwm-field nwm-field--wide">
                            <span>正文</span>
                            <textarea
                              data-nwm-field="body"
                              rows={8}
                              value={editor.body}
                              placeholder="记忆内容；请只写入本人确认的事实、偏好或经验。"
                              onChange={(e) => setEditor({ ...editor, body: e.target.value })}
                            />
                          </label>
                          <label className="nwm-field">
                            <span>作用域</span>
                            <select data-nwm-field="scope" value={editor.scope} onChange={(e) => setEditor({ ...editor, scope: e.target.value as EditorState['scope'] })}>
                              <option value="personal">个人（personal）</option>
                              <option value="workspace">工作区（workspace）</option>
                              <option value="project">项目（project）</option>
                            </select>
                          </label>
                          <label className="nwm-field">
                            <span>隐私级别</span>
                            <select data-nwm-field="privacy" value={editor.privacy} onChange={(e) => setEditor({ ...editor, privacy: e.target.value as EditorState['privacy'] })}>
                              <option value="private">私密（private，不参与召回）</option>
                              <option value="internal">工作台内部（internal）</option>
                              <option value="public">可引用外发（public）</option>
                            </select>
                          </label>
                          <label className="nwm-field nwm-field--wide">
                            <span>项目 ID{editor.scope === 'project' ? ' *' : '（仅项目范围可填）'}</span>
                            <input
                              data-nwm-field="projectId"
                              value={editor.projectId}
                              disabled={editor.scope !== 'project'}
                              placeholder="例如 project_xxx"
                              onChange={(e) => setEditor({ ...editor, projectId: e.target.value })}
                            />
                          </label>
                          <label className="nwm-field nwm-field--wide">
                            <span>标签（逗号分隔）</span>
                            <input data-nwm-field="tags" value={editor.tags} placeholder="例如 写作偏好, 朋友圈" onChange={(e) => setEditor({ ...editor, tags: e.target.value })} />
                          </label>
                          <label className="nwm-field nwm-field--wide">
                            <span>修订说明</span>
                            <input
                              data-nwm-field="revisionNote"
                              value={editor.revisionNote}
                              maxLength={1000}
                              placeholder={editor.mode === 'create' ? '可选' : '可选：这次修改了什么'}
                              onChange={(e) => setEditor({ ...editor, revisionNote: e.target.value })}
                            />
                          </label>
                        </div>
                        <div className="nwm-form__actions">
                          <span className="nwm-muted">
                            {editor.mode === 'edit'
                              ? `基于 V${editor.expectedRevision} 乐观并发保存；冲突会被原有服务拒绝。`
                              : '通过 POST /brain/document/save 写入唯一正式库。'}
                          </span>
                          <button type="button" className="nwm-btn nwm-btn--primary" data-nwm-action="save-document" onClick={() => void saveEditor()} disabled={saving}>
                            {saving ? '保存中…' : editor.mode === 'create' ? '保存记忆' : '保存新版本'}
                          </button>
                        </div>
                      </div>
                    ) : selectedDoc ? (
                      <>
                        <div className="nwm-detail__head">
                          <div>
                            <p className="nwm-eyebrow">记忆详情 · {selectedDoc.id}</p>
                            <h2>{selectedDoc.title}</h2>
                          </div>
                          <div className="nwm-detail__actions">
                            <button type="button" className="nwm-btn nwm-btn--ghost" onClick={() => startEdit(selectedDoc)}>
                              编辑 / 改范围
                            </button>
                            <button
                              type="button"
                              className="nwm-btn nwm-btn--ghost"
                              onClick={() => void openHistory(selectedDoc.id)}
                              disabled={historyLoading}
                            >
                              {historyLoading ? '读取历史…' : '版本历史'}
                            </button>
                          </div>
                        </div>

                        <div className="nwm-detail__badges">
                          <Badge tone="accent">V{selectedDoc.revision}</Badge>
                          <Badge tone={selectedDoc.scope === 'workspace' ? 'ok' : selectedDoc.scope === 'project' ? 'neutral' : 'accent'}>
                            {SCOPE_LABEL[selectedDoc.scope] ?? selectedDoc.scope}
                            {selectedDoc.scope === 'project' && selectedDoc.projectId ? ` · ${selectedDoc.projectId}` : ''}
                          </Badge>
                          <Badge tone="muted">{templateName(selectedDoc.type)}</Badge>
                          <Badge tone={selectedDoc.privacy === 'private' ? 'warn' : 'muted'}>{PRIVACY_LABEL[selectedDoc.privacy] ?? selectedDoc.privacy}</Badge>
                          <Badge tone={selectedDoc.status === 'active' ? 'ok' : 'warn'}>
                            {DOC_STATUS_LABEL[selectedDoc.status] ?? selectedDoc.status}
                          </Badge>
                          <Badge tone="muted">{AUTHORITY_LABEL[selectedDoc.authority] ?? selectedDoc.authority}</Badge>
                        </div>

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
                                  <Badge tone="muted">{source.kind}</Badge>
                                  <span>{source.text || '（未附原话）'}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="nwm-muted">这条记忆没有附带来源原话。</p>
                          )}
                          {selectedDoc.revisionNote ? (
                            <p className="nwm-status__meta">
                              本版说明：<span>{selectedDoc.revisionNote}</span>
                            </p>
                          ) : null}
                        </div>

                        {historyError ? (
                          <div className="nwm-notice nwm-notice--error" role="alert">
                            读取历史失败：{historyError}
                          </div>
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
                                      {entry.meta?.revisionNote ? <span className="nwm-history__note">{entry.meta.revisionNote}</span> : null}
                                    </summary>
                                    <pre className="nwm-history__body">{entry.document?.body || '（正文为空）'}</pre>
                                  </details>
                                </li>
                              ))}
                            </ol>
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <EmptyBlock
                        title="选择左侧一条记忆查看详情"
                        hint="详情来自 MyBrain 快照；来源、版本与作用域都是正式库记录。"
                      />
                    )}
                  </section>
                </div>
              </div>
            ) : null}

            {tab === 'proposals' ? (
              <div className="nwm-proposals">
                {reviewError ? (
                  <div className="nwm-notice nwm-notice--error" role="alert">
                    处理提案失败：{reviewError}
                  </div>
                ) : null}
                <section className="nwm-panel">
                  <div className="nwm-panel__head">
                    <div>
                      <h2>待确认提案</h2>
                      <p>提案只能由本人接受或拒绝；接受后才通过既有写入服务生成或更新正式记忆版本。</p>
                    </div>
                    <Badge tone={pendingProposals.length > 0 ? 'warn' : 'muted'}>{pendingProposals.length} 条待确认</Badge>
                  </div>
                  {pendingProposals.length === 0 ? (
                    <EmptyBlock
                      title="没有待确认的提案"
                      hint="现有捕获 / 复盘规则在对话或手动 review 后只会生成 pending 提案；本面板不制造假候选。"
                    />
                  ) : (
                    <ul className="nwm-proposal-list">
                      {pendingProposals.map((proposal: any) => {
                        const busy = reviewBusy !== null && reviewBusy.endsWith(`:${proposal.id}`)
                        const proposed = proposal.proposed ?? {}
                        const changes: any[] = Array.isArray(proposal.diff?.changes) ? proposal.diff.changes : []
                        return (
                          <li key={proposal.id} className="nwm-proposal" data-proposal-id={proposal.id}>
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
                              <div className="nwm-diff">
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
                            ) : (
                              <div className="nwm-proposal__body">
                                <span className="nwm-muted">提议正文</span>
                                <pre>{proposed.body || '（正文为空）'}</pre>
                              </div>
                            )}
                            <div className="nwm-proposal__actions">
                              {conflictId === proposal.id ? (
                                <>
                                  <span className="nwm-muted">目标已有新版本，请选择处理方式：</span>
                                  <button
                                    type="button"
                                    className="nwm-btn nwm-btn--primary"
                                    data-nwm-action="keep-both"
                                    onClick={() => void reviewProposal(proposal, 'accept', 'keep_both')}
                                    disabled={busy}
                                  >
                                    保留双方（另存新记忆）
                                  </button>
                                  <button
                                    type="button"
                                    className="nwm-btn nwm-btn--danger"
                                    data-nwm-action="overwrite"
                                    onClick={() => void reviewProposal(proposal, 'accept', 'overwrite')}
                                    disabled={busy}
                                  >
                                    覆盖当前目标
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="nwm-btn nwm-btn--primary"
                                    data-nwm-action="accept"
                                    onClick={() => void reviewProposal(proposal, 'accept')}
                                    disabled={busy}
                                  >
                                    {busy ? '处理中…' : '接受并写入正式记忆'}
                                  </button>
                                  <button
                                    type="button"
                                    className="nwm-btn nwm-btn--ghost"
                                    data-nwm-action="reject"
                                    onClick={() => void reviewProposal(proposal, 'reject')}
                                    disabled={busy}
                                  >
                                    拒绝
                                  </button>
                                </>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>

                {reviewedProposals.length > 0 ? (
                  <section className="nwm-panel">
                    <div className="nwm-panel__head">
                      <div>
                        <h2>最近已处理</h2>
                        <p>只读回执，来自 MyBrain 提案记录。</p>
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
              <div className="nwm-traces">
                <section className="nwm-panel">
                  <div className="nwm-panel__head">
                    <div>
                      <h2>召回 traces · 只读审计</h2>
                      <p>
                        来自 No996 Memory Engine 持久化的历史召回记录；只有真正拼入运行输入的记忆才记为“已提供”，预览不算提供。
                      </p>
                    </div>
                    <button type="button" className="nwm-btn nwm-btn--ghost" onClick={() => void loadTraces()} disabled={traceLoading}>
                      <RefreshGlyph /> {traceLoading ? '读取中…' : '刷新记录'}
                    </button>
                  </div>
                  {traceError ? (
                    <div className="nwm-notice nwm-notice--error" role="alert">
                      读取召回记录失败：{traceError}
                    </div>
                  ) : null}
                  {traceData && traceData.traces.length === 0 ? (
                    <EmptyBlock
                      title="还没有召回记录"
                      hint="引擎只有在既有工作台运行时执行过 prepareTurn 才会写入 trace；当前官方 Host 未接入每轮注入，因此这里为空是如实状态。"
                    />
                  ) : null}
                  {traceData && traceData.traces.length > 0 ? (
                    <>
                      <p className="nwm-muted nwm-trace-total">
                        显示最近 {traceData.traces.length} 条 / 共 {traceData.total} 条
                      </p>
                      <ul className="nwm-trace-list">
                        {traceData.traces.map((trace: any) => (
                          <li key={trace.traceId} className="nwm-trace">
                            <div className="nwm-trace__head">
                              <div className="nwm-detail__badges">
                                <Badge tone={OUTCOME_TONE[trace.outcome] ?? 'neutral'}>{OUTCOME_LABEL[trace.outcome] ?? trace.outcome}</Badge>
                                <Badge tone="muted">{formatTime(trace.createdAt)}</Badge>
                                <Badge tone="muted">
                                  {formatChars(trace.usedChars ?? 0, trace.budgetChars ?? 0)}
                                </Badge>
                                {trace.truncated ? <Badge tone="warn">已截断</Badge> : null}
                              </div>
                              <code className="nwm-trace__id">{trace.traceId}</code>
                            </div>
                            <dl className="nwm-kv nwm-kv--compact">
                              <div>
                                <dt>会话</dt>
                                <dd>
                                  {trace.conversationId ? (
                                    <button type="button" className="nwm-link nwm-mono" onClick={() => setBindingConvId(trace.conversationId)}>
                                      {trace.conversationId}
                                    </button>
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
                                    <span className="nwm-badge nwm-badge--ok">
                                      {item.title} · V{item.revision}
                                    </span>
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

                <section className="nwm-panel">
                  <div className="nwm-panel__head">
                    <div>
                      <h2>会话作用域绑定 · 只读查询</h2>
                      <p>按会话 ID 读取 Memory Engine 保存的绑定范围（人设 / 产品 / 渠道 / 项目）；本面板不在此处写入绑定。</p>
                    </div>
                  </div>
                  <div className="nwm-binding-form">
                    <input
                      data-nwm-field="binding-conversation"
                      value={bindingConvId}
                      onChange={(event) => setBindingConvId(event.target.value)}
                      placeholder="输入会话 ID（UUID），或点击上方 trace 中的会话"
                      aria-label="会话 ID"
                      spellCheck={false}
                    />
                    <button type="button" className="nwm-btn nwm-btn--ghost" data-nwm-action="lookup-binding" onClick={() => void lookupBinding()} disabled={bindingLoading}>
                      {bindingLoading ? '查询中…' : '查询绑定'}
                    </button>
                  </div>
                  {bindingError ? (
                    <div className="nwm-notice nwm-notice--error" role="alert">
                      {bindingError}
                    </div>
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
            ) : null}

            <footer className="nwm-footer">
              <span>
                插件 <code>{meta?.plugin?.name ?? name}</code> v{meta?.plugin?.version ?? '0.1.0'} · 官方 DSH Web Host / Client
              </span>
              <span>
                数据归属：仅当前数据根内 <code>MyBrain/</code> 与 <code>workbench/memory-engine/state.json</code>；停用或卸载插件不会删除数据。
              </span>
            </footer>
          </>
        )}
      </div>
    </div>
  )
}

/* ------------------------------ slot exports ----------------------------- */

export function apply(ctx: any) {
  // Style lives exactly as long as the plugin entry; nothing leaks after unload.
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-plugin', 'no996-workbench-memory')
    style.textContent = css
    document.head.appendChild(style)
    return () => {
      style.remove()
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
            label: () => '我的记忆',
          },
          MemoryGlyph,
        ),
      ),
    'workbench-memory: sidebar entry',
  )
}
