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
import type { ReactNode } from 'react'
import css from './styles.css'
import {
  KnowledgeErrorView,
  KnowledgeLoadingView,
  KnowledgeOverview,
  KnowledgeSubHeader,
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

export const name = 'no996-workbench-knowledge-client'
export const inject = ['slots', 'layout']

const PANEL_KEY = 'no996.workbench-knowledge'
const API_PREFIX = '/api/workbench-knowledge'
const POLL_MS = 2500
const HIDDEN_POLL_MS = 10000
const LONG_POLL_WAIT_MS = 20000
const LONG_POLL_TIMEOUT_MS = 28000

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

type ApiOptions = { method?: string; body?: unknown; signal?: AbortSignal; timeoutMs?: number }

async function api<T = any>(path: string, options?: ApiOptions): Promise<T> {
  const hasBody = options?.body !== undefined
  const controller = new AbortController()
  let timedOut = false
  let timer: ReturnType<typeof setTimeout> | null = null
  const onAbort = () => { try { controller.abort() } catch { /* ignore */ } }
  if (options?.signal) {
    if (options.signal.aborted) onAbort()
    else options.signal.addEventListener('abort', onAbort, { once: true })
  }
  if (options?.timeoutMs && options.timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true
      try { controller.abort() } catch { /* ignore */ }
    }, options.timeoutMs)
  }
  try {
    let response: Response
    try {
      response = await fetch(`${API_PREFIX}${path}`, {
        method: options?.method ?? (hasBody ? 'POST' : 'GET'),
        credentials: 'same-origin',
        headers: hasBody ? { 'content-type': 'application/json' } : undefined,
        body: hasBody ? JSON.stringify(options?.body) : undefined,
        signal: controller.signal,
      })
    } catch {
      if (options?.signal?.aborted) throw new ApiError('请求已取消。', 0, 'ABORTED')
      if (timedOut) throw new ApiError('请求超时，请稍后重试。', 0, 'TIMEOUT')
      throw new ApiError('无法连接到知识库服务，请确认当前 DSH Host 仍在运行。', 0, 'NETWORK_ERROR')
    }
    let text = ''
    try {
      text = await response.text()
    } catch {
      if (options?.signal?.aborted) throw new ApiError('请求已取消。', 0, 'ABORTED')
      if (timedOut) throw new ApiError('请求超时，请稍后重试。', 0, 'TIMEOUT')
      throw new ApiError('读取知识库响应失败，请稍后重试。', 0, 'NETWORK_ERROR')
    }
    let payload: any = null
    if (text) {
      try { payload = JSON.parse(text) } catch { payload = null }
    }
    if (!response.ok) {
      const error = payload && typeof payload === 'object' ? payload.error : null
      const fallback = response.status === 401 ? '未授权或登录已失效，请重新连接。'
        : response.status === 403 ? '当前身份无权访问该知识库路径。'
          : response.status === 404 ? '知识库接口未挂载（404）。'
            : response.status === 423 ? '知识库正被另一个实例写入，当前为只读模式。'
              : `请求失败（HTTP ${response.status}）`
      throw new ApiError(error?.message || fallback, response.status, error?.code, error?.action)
    }
    return payload as T
  } finally {
    if (timer) clearTimeout(timer)
    if (options?.signal) options.signal.removeEventListener('abort', onAbort)
  }
}

function describeError(error: unknown): string {
  if (error instanceof ApiError) return error.code && !error.message.includes(error.code) ? `${error.message}（${error.code}）` : error.message
  if (error instanceof Error) return error.message
  return '未知错误'
}

function errorCode(error: unknown): string | null {
  return error instanceof ApiError ? error.code : null
}

function errorStatus(error: unknown): number {
  return error instanceof ApiError ? error.status : 0
}

function isAbortError(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'ABORTED'
}

function explainRootError(code?: string | null): string | null {
  if (!code || code === 'DATA_ROOT_UNCONFIGURED') return null
  switch (code) {
    case 'DATA_ROOT_REQUIRED': return '请填写知识库目录的绝对路径。'
    case 'DATA_ROOT_NOT_ABSOLUTE': return '路径必须是绝对路径（例如 D:/知识库/超级AI助理）。'
    case 'DATA_ROOT_UNSAFE': return '该路径不安全：不能是盘符根、用户主目录、DSH 数据根或记忆目录，也不能与记忆目录相互包含。'
    case 'DATA_ROOT_CONFLICT_MEMORY': return '该路径与记忆数据目录冲突，请换一个独立目录。'
    case 'ROOT_LOCKED': return '当前库根已由工作台启动参数或环境变量锁定，不能在面板内修改。'
    default: return `该路径不可用（${code}）。`
  }
}

function formatTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function formatFullTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function shortHash(hash?: string | null): string {
  if (!hash) return '—'
  const text = String(hash)
  return text.length > 16 ? `${text.slice(0, 16)}…` : text
}

function libKeyOf(m: any): string {
  return `${m?.configured ? '1' : '0'}|${m?.root ?? ''}|${m?.libraryId ?? ''}`
}

function canReconfigureRoot(meta: any): boolean {
  if (!meta) return false
  if (meta.settingsEditable === false) return false
  if (meta.settingsEditable === true) return true
  const source = meta.rootSource == null ? '' : String(meta.rootSource)
  if (source === 'config' || source.startsWith('env')) return false
  return source === 'settings' || source === 'workbench' || source === '' || !meta.configured
}

function walkFiles(nodes: any[], out: any[] = []): any[] {
  if (!Array.isArray(nodes)) return out
  for (const node of nodes) {
    if (!node) continue
    if (node.type === 'file') out.push(node)
    else if (node.children) walkFiles(node.children, out)
  }
  return out
}

function walkDirs(nodes: any[], out: any[] = []): any[] {
  if (!Array.isArray(nodes)) return out
  for (const node of nodes) {
    if (!node) continue
    if (node.type === 'dir') { out.push(node); if (node.children) walkDirs(node.children, out) }
  }
  return out
}

function countFiles(node: any): number {
  if (node.type === 'file') return 1
  return ((node.children ?? []) as any[]).reduce((sum, child) => sum + countFiles(child), 0)
}

function normalizeTemplateChildren(value: any): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value) {
    if (typeof item === 'string' && item.trim()) out.push(item.trim())
    else if (item && typeof item === 'object' && typeof item.name === 'string' && item.name.trim()) out.push(item.name.trim())
  }
  return out
}

function changeTypeLabel(type: string): string {
  switch (type) {
    case 'added': return '新增'
    case 'updated': return '更新'
    case 'removed': return '删除'
    case 'skill-updated': return '技能更新'
    case 'skill-removed': return '技能移除'
    default: return type || '变更'
  }
}

function changeTypeTone(type: string): 'added' | 'updated' | 'removed' {
  if (type === 'added') return 'added'
  if (type === 'removed' || type === 'skill-removed') return 'removed'
  return 'updated'
}

function compareChanges(a: any, b: any): number {
  const ra = typeof a?.revision === 'number' ? a.revision : 0
  const rb = typeof b?.revision === 'number' ? b.revision : 0
  if (ra !== rb) return rb - ra
  const ta = String(a?.at ?? '')
  const tb = String(b?.at ?? '')
  if (ta !== tb) return tb.localeCompare(ta)
  return String(a?.rel ?? '').localeCompare(String(b?.rel ?? ''))
}

/* --------------------------- module-level intent ------------------------- */

type Tab = 'home' | 'library' | 'projects' | 'skills' | 'recent'

type KnowledgeIntent = {
  projectId?: string | null
  docRel?: string | null
  tab?: Tab
  at: number
}

let pendingIntent: KnowledgeIntent | null = null
const intentSubscribers = new Set<() => void>()

function requestKnowledgeIntent(intent?: { projectId?: string | null; docRel?: string | null; tab?: Tab }): void {
  pendingIntent = { ...(intent ?? {}), at: Date.now() }
  for (const listener of [...intentSubscribers]) {
    try { listener() } catch { /* ignore */ }
  }
}

/* --------------------------- per-session seen rev ------------------------ */

const seenMemory = new Map<string, number>()

function seenStorageKey(sessionId: string, libKey: string): string {
  return `no996:knowledge:seen:${sessionId}:${libKey}`
}

function readSeen(key: string): number | null {
  let raw: string | null = null
  try {
    if (typeof window !== 'undefined' && window.localStorage) raw = window.localStorage.getItem(key)
  } catch { raw = null }
  if (raw === null || raw === undefined) {
    const mem = seenMemory.get(key)
    return typeof mem === 'number' && Number.isFinite(mem) ? mem : null
  }
  const n = Number(raw)
  if (!Number.isFinite(n)) return null
  return n
}

function writeSeen(key: string, revision: number): void {
  seenMemory.set(key, revision)
  try {
    if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(key, String(revision))
  } catch { /* in-memory fallback already written */ }
}

/* --------------------------------- icons --------------------------------- */

type IconProps = { size?: number }
function KnowledgeGlyph({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      <path d="M9 7.5h6.5M9 11h4.5" />
    </svg>
  )
}
function HomeGlyph({ size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9.5V20h13V9.5" /><path d="M10 20v-5.5h4V20" />
    </svg>
  )
}
function FolderGlyph({ size = 15, open = false }: IconProps & { open?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={open ? 'M3.5 7V5.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h7A1.5 1.5 0 0 1 19.5 8v1' : 'M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6.5Z'} />
      {open ? <path d="M3.5 9h17L18.5 19.5H5L3.5 9Z" /> : null}
    </svg>
  )
}
function FileGlyph({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3.5h8l4.5 4.5v12.5H6V3.5Z" /><path d="M14 3.5V8h4.5" />
    </svg>
  )
}
function PlusGlyph({ size = 15 }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
}
function RefreshGlyph({ size = 14 }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4.2L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.2L20 15.5M20 20v-4.5h-4.5" /></svg>
}
function SearchGlyph({ size = 15 }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>
}
function CheckGlyph({ size = 14 }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5L19.5 7" /></svg>
}
function SkillGlyph({ size = 15 }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 2.5 5 13h6l-1 8.5L18 11h-6l1-8.5Z" /></svg>
}
function BackGlyph({ size = 14 }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5.5 8 12l7 6.5" /></svg>
}

/* --------------------------------- types --------------------------------- */

type TreeNode = {
  name: string; rel: string; type: 'dir' | 'file'; kind?: string; editable?: boolean; size?: number | null;
  updatedAt?: string | null; skill?: string | null; children?: TreeNode[]
}

type EditorState = {
  rel: string; content: string; saved: string; hash: string; editable: boolean; dirty: boolean;
  loading: boolean; binary: boolean; tooLarge: boolean; conflict: boolean
}

/* ------------------------------- setup view ------------------------------ */

function SetupView({ meta, mode = 'setup', onDone, onCancel }: {
  meta: any; mode?: 'setup' | 'reconfigure'; onDone: (result: any) => Promise<void> | void; onCancel?: () => void
}) {
  const initialRoot = meta?.configured && meta?.root ? String(meta.root) : ''
  const rootLocked = Boolean(meta?.configured && (meta?.settingsEditable === false || meta?.rootSource === 'config' || String(meta?.rootSource || '').startsWith('env')))
  const [rootInput, setRootInput] = useState(initialRoot)
  const [preview, setPreview] = useState<any | null>(null)
  const [busy, setBusy] = useState<'preview' | 'confirm' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [includeTemplates, setIncludeTemplates] = useState(false)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const ctrlRef = useRef<AbortController | null>(null)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
      try { ctrlRef.current?.abort() } catch { /* ignore */ }
    }
  }, [])

  const invalidatePreview = () => {
    seqRef.current += 1
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    ctrlRef.current = null
    setPreview(null)
    setError(null)
    setSaved(null)
  }

  const runPreview = async () => {
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : '')
    if (!trimmed) { setError('请先填写知识库目录的绝对路径。'); setPreview(null); return }
    seqRef.current += 1
    const seq = seqRef.current
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    ctrlRef.current = ctrl
    setBusy('preview'); setError(null); setSaved(null); setPreview(null)
    try {
      const result = await api('/bootstrap/preview', { method: 'POST', body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 20000 })
      if (!aliveRef.current || seq !== seqRef.current) return
      setPreview(result)
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return
      if (isAbortError(e)) return
      setError(describeError(e))
    } finally {
      if (aliveRef.current && seq === seqRef.current) setBusy(null)
    }
  }

  const confirm = async () => {
    if (!preview) return
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : '')
    if (!trimmed) { setError('请先填写知识库目录的绝对路径。'); return }
    if (busy) return
    const dirs: any[] = Array.isArray(preview.dirs) ? preview.dirs : []
    const templateSubdirs: string[] = []
    for (const d of dirs) {
      const kids = normalizeTemplateChildren(d?.children)
      if (kids.length === 0) continue
      for (const child of kids) templateSubdirs.push(`${d.name}/${child}`)
    }
    let body: any
    if (includeTemplates) {
      body = templateSubdirs.length > 0 ? { dataRoot: trimmed, subdirs: templateSubdirs } : { dataRoot: trimmed, includeTemplates: true }
    } else {
      body = { dataRoot: trimmed, subdirs: [] }
    }
    seqRef.current += 1
    const seq = seqRef.current
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    ctrlRef.current = ctrl
    setBusy('confirm'); setError(null); setSaved(null)
    try {
      // Reconfiguring an already-initialized library switches the configured
      // data root through /config. A target that already contains a library is
      // loaded as-is; an empty target lands on the normal initialization
      // wizard after the Host rebinds. Fresh setup keeps using bootstrap.
      const result = mode === 'reconfigure'
        ? await api('/config', { method: 'POST', body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 30000 })
        : await api('/bootstrap/confirm', { method: 'POST', body, signal: ctrl.signal, timeoutMs: 30000 })
      if (!aliveRef.current || seq !== seqRef.current) return
      const createdCount = Array.isArray(result?.created) ? result.created.length : 0
      const conflictCount = Array.isArray(result?.conflicts) ? result.conflicts.length : 0
      setSaved(mode === 'reconfigure'
        ? '已切换到新的知识库位置。'
        : `初始化完成：新建 ${createdCount} 个目录${conflictCount ? `，跳过 ${conflictCount} 个冲突路径` : ''}。`)
      await onDone(result)
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return
      if (isAbortError(e)) return
      setError(describeError(e))
    } finally {
      if (aliveRef.current) setBusy(null)
    }
  }

  const dirs: any[] = preview && Array.isArray(preview.dirs) ? preview.dirs : []
  const counts = {
    missing: dirs.filter((d) => d.status === 'missing').length,
    existing: dirs.filter((d) => d.status === 'existing').length,
    conflict: dirs.filter((d) => d.status === 'conflict').length,
  }
  let templateCount = 0
  for (const d of dirs) {
    const fromPreview = normalizeTemplateChildren(d?.children)
    const fallback = fromPreview.length > 0 ? fromPreview : normalizeTemplateChildren((meta?.template ?? []).find((t: any) => t?.name === d?.name)?.children)
    templateCount += fallback.length
  }
  const rootErrorText = explainRootError(meta?.rootError)

  return (
    <div className="nkb-setup" data-nkb-setup={mode} data-nkb-setup-mode={mode}>
      <section className="nkb-panel">
        <div className="nkb-panel__head">
          <h2>{mode === 'reconfigure' ? '重新配置知识库位置' : meta?.configured ? '初始化知识库' : '设置知识库位置'}</h2>
          {onCancel ? (
            <button type="button" className="nkb-btn nkb-btn--sm" onClick={onCancel} disabled={busy !== null} data-nkb-setup-cancel>取消</button>
          ) : null}
        </div>
        <p className="nkb-muted nkb-small" style={{ marginTop: 0 }}>
          知识库是保存在你电脑上的 Markdown 文件夹，遵循 11 大目录框架。请选择一个可写的绝对目录；插件不会扫描其他目录，也不会覆盖已有内容。确认前会先只读检查目录，只有确认后才会写入缺失目录。
        </p>
        {rootErrorText ? <div className="nkb-msg nkb-msg--warn" role="alert" data-nkb-root-error>{rootErrorText}</div> : null}
        <div className="nkb-setup__form">
          <input
            className="nkb-input"
            value={rootInput}
            onChange={(e) => { setRootInput(e.target.value); invalidatePreview() }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (busy === null) void runPreview() } }}
            placeholder="例如 D:/我的知识库/超级AI助理"
            aria-label="知识库目录路径"
            data-nkb-root-input
            autoComplete="off"
            spellCheck={false}
            disabled={rootLocked || busy !== null}
          />
          <button type="button" className="nkb-btn" onClick={() => void runPreview()} disabled={busy !== null || !(rootInput.trim() || meta?.root)} data-nkb-preview-btn aria-label="检查知识库目录">
            {busy === 'preview' ? <span className="nkb-spinner" aria-hidden="true" /> : <FolderGlyph />} 检查目录
          </button>
        </div>
        {rootLocked ? (
          <p className="nkb-muted nkb-small" style={{ marginBottom: 0 }}>当前目录由工作台或环境变量指定：<span className="nkb-mono">{meta.root}</span>，不能在面板中修改；仍可只读检查当前目录。</p>
        ) : null}
        {error ? <div className="nkb-msg nkb-msg--error" role="alert" data-nkb-setup-error style={{ marginTop: 10 }}>{error}</div> : null}
        {saved ? <div className="nkb-msg nkb-msg--ok" role="status" style={{ marginTop: 10 }}>{saved}</div> : null}
        {preview ? (
          <div className="nkb-preview" data-nkb-preview style={{ marginTop: 12 }}>
            <p className="nkb-small" data-nkb-preview-summary style={{ marginTop: 0 }}>
              <span className="nkb-mono">{preview.root}</span>{' '}
              {preview.rootExists ? '已存在，将只补充缺少的目录并保留已有文件。' : '尚不存在，确认后创建。'}
            </p>
            {preview.rootExists && preview.rootIsDir === false ? (
              <div className="nkb-msg nkb-msg--error" role="alert">该路径已存在同名文件而不是目录，无法作为知识库根。</div>
            ) : null}
            <div className="nkb-row nkb-preview__summary" style={{ marginTop: 8 }}>
              <span className="nkb-status" data-nkb-count-missing>将创建 {counts.missing}</span>
              <span className="nkb-status nkb-status--ok" data-nkb-count-existing>已存在 · 保留 {counts.existing}</span>
              <span className={`nkb-status ${counts.conflict > 0 ? 'nkb-status--danger' : ''}`} data-nkb-count-conflict>冲突 {counts.conflict}</span>
            </div>
            <div className="nkb-dir-list" style={{ marginTop: 10 }} role="list" aria-label="将检查的 11 个一级目录">
              {dirs.map((d: any) => {
                const status = d?.status === 'existing' || d?.status === 'conflict' ? d.status : 'missing'
                return (
                  <div key={d.name} role="listitem" className={`nkb-dir ${status === 'conflict' ? 'nkb-dir--conflict' : ''}`} data-nkb-dir={d.name} data-dir-status={status}>
                    <div><div className="nkb-dir__name">{d.name}</div><div className="nkb-dir__desc">{d.desc}</div></div>
                    <span className={`nkb-status ${status === 'conflict' ? 'nkb-status--danger' : status === 'existing' ? 'nkb-status--ok' : ''}`}>
                      {status === 'conflict' ? '同名文件冲突' : status === 'existing' ? '已存在 · 保留' : '将创建'}
                    </span>
                  </div>
                )
              })}
            </div>
            {counts.conflict > 0 ? (
              <div className="nkb-msg nkb-msg--warn" role="note" data-nkb-conflict-note style={{ marginTop: 8 }}>
                有 {counts.conflict} 个路径被同名文件占用：确认后会跳过这些路径，绝不覆盖或删除已有文件；如需自动创建，请先手动移走同名文件。
              </div>
            ) : null}
            <label className="nkb-row nkb-small nkb-check" style={{ marginTop: 10 }}>
              <input type="checkbox" checked={includeTemplates} onChange={(e) => setIncludeTemplates(e.target.checked)} data-nkb-include-templates disabled={busy !== null} />
              同时创建指南中的二级目录模板（可选，默认跳过）
            </label>
            {includeTemplates ? (
              <p className="nkb-muted nkb-small" data-nkb-template-hint style={{ marginTop: 4 }}>
                {templateCount > 0 ? `将额外补充 ${templateCount} 个二级目录，同样只创建缺失目录，不改动已有文件。` : '将为各一级目录补充指南中的二级目录（只创建缺失目录）。'}
              </p>
            ) : null}
            <div className="nkb-row" style={{ marginTop: 12 }}>
              <button type="button" className="nkb-btn nkb-btn--primary" onClick={() => void confirm()} disabled={busy !== null} data-nkb-confirm-btn>
                {busy === 'confirm' ? <span className="nkb-spinner" aria-hidden="true" /> : <CheckGlyph />} {busy === 'confirm' ? '处理中…' : mode === 'reconfigure' ? (preview.rootExists ? '切换到此目录' : '切换并进入初始化') : preview.rootExists ? '确认并连接此目录' : '确认并初始化知识库'}
              </button>
              <span className="nkb-muted nkb-small">只创建缺失目录，不改写任何已有文件。</span>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}

/* -------------------------------- tree view ------------------------------ */

function TreeBranch({ node, depth, currentRel, onOpenFile }: { node: TreeNode; depth: number; currentRel: string | null; onOpenFile: (rel: string) => void }) {
  const [open, setOpen] = useState(depth === 0 && (node.children?.length ?? 0) > 0)
  const files = countFiles(node)
  if (node.type === 'file') {
    return (
      <button
        type="button"
        className="nkb-tree__file"
        aria-current={currentRel === node.rel ? 'true' : undefined}
        onClick={() => onOpenFile(node.rel)}
        title={node.rel}
        data-nkb-tree-file={node.rel}
      >
        {node.kind === 'document' ? '· ' : '◦ '}{node.name}
      </button>
    )
  }
  return (
    <div className="nkb-tree__group">
      <button
        type="button"
        className="nkb-tree__row"
        aria-expanded={open}
        aria-label={`${node.name} 目录，${open ? '已展开' : '已收起'}`}
        onClick={() => setOpen((v) => !v)}
        title={node.rel || node.name}
        data-nkb-tree-dir={node.rel || node.name}
      >
        <span aria-hidden="true" style={{ width: 10, display: 'inline-block', flex: 'none' }}>{open ? '▾' : '▸'}</span>
        <FolderGlyph open={open} />
        <span className="nkb-tree__name">{node.name}</span>
        <span className="nkb-tree__count">{files || ''}</span>
      </button>
      {open && node.children && node.children.length > 0 ? (
        <div className="nkb-tree__children">
          {node.children.map((child) => <TreeBranch key={child.rel} node={child} depth={depth + 1} currentRel={currentRel} onOpenFile={onOpenFile} />)}
        </div>
      ) : null}
    </div>
  )
}

/* --------------------------------- editor -------------------------------- */

type EditorPaneProps = {
  editor: EditorState | null
  saving: boolean
  busy: boolean
  readOnly: boolean
  saveError: string | null
  notice: string | null
  projectOf: any | null
  allDirs: any[]
  onChange: (value: string) => void
  onSave: () => void
  onReload: () => void
  onDiscard: () => void
  onDelete: () => void
  onMove: (toDir: string, newName: string) => Promise<boolean>
  onSetDelivery?: () => void
  onBack: () => void
}

function EditorPane({ editor, saving, busy, readOnly, saveError, notice, projectOf, allDirs, onChange, onSave, onReload, onDiscard, onDelete, onMove, onSetDelivery, onBack }: EditorPaneProps) {
  const [moveOpen, setMoveOpen] = useState(false)
  const [moveDir, setMoveDir] = useState('')
  const [moveName, setMoveName] = useState('')
  const [moving, setMoving] = useState(false)

  useEffect(() => {
    setMoveOpen(false)
    setMoving(false)
  }, [editor?.rel])

  if (!editor) {
    return (
      <div className="nkb-empty" data-nkb-editor-empty>
        <p className="nkb-empty__title">选择左侧文档开始阅读或编辑</p>
        <span>也可以直接在本地用任意编辑器修改文件，这里会自动更新。</span>
      </div>
    )
  }
  const originalDir = editor.rel.includes('/') ? editor.rel.slice(0, editor.rel.lastIndexOf('/')) : ''
  const mode: 'loading' | 'binary' | 'too-large' | 'unsupported' | 'locked' | 'editable' = editor.loading ? 'loading'
    : editor.binary ? 'binary'
      : editor.tooLarge ? 'too-large'
        : !editor.editable ? 'unsupported'
          : readOnly ? 'locked'
            : 'editable'
  const canMove = mode === 'editable' && !editor.dirty
  const openMove = () => {
    setMoveDir(originalDir)
    setMoveName(editor.rel.split('/').pop() || '')
    setMoveOpen((v) => !v)
  }
  const submitMove = async (e?: any) => {
    if (e?.preventDefault) e.preventDefault()
    if (moving) return
    setMoving(true)
    try {
      const ok = await onMove(moveDir, moveName)
      if (ok) setMoveOpen(false)
    } finally {
      setMoving(false)
    }
  }

  return (
    <div className="nkb-editor" data-nkb-editor={editor.rel} data-nkb-editor-mode={mode}>
      <div className="nkb-editor__head">
        <div className="nkb-editor__title">
          <button type="button" className="nkb-btn nkb-btn--sm nkb-back" onClick={onBack} aria-label="返回资料列表" data-nkb-back><BackGlyph /> 返回列表</button>
          <div style={{ minWidth: 0 }}>
            <div className="nkb-editor__path" data-nkb-editor-path>{editor.rel}</div>
            <div className="nkb-row nkb-small nkb-muted" style={{ marginTop: 3 }}>
              {editor.loading ? <span className="nkb-status">载入中…</span>
                : editor.dirty ? <span className="nkb-status nkb-status--warn" data-nkb-dirty>有未保存更改</span>
                  : <span className="nkb-status nkb-status--ok" data-nkb-saved><CheckGlyph size={12} /> 已保存</span>}
              {projectOf ? <span>属于项目：{projectOf.name}</span> : null}
              <span>修改后自动刷新目录与索引</span>
            </div>
          </div>
        </div>
        <div className="nkb-row nkb-editor__actions">
          {projectOf && onSetDelivery ? (
            <button type="button" className="nkb-btn nkb-btn--sm" onClick={onSetDelivery} disabled={busy || readOnly || editor.loading || editor.dirty} title={editor.dirty ? '请先保存草稿' : '设为该项目的最新交付'} data-nkb-set-delivery>设为最新交付</button>
          ) : null}
          <button type="button" className="nkb-btn nkb-btn--sm" onClick={openMove} disabled={!canMove || busy || moving} title={editor.dirty ? '请先保存或放弃草稿' : undefined} data-nkb-open-move aria-expanded={moveOpen}>移动</button>
          <button type="button" className="nkb-btn nkb-btn--sm nkb-btn--danger" onClick={onDelete} disabled={!editor.editable || busy || editor.loading || readOnly} data-nkb-delete aria-label={`删除 ${editor.rel}`}>删除</button>
        </div>
      </div>
      {notice ? <div className="nkb-msg nkb-msg--ok" role="status" data-nkb-editor-notice>{notice}</div> : null}
      {saveError ? <div className="nkb-msg nkb-msg--error" role="alert" data-nkb-save-error>{saveError}</div> : null}
      {editor.conflict ? (
        <div className="nkb-msg nkb-msg--warn" role="alert" data-nkb-conflict>
          <strong>保存冲突（409）：</strong>文件已被外部修改，你的草稿仍保留在这里，未覆盖磁盘版本。
          <button type="button" className="nkb-btn nkb-btn--sm" style={{ marginLeft: 8 }} onClick={onReload} data-nkb-reload-disk>重新载入磁盘版本（放弃草稿）</button>
        </div>
      ) : null}
      {moveOpen ? (
        <form className="nkb-move" onSubmit={(e) => void submitMove(e)} data-nkb-move-form>
          <div className="nkb-row">
            <label className="nkb-small nkb-row">目标目录
              <select className="nkb-input" value={moveDir} onChange={(e) => setMoveDir(e.target.value)} aria-label="移动目标目录" data-nkb-move-dir style={{ flex: 1, minWidth: 160 }}>
                <option value="">知识库根目录</option>
                {allDirs.map((d: any) => <option key={d.rel} value={d.rel}>{d.rel}</option>)}
                {moveDir && !allDirs.some((d: any) => d.rel === moveDir) ? <option value={moveDir}>{moveDir}</option> : null}
              </select>
            </label>
            <input className="nkb-input" value={moveName} onChange={(e) => setMoveName(e.target.value)} aria-label="移动后的文件名" data-nkb-move-name style={{ minWidth: 140 }} />
            <button type="submit" className="nkb-btn nkb-btn--sm nkb-btn--primary" disabled={moving || busy || !moveDir} data-nkb-move-confirm>{moving ? '移动中…' : '确认移动'}</button>
            <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => setMoveOpen(false)} disabled={moving}>取消</button>
          </div>
          <p className="nkb-muted nkb-small" style={{ margin: '6px 0 0' }}>移动前会再次确认；文档 ID 与引用保持不变。</p>
        </form>
      ) : null}
      {mode === 'loading' ? (
        <div className="nkb-empty"><span className="nkb-spinner" aria-hidden="true" /> 正在载入…</div>
      ) : mode === 'binary' ? (
        <div className="nkb-empty" data-nkb-editor-notice-binary><p className="nkb-empty__title">二进制或非文本文件</p><span>已在知识库中登记，当前只读展示；请用本地应用打开原文件。</span></div>
      ) : mode === 'too-large' ? (
        <div className="nkb-empty" data-nkb-editor-notice-too-large><p className="nkb-empty__title">文档超过 1 MiB</p><span>为避免卡顿暂不在面板内展示，可直接用本地编辑器打开。</span></div>
      ) : mode === 'unsupported' ? (
        <>
          <textarea className="nkb-textarea nkb-editor__textarea" readOnly value={editor.content} aria-label="文档内容（只读）" data-nkb-textarea />
          <div className="nkb-msg" data-nkb-editor-notice-unsupported>此类型仅支持只读预览，不能在面板内编辑。</div>
        </>
      ) : mode === 'locked' ? (
        <>
          <textarea className="nkb-textarea nkb-editor__textarea" readOnly value={editor.content} aria-label="文档内容（只读）" data-nkb-textarea />
          <div className="nkb-msg nkb-msg--warn" data-nkb-editor-notice-locked>当前知识库为只读模式（另一个实例正在写入此目录），可以查看但不能保存修改。</div>
        </>
      ) : (
        <>
          <textarea
            className="nkb-textarea nkb-editor__textarea"
            value={editor.content}
            onChange={(e) => onChange(e.target.value)}
            aria-label="文档内容"
            data-nkb-textarea
            spellCheck={false}
          />
          <div className="nkb-row nkb-row--between">
            <span className="nkb-muted nkb-small">支持 Markdown / YAML Frontmatter；保存前会校验文件哈希，外部修改会产生 409 冲突而不会覆盖。</span>
            <div className="nkb-row">
              <button type="button" className="nkb-btn nkb-btn--sm" onClick={onDiscard} disabled={saving || busy || !editor.dirty} data-nkb-discard>放弃更改</button>
              <button type="button" className="nkb-btn nkb-btn--primary nkb-btn--sm" onClick={onSave} disabled={saving || busy || !editor.dirty} data-nkb-save>
                {saving ? <span className="nkb-spinner" aria-hidden="true" /> : null} {saving ? '保存中…' : '保存文档'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/* ------------------------------- main panel ------------------------------ */

function KnowledgePanel({ layout }: { layout?: any }) {
  const [meta, setMeta] = useState<any | null>(null)
  const [tree, setTree] = useState<TreeNode[]>([])
  const [projects, setProjects] = useState<any[]>([])
  const [skills, setSkills] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('home')
  const [view, setView] = useState<'overview' | 'secondary'>('overview')
  const [categoryFilter, setCategoryFilter] = useState<KnowledgeCategory>('all')
  const [showSetup, setShowSetup] = useState(false)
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
  const [newProject, setNewProject] = useState({ name: '', category: '', owner: '', goal: '', next: '' })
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
  const [intentTick, setIntentTick] = useState(0)

  const metaRef = useRef<any | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const returnFocusRef = useRef<string | null>(null)
  const pendingFocusRef = useRef<'search' | 'new-doc' | null>(null)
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
    setView('overview')
    setCategoryFilter('all')
    setShowSetup(false)
    setError(null)
    setNotice(null)
    setSaveError(null)
    setEditorNotice(null)
    setSyncError(null)
    setReconfiguring(false)
    setShowNewDoc(false)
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
    if (!Array.isArray(incoming) || incoming.length === 0) return
    const map = logMapRef.current
    let added = false
    for (const change of incoming) {
      if (!change || typeof change !== 'object' || !change.type || !change.rel) continue
      const key = `${change.revision ?? ''}|${change.type}|${change.rel}|${change.at ?? ''}`
      if (!map.has(key)) { map.set(key, change); added = true }
    }
    if (!added) return
    const merged = Array.from(map.values()).sort(compareChanges).slice(0, 300)
    setChangeLog(merged)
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
      const binary = Boolean(doc.binary)
      const tooLarge = Boolean(doc.tooLarge)
      setEditor({
        rel: doc.rel ?? cur.rel,
        content: binary || tooLarge ? '' : (doc.content ?? ''),
        saved: binary || tooLarge ? '' : (doc.content ?? ''),
        hash: doc.hash ?? '',
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false, loading: false, binary, tooLarge, conflict: false,
      })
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
      const msg = describeError(e)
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
          setView('overview')
          setCategoryFilter('all')
          setShowSetup(false)
        }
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
        setLoadError(describeError(e))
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
          const msg = describeError(e)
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

  /* ------------------------------ open / editor ---------------------------- */

  const openDoc = useCallback(async (rel: string) => {
    if (!rel) return
    const cur = editorRef.current
    if (cur && cur.rel === rel && !cur.loading) {
      setTab('library'); setMobileDetail(true); setError(null)
      return
    }
    if (cur && cur.dirty && cur.rel !== rel) {
      if (typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改，切换到其他文档将丢失草稿。继续吗？')) return
    }
    const gen = genRef.current
    const seq = ++openDocSeqRef.current
    setTab('library')
    setMobileDetail(true)
    setError(null)
    setNotice(null)
    setSaveError(null)
    setEditorNotice(null)
    setEditor({ rel, content: '', saved: '', hash: '', editable: false, dirty: false, loading: true, binary: false, tooLarge: false, conflict: false })
    try {
      const doc = await api('/document/read', { method: 'POST', body: { rel } })
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      const binary = Boolean(doc.binary)
      const tooLarge = Boolean(doc.tooLarge)
      setEditor({
        rel: doc.rel ?? rel,
        content: binary || tooLarge ? '' : (doc.content ?? ''),
        saved: binary || tooLarge ? '' : (doc.content ?? ''),
        hash: doc.hash ?? '',
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false, loading: false, binary, tooLarge, conflict: false,
      })
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      if (isAbortError(e)) return
      setEditor(null)
      setError(describeError(e))
    }
  }, [])

  const reloadDoc = useCallback(async () => {
    const cur = editorRef.current
    if (!cur) return
    const gen = genRef.current
    const seq = ++openDocSeqRef.current
    setSaveError(null)
    setError(null)
    try {
      const doc = await api('/document/read', { method: 'POST', body: { rel: cur.rel } })
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      const binary = Boolean(doc.binary)
      const tooLarge = Boolean(doc.tooLarge)
      setEditor({
        rel: doc.rel ?? cur.rel,
        content: binary || tooLarge ? '' : (doc.content ?? ''),
        saved: binary || tooLarge ? '' : (doc.content ?? ''),
        hash: doc.hash ?? '',
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false, loading: false, binary, tooLarge, conflict: false,
      })
      setEditorNotice('已重新载入磁盘版本。')
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      if (isAbortError(e)) return
      if (errorStatus(e) === 404 || errorCode(e) === 'DOCUMENT_NOT_FOUND') {
        setEditor(null)
        setError('文档已不存在（可能已被移动或删除）。')
      } else {
        setError(describeError(e))
      }
    }
  }, [])

  const handleOpFailure = useCallback((e: unknown) => {
    if (isAbortError(e)) return
    setError(describeError(e))
    if (errorStatus(e) === 423 || errorCode(e) === 'LIBRARY_LOCKED') void reloadAll('lock')
  }, [reloadAll])

  const saveDoc = useCallback(async () => {
    const cur = editorRef.current
    if (!cur || !cur.dirty || savingRef.current) return
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setSaveError('当前知识库为只读模式（另一个实例正在写入此目录），无法保存。')
      return
    }
    savingRef.current = true
    setSaving(true)
    setSaveError(null)
    setEditorNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/save', { method: 'POST', body: { rel: cur.rel, content: cur.content, expectedHash: cur.hash } })
      if (!aliveRef.current || gen !== genRef.current) return
      const now = editorRef.current
      if (!now || now.rel !== cur.rel) return
      const stillSame = now.content === cur.content
      setEditor({ ...now, saved: cur.content, hash: res?.hash ?? now.hash, dirty: !stillSame, conflict: false })
      setEditorNotice('已保存。目录、搜索、总控台与会话右栏将自动更新。')
      setNotice('已保存。目录、搜索与总控台已自动更新。')
      // The Host has already incremented revision synchronously; reload immediately
      // (using the returned revision as the freshness signal).
      const returnedRevision = typeof res?.revision === 'number' ? res.revision : null
      if (returnedRevision !== null) {
        revRef.current = Math.max(revRef.current, returnedRevision)
      }
      await reloadAll('write')
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return
      if (isAbortError(e)) return
      const code = errorCode(e)
      const status = errorStatus(e)
      if (status === 409 || code === 'HASH_CONFLICT' || code === 'DOCUMENT_MISSING' || code === 'CONFLICT') {
        const now = editorRef.current
        if (now && now.rel === cur.rel) setEditor({ ...now, conflict: true })
        if (code === 'DOCUMENT_MISSING') {
          setSaveError('保存冲突（409）：文档已在外部被删除或移动。你的草稿仍保留在这里，请重新载入或另存为新文档。')
        } else {
          setSaveError('保存冲突（409）：文件已被外部修改，你的草稿仍保留在这里，未覆盖磁盘版本。请重新载入磁盘版本后手动合并。')
        }
      } else {
        setSaveError(describeError(e))
        if (status === 423 || code === 'LIBRARY_LOCKED') void reloadAll('lock')
      }
    } finally {
      savingRef.current = false
      if (aliveRef.current) setSaving(false)
    }
  }, [reloadAll])

  /* ------------------------------- operations ------------------------------ */

  const createDoc = useCallback(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法新建文档。'); return }
    const name = newDocName.trim()
    if (!name) { setError('请填写新文档文件名。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/create', { method: 'POST', body: { dir: newDocDir, name } })
      if (!aliveRef.current || gen !== genRef.current) return
      setShowNewDoc(false)
      setNewDocName('')
      setNotice('已创建文档。')
      await reloadAll('create')
      if (res?.rel) await openDoc(res.rel)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [newDocDir, newDocName, reloadAll, openDoc, handleOpFailure])

  const moveDoc = useCallback(async (rel: string, toDir: string, newName?: string): Promise<boolean> => {
    const cur = editorRef.current
    if (cur && cur.dirty) { setError('请先保存或放弃未保存更改，再移动文档。'); return false }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法移动文档。'); return false }
    const dir = toDir.trim()
    const name = (newName ?? '').trim()
    if (!dir) { setError('请选择目标目录。'); return false }
    const finalName = name || rel.split('/').pop() || ''
    if (!finalName) { setError('请填写新文件名。'); return false }
    const target = `${dir.replace(/\/+$/, '')}/${finalName}`
    if (target === rel) { setError('目标位置与当前位置相同。'); return false }
    if (typeof window !== 'undefined' && !window.confirm(`确定将「${rel}」移动到「${target}」吗？`)) return false
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/move', { method: 'POST', body: { rel, toDir: dir, newName: finalName } })
      if (!aliveRef.current || gen !== genRef.current) return false
      await reloadAll('move')
      if (res?.rel) await openDoc(res.rel)
      setNotice('已移动文档，ID 与引用保持不变。')
      return true
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
      return false
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, openDoc, handleOpFailure])

  const deleteDoc = useCallback(async (rel: string) => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法删除文档。'); return }
    if (typeof window !== 'undefined' && !window.confirm(`确定删除「${rel}」吗？\n文件会移入知识库回收站（.no996/trash），不会立即永久删除。`)) return
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      await api('/document/delete', { method: 'POST', body: { rel, confirm: true } })
      if (!aliveRef.current || gen !== genRef.current) return
      openDocSeqRef.current += 1
      setEditor(null)
      setSaveError(null)
      setEditorNotice(null)
      setMobileDetail(false)
      await reloadAll('delete')
      setNotice('文档已移入知识库回收站。')
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const createProject = useCallback(async () => {
    const np = newProjectRef.current
    const name = np.name.trim()
    if (!name) { setError('请填写项目名称。'); return }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法创建项目。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/project/create', { method: 'POST', body: { name, category: np.category.trim(), owner: np.owner.trim(), goal: np.goal.trim(), next: np.next.trim() } })
      if (!aliveRef.current || gen !== genRef.current) return
      setNewProject({ name: '', category: '', owner: '', goal: '', next: '' })
      await reloadAll('project-create')
      setTab('projects')
      setMobileDetail(false)
      setNotice(`已创建项目「${res?.project?.name ?? name}」，已生成 8 个标准子目录并更新 00 项目索引。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const setDelivery = useCallback(async (projectId: string, rel: string) => {
    if (!projectId || !rel) return
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法设置最新交付。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      await api('/delivery/set', { method: 'POST', body: { projectId, rel } })
      if (!aliveRef.current || gen !== genRef.current) return
      setDeliveryPick((prev) => { const next = { ...prev }; delete next[projectId]; return next })
      await reloadAll('delivery-set')
      setNotice('已设为最新交付，总控台与项目索引同步更新。')
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const runSearch = useCallback(async (includeOverride?: boolean, queryOverride?: string) => {
    const q = (queryOverride ?? queryRef.current).trim()
    const include = includeOverride ?? includeArchiveRef.current
    if (!q) { setResults(null); return }
    const gen = genRef.current
    const seq = ++searchSeqRef.current
    setSearching(true); setError(null)
    try {
      const res = await api('/search', { method: 'POST', body: { query: q, limit: 30, includeArchive: include } })
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return
      setResults(Array.isArray(res?.results) ? res.results : [])
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return
      if (!isAbortError(e)) handleOpFailure(e)
    } finally {
      if (aliveRef.current && seq === searchSeqRef.current) setSearching(false)
    }
  }, [handleOpFailure])
  runSearchRef.current = async () => { await runSearch() }

  const syncNow = useCallback(async () => {
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null); setSyncError(null)
    const gen = genRef.current
    try {
      const res = await api('/sync', { method: 'POST', body: {}, timeoutMs: 30000 })
      if (!aliveRef.current || gen !== genRef.current) return
      await reloadAll('sync')
      const rev = res?.revision ?? metaRef.current?.revision
      setNotice(`已重新检查知识库${typeof rev === 'number' ? `（当前修订 r${rev}）` : ''}。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) {
        const msg = describeError(e)
        setError(msg)
        setSyncError(msg)
        if (errorStatus(e) === 423 || errorCode(e) === 'LIBRARY_LOCKED') void reloadAll('lock')
      }
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll])

  const expandSubdirs = useCallback(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法补充目录模板。'); return }
    if (expanding) return
    if (typeof window !== 'undefined' && !window.confirm('将为 11 个一级目录补充指南中的二级目录模板。只创建缺少的目录，不会改动已有文件。继续吗？')) return
    setExpanding(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/bootstrap/confirm', { method: 'POST', body: { includeTemplates: true }, timeoutMs: 30000 })
      if (!aliveRef.current || gen !== genRef.current) return
      await reloadAll('expand-templates')
      const created = Array.isArray(res?.created) ? res.created.length : 0
      setNotice(`已补充二级目录模板（新建 ${created} 个路径）。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setExpanding(false)
    }
  }, [expanding, reloadAll, handleOpFailure])

  const handleSetupDone = useCallback(async (result: any) => {
    const created = Array.isArray(result?.created) ? result.created.length : 0
    const conflicts = Array.isArray(result?.conflicts) ? result.conflicts.length : 0
    setReconfiguring(false)
    setShowSetup(false)
    setView('overview')
    setCategoryFilter('all')
    await reloadAll('bootstrap')
    if (result && result.created === undefined) {
      setNotice('已切换知识库位置。')
    } else {
      setNotice(`初始化完成：新建 ${created} 个路径${conflicts ? `，跳过 ${conflicts} 个冲突路径` : ''}。`)
    }
  }, [reloadAll])

  const switchTab = useCallback((next: Tab): boolean => {
    if (next === tabRef.current) return true
    if (next !== 'library' && editorRef.current?.dirty) {
      if (typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改。切换页签后草稿仍保留在编辑区，但不会自动保存。继续吗？')) return false
    }
    if (next === 'library') setMobileDetail(false)
    setTab(next)
    setError(null)
    return true
  }, [])

  /* ------------------------------- intent ---------------------------------- */

  useEffect(() => {
    const onIntent = () => setIntentTick((t) => t + 1)
    intentSubscribers.add(onIntent)
    onIntent()
    return () => { intentSubscribers.delete(onIntent) }
  }, [])

  useEffect(() => {
    if (!meta || !meta.configured || !meta.initialized) return
    const intent = pendingIntent
    if (!intent) return
    pendingIntent = null
    setReconfiguring(false)
    setShowSetup(false)
    setView('secondary')
    setCategoryFilter('all')
    if (intent.projectId) setFocusProjectId(intent.projectId)
    if (intent.tab) {
      setTab(intent.tab)
      setMobileDetail(false)
    }
    if (intent.docRel) {
      void openDoc(intent.docRel)
    } else if (intent.projectId) {
      setTab('projects')
      setMobileDetail(false)
    } else if (!intent.tab) {
      setTab('home')
      setMobileDetail(false)
    }
  }, [intentTick, meta?.configured, meta?.initialized, meta?.root, meta?.libraryId, openDoc])

  useEffect(() => {
    if (tab !== 'projects' || !focusProjectId || typeof document === 'undefined') return
    const target = Array.from(document.querySelectorAll('[data-nkb-project-id]')).find((el) => el.getAttribute('data-nkb-project-id') === focusProjectId) as HTMLElement | undefined
    if (!target) return
    try { target.scrollIntoView({ block: 'center' }) } catch { /* ignore */ }
    try { target.focus({ preventScroll: true }) } catch { /* ignore */ }
  }, [tab, focusProjectId, projects])

  /* -------------------------------- derived -------------------------------- */

  const allFiles = useMemo(() => walkFiles(tree), [tree])
  const allDirs = useMemo(() => walkDirs(tree), [tree])
  const homeDoc = useMemo(() => allFiles.find((f) => f.rel === '00-总控台/README.md') ?? allFiles.find((f) => f.rel.startsWith('00-总控台/') && f.kind === 'document') ?? null, [allFiles])
  const projectOf = editor ? projects.find((p: any) => editor.rel.startsWith(`${p.rel}/`)) ?? null : null
  const offline = Boolean(meta && meta.configured && meta.initialized && meta.missingRoot)
  const readOnly = Boolean(meta?.readOnly || meta?.lockConflict)
  const emptyLibrary = Boolean(
    meta && meta.configured && meta.initialized &&
      (typeof meta.docsCount === 'number' && Number.isFinite(meta.docsCount) ? meta.docsCount === 0 : tree.length === 0),
  )
  const scanError = meta?.lastScanError || null
  const overviewModel = useMemo(
    () => buildKnowledgeOverview({ meta, tree, projects, changeLog, changeLogState }),
    [meta, tree, projects, changeLog, changeLogState],
  )
  const filteredTree = useMemo(() => filterKnowledgeTree(tree, categoryFilter), [tree, categoryFilter])
  const visibleResults = useMemo(() => {
    if (results === null) return null
    if (categoryFilter === 'all' || categoryFilter === 'projects' || categoryFilter === 'recent') return results
    return results.filter((item: any) => knowledgeCategoryOfRel(item?.rel) === categoryFilter)
  }, [results, categoryFilter])

  const panelState: 'loading' | 'error' | 'unconfigured' | 'uninitialized' | 'ready' = loading && !meta ? 'loading'
    : !meta ? 'error'
      : !meta.configured ? 'unconfigured'
        : !meta.initialized ? 'uninitialized'
          : 'ready'

  const tabKeys: Tab[] = ['home', 'library', 'projects', 'skills', 'recent']
  const tabDefs: Array<{ id: Tab; label: string; icon: ReactNode }> = [
    { id: 'home', label: '总控台', icon: <HomeGlyph /> },
    { id: 'library', label: '资料库', icon: <FolderGlyph /> },
    { id: 'projects', label: '项目', icon: <FileGlyph /> },
    { id: 'skills', label: '技能库', icon: <SkillGlyph /> },
    { id: 'recent', label: '最近更新', icon: <RefreshGlyph /> },
  ]

  const onTabKeyDown = (event: any, current: Tab) => {
    const idx = tabKeys.indexOf(current)
    let nextIdx = -1
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabKeys.length
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabKeys.length) % tabKeys.length
    else if (event.key === 'Home') nextIdx = 0
    else if (event.key === 'End') nextIdx = tabKeys.length - 1
    if (nextIdx < 0) return
    event.preventDefault()
    const next = tabKeys[nextIdx]
    if (switchTab(next) && typeof document !== 'undefined') {
      const el = document.getElementById(`nkb-tab-${next}`)
      if (el) { try { el.focus() } catch { /* ignore */ } }
    }
  }

  const reconfigureAllowed = canReconfigureRoot(meta) && !readOnly

  /* --------------------------- overview navigation -------------------------- */

  const backToOverview = useCallback((): boolean => {
    if (editorRef.current?.dirty && typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改，返回概览会保留草稿但不会自动保存。继续吗？')) return false
    setShowSetup(false)
    setReconfiguring(false)
    setMobileDetail(false)
    setView('overview')
    return true
  }, [])

  const clearLibrarySearch = () => {
    searchSeqRef.current += 1
    setQuery('')
    setResults(null)
    setSearching(false)
  }

  const openEntry = (key: KnowledgeCategory) => {
    setError(null)
    setNotice(null)
    clearLibrarySearch()
    returnFocusRef.current = `[data-nkb-entry="${key}"]`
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
    setView('secondary')
  }

  const openAddMaterial = () => {
    if (readOnly || offline) return
    setError(null)
    setNotice(null)
    clearLibrarySearch()
    setCategoryFilter('all')
    setTab('library')
    setView('secondary')
    setMobileDetail(false)
    setShowNewDoc(true)
    pendingFocusRef.current = 'new-doc'
  }

  const openSearchMaterial = () => {
    setError(null)
    setNotice(null)
    clearLibrarySearch()
    setCategoryFilter('all')
    setTab('library')
    setView('secondary')
    setMobileDetail(false)
    pendingFocusRef.current = 'search'
  }

  const openHome = () => {
    setError(null)
    setNotice(null)
    setCategoryFilter('all')
    setTab('home')
    setView('secondary')
    setMobileDetail(false)
    returnFocusRef.current = '[data-nkb-more-home]'
  }

  const openSkills = () => {
    setError(null)
    setNotice(null)
    setCategoryFilter('all')
    setTab('skills')
    setView('secondary')
    setMobileDetail(false)
    returnFocusRef.current = '[data-nkb-more-skills]'
  }

  const closeSetupLanding = () => {
    setShowSetup(false)
    setTimeout(() => {
      const root = rootRef.current
      if (!root) return
      const target = root.querySelector('[data-nkb-action="setup-root"]') as HTMLElement | null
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
    if (showSetup) {
      event.preventDefault()
      closeSetupLanding()
      return
    }
    if (panelState !== 'ready' || view !== 'secondary') return
    if (editorRef.current) {
      if (editorRef.current.dirty) return
      event.preventDefault()
      setEditor(null)
      setSaveError(null)
      setEditorNotice(null)
      return
    }
    event.preventDefault()
    backToOverview()
  }

  useEffect(() => {
    if (panelState !== 'ready' || showSetup) return
    const root = rootRef.current
    if (!root) return
    if (view === 'secondary') {
      const pending = pendingFocusRef.current
      pendingFocusRef.current = null
      const timer = setTimeout(() => {
        const selector = pending === 'search' ? '[data-nkb-search-input]' : pending === 'new-doc' ? '[data-nkb-new-doc-name]' : null
        const target = ((selector ? root.querySelector(selector) : null) ?? root.querySelector('[data-nkb-back-overview]')) as HTMLElement | null
        if (target) {
          try {
            target.focus({ preventScroll: true })
          } catch {
            // Focus restoration is best effort.
          }
        }
      }, 0)
      return () => clearTimeout(timer)
    }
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
  }, [view, panelState, showSetup])

  useEffect(() => {
    if (!showSetup) return
    const timer = setTimeout(() => {
      const root = rootRef.current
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
    'data-nkb-screen': panelState === 'ready' ? (view === 'overview' ? 'overview' : 'workspace') : panelState,
    'data-nkb-category': categoryFilter,
    onKeyDown: handleRootKeyDown,
  }

  if (panelState === 'loading') {
    return (
      <div ref={rootRef} className="nkb-root" {...rootAttrs}>
        <div className="nkb-frame nkb-frame--overview">
          <KnowledgeLoadingView />
        </div>
      </div>
    )
  }

  const hero = (
    <header className="nkb-hero">
      <div className="nkb-hero__title">
        <button
          type="button"
          className="nkb-btn nkb-btn--sm nkb-hero__back"
          onClick={() => backToOverview()}
          data-nkb-back-overview=""
          aria-label="返回知识库概览"
        >
          <BackGlyph /> 返回概览
        </button>
        <span className="nkb-hero__mark" aria-hidden="true"><KnowledgeGlyph size={22} /></span>
        <div>
          <h1>知识库</h1>
          <p>本地 Markdown 知识资产 · 11 大目录 · 自动更新目录、索引与总控台</p>
        </div>
      </div>
      <div className="nkb-hero__actions">
        {panelState === 'ready' ? (
          <>
            <span
              className={`nkb-status ${meta.missingRoot ? 'nkb-status--warn' : meta.watcher && meta.watcher !== 'off' ? 'nkb-status--ok' : 'nkb-status--warn'}`}
              data-nkb-watcher={meta.watcher || 'off'}
            >
              {meta.missingRoot ? '根目录离线' : meta.watcher === 'fs.watch' ? '自动同步 · 文件监听' : meta.watcher === 'poll' ? '自动同步 · 轮询' : '自动同步已停止'}
            </span>
            {readOnly ? <span className="nkb-status nkb-status--warn" data-nkb-readonly-badge>只读模式</span> : null}
            <button type="button" className="nkb-btn" onClick={() => void syncNow()} disabled={busy} aria-label="立即同步知识库" data-nkb-sync>
              <RefreshGlyph /> {busy ? '同步中…' : '立即同步'}
            </button>
            {reconfigureAllowed ? (
              <button
                type="button"
                className="nkb-btn"
                onClick={() => {
                  if (editorRef.current?.dirty && typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改，重新配置知识库位置将离开当前文档。继续吗？')) return
                  setReconfiguring(true); setNotice(null); setError(null)
                }}
                data-nkb-reconfigure
              >重新配置位置</button>
            ) : (
              <button type="button" className="nkb-btn" disabled title="当前库根由工作台启动参数或环境变量锁定，不能在面板内修改" data-nkb-reconfigure-locked>位置已锁定</button>
            )}
          </>
        ) : null}
      </div>
    </header>
  )

  const banners = (
    <>
      {loadError ? (
        <div className="nkb-msg nkb-msg--error" role="alert" data-nkb-banner="load-error">
          {loadError}
          <button type="button" className="nkb-btn nkb-btn--sm" style={{ marginLeft: 8 }} onClick={() => void reloadAll('retry')} data-nkb-retry>重试</button>
        </div>
      ) : null}
      {offline ? (
        <div className="nkb-msg nkb-msg--warn" role="status" data-nkb-banner="offline">
          知识库根目录暂时离线（{meta.root}）。本地视图保留、不会删除任何资料；恢复后会自动补齐索引。
        </div>
      ) : null}
      {readOnly ? (
        <div className="nkb-msg nkb-msg--warn" role="status" data-nkb-banner="readonly">
          只读模式：另一个知识库实例正在写入此目录{meta?.lockConflict?.pid ? `（PID ${meta.lockConflict.pid}）` : ''}，保存 / 新建 / 移动 / 删除 / 项目创建 / 交付设置 / 会话绑定修改已停用。
        </div>
      ) : null}
      {scanError ? (
        <div className="nkb-msg nkb-msg--warn" role="status" data-nkb-banner="scan-error">自动扫描失败：{scanError}。可到「最近更新」查看并重试。</div>
      ) : null}
      {error ? (
        <div className="nkb-msg nkb-msg--error" role="alert" data-nkb-banner="error">
          {error}
          <button type="button" className="nkb-btn nkb-btn--sm" style={{ marginLeft: 8 }} onClick={() => setError(null)} aria-label="关闭错误提示" data-nkb-dismiss-error>关闭</button>
        </div>
      ) : null}
      {notice ? <div className="nkb-msg nkb-msg--ok" role="status" aria-live="polite" data-nkb-banner="notice">{notice}</div> : null}
    </>
  )

  if (panelState === 'error') {
    return (
      <div ref={rootRef} className="nkb-root" {...rootAttrs}>
        <div className="nkb-frame nkb-frame--overview">
          <KnowledgeErrorView
            message={loadError || '知识库服务暂时不可用。'}
            onRetry={() => void reloadAll('retry')}
          />
        </div>
      </div>
    )
  }

  if (panelState === 'unconfigured' || panelState === 'uninitialized') {
    return (
      <div ref={rootRef} className="nkb-root" {...rootAttrs}>
        <div className="nkb-frame nkb-frame--overview">
          {showSetup ? (
            <>
              <KnowledgeSubHeader
                title={panelState === 'uninitialized' ? '初始化知识库' : '选择知识库位置'}
                subtitle="先只读检查目录并展示影响，确认后才会创建缺失目录。"
                onBack={closeSetupLanding}
                backLabel="返回概览"
              />
              {banners}
              <SetupView meta={meta} mode="setup" onDone={handleSetupDone} onCancel={closeSetupLanding} />
            </>
          ) : (
            <>
              {banners}
              <KnowledgeUnconfiguredView mode={panelState} onSetup={() => setShowSetup(true)} />
            </>
          )}
        </div>
      </div>
    )
  }

  /* ------------------------------- ready state ----------------------------- */

  const renderHome = () => (
    <>
      <div className="nkb-grid nkb-grid--stats">
        <div className="nkb-stat"><div className="nkb-stat__label">资料文件</div><div className="nkb-stat__value" data-nkb-stat="docs">{overviewModel.docsCount ?? '—'}</div></div>
        <div className="nkb-stat"><div className="nkb-stat__label">业务项目</div><div className="nkb-stat__value" data-nkb-stat="projects">{overviewModel.projectsCount ?? '—'}</div></div>
        <div className="nkb-stat"><div className="nkb-stat__label">本地 Skill</div><div className="nkb-stat__value" data-nkb-stat="skills">{overviewModel.skillsCount ?? '—'}</div></div>
        <div className="nkb-stat"><div className="nkb-stat__label">自动更新</div><div className="nkb-stat__value nkb-stat__value--text" data-nkb-stat="watcher">{meta.missingRoot ? '离线' : meta.watcher === 'fs.watch' ? '监听中' : meta.watcher === 'poll' ? '轮询中' : '已停止'}</div></div>
      </div>

      {emptyLibrary ? (
        <div className="nkb-empty" data-nkb-home-empty>
          <p className="nkb-empty__title">知识库为空</p>
          <span>目录已就绪，但还没有任何资料。可以新建第一份文档，或到本地把 Markdown 放进对应板块。</span>
          <div className="nkb-row" style={{ justifyContent: 'center', marginTop: 10 }}>
            <button type="button" className="nkb-btn nkb-btn--sm nkb-btn--primary" onClick={() => { setTab('library'); setMobileDetail(false); setShowNewDoc(true) }} disabled={readOnly} data-nkb-empty-new-doc><PlusGlyph /> 新建第一份文档</button>
            <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => { setTab('projects'); setMobileDetail(false) }} data-nkb-empty-new-project>创建第一个项目</button>
          </div>
        </div>
      ) : null}

      <section className="nkb-panel">
        <div className="nkb-panel__head">
          <h2>总控台</h2>
          <span className="nkb-status nkb-status--ok"><CheckGlyph size={12} /> 数据来自本地索引</span>
        </div>
        {homeDoc ? (
          <div className="nkb-card">
            <div className="nkb-card__title">{homeDoc.rel}</div>
            <div className="nkb-row">
              <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => void openDoc(homeDoc.rel)} data-nkb-open-home-doc>打开总控台说明</button>
            </div>
          </div>
        ) : (
          <div className="nkb-card">
            <div className="nkb-card__title">还没有总控台说明</div>
            <div className="nkb-row">
              <button
                type="button"
                className="nkb-btn nkb-btn--sm nkb-btn--primary"
                disabled={readOnly || busy}
                data-nkb-create-home
                onClick={async () => {
                  if (readOnly) return
                  setError(null)
                  try {
                    const content = ['---', 'title: 总控台', '---', '', '# 总控台', '', '## 目标', '', '待补充', '', '## 负责人', '', '待补充', '', '## 下一步', '', '待补充', ''].join('\n')
                    const res = await api('/document/create', { method: 'POST', body: { dir: '00-总控台', name: 'README.md', content } })
                    await reloadAll('create-home')
                    if (res?.rel) await openDoc(res.rel)
                  } catch (e) { handleOpFailure(e) }
                }}
              ><PlusGlyph /> 创建总控台说明</button>
            </div>
          </div>
        )}
        <p className="nkb-muted nkb-small" style={{ marginTop: 10 }}>
          最近同步：{formatTime(meta.lastScanAt)} · {meta.lastChangeAt ? `最近变更 ${formatTime(meta.lastChangeAt)}` : '暂无外部变更'} · 本地自动刷新（长轮询 + 2.5 秒兜底）
        </p>
      </section>

      <section className="nkb-panel" data-nkb-home-projects>
        <div className="nkb-panel__head">
          <h2>项目目标与最新交付</h2>
          <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => switchTab('projects')} data-nkb-go-projects>管理项目</button>
        </div>
        {projects.length === 0 ? (
          <div className="nkb-empty">还没有项目。到「项目」里用模板创建第一个项目，会自动生成 8 个标准子目录。</div>
        ) : (
          <div className="nkb-grid nkb-grid--two">
            {projects.map((p: any) => {
              const drafts: any[] = Array.isArray(p.drafts) ? p.drafts : []
              return (
                <article key={p.id} className="nkb-card nkb-project-card" data-nkb-project-card={p.id}>
                  <div className="nkb-row nkb-row--between">
                    <span className="nkb-card__title">{p.name}</span>
                    {p.category ? <span className="nkb-status">{p.category}</span> : null}
                  </div>
                  <dl className="nkb-fields">
                    <div className="nkb-field" data-nkb-field="goal"><dt>目标</dt><dd>{p.goal || '待补充'}</dd></div>
                    <div className="nkb-field" data-nkb-field="owner"><dt>负责人</dt><dd>{p.owner || '待补充'}</dd></div>
                    <div className="nkb-field" data-nkb-field="next"><dt>下一步</dt><dd>{p.next || '待补充'}</dd></div>
                    <div className="nkb-field" data-nkb-field="delivery"><dt>最新交付</dt><dd>
                      {p.delivery && p.delivery.exists ? (
                        <button
                          type="button"
                          className="nkb-btn nkb-btn--sm nkb-btn--primary"
                          onClick={() => void openDoc(p.delivery.rel)}
                          data-nkb-open-delivery={p.delivery.rel}
                          aria-label={`打开 ${p.name} 的最新交付 ${p.delivery.name || p.delivery.rel}`}
                        ><FileGlyph /> {p.delivery.name || p.delivery.rel.split('/').pop()}</button>
                      ) : p.delivery ? (
                        <span className="nkb-status nkb-status--warn" data-nkb-delivery-missing>原交付文件已不存在</span>
                      ) : (
                        <span className="nkb-muted" data-nkb-delivery-none>尚未指定</span>
                      )}
                    </dd></div>
                  </dl>
                  {drafts.length > 0 ? (
                    <div className="nkb-drafts" data-nkb-drafts={p.id} role="note">
                      <div className="nkb-drafts__title">有新文件 {drafts.length} 个（仅提示，不替换正式交付）</div>
                      <div className="nkb-row">
                        {drafts.slice(0, 10).map((d: any) => (
                          <button key={d.rel} type="button" className="nkb-btn nkb-btn--sm nkb-btn--ghost" onClick={() => void openDoc(d.rel)} data-nkb-draft={d.rel} title={d.rel}>
                            {d.name || String(d.rel).split('/').pop()}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div className="nkb-row">
                    <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => void openDoc(`${p.rel}/00-项目说明/README.md`)} data-nkb-open-project-doc={p.id}>打开项目说明</button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section className="nkb-panel">
        <div className="nkb-panel__head">
          <h2>11 大知识板块</h2>
          {!readOnly ? (
            <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => void expandSubdirs()} disabled={expanding || busy} data-nkb-expand-templates>{expanding ? '补充中…' : '补充二级目录模板'}</button>
          ) : null}
        </div>
        <div className="nkb-grid nkb-grid--two">
          {(meta.template ?? []).map((d: any) => (
            <button key={d.name} type="button" className="nkb-card nkb-card--action" onClick={() => { setNewDocDir(d.name); setTab('library'); setMobileDetail(false); setShowNewDoc(true) }} data-nkb-board={d.name}>
              <span className="nkb-card__title">{d.name}</span>
              <span className="nkb-muted nkb-small">{d.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </>
  )

  const renderLibrary = () => (
    <>
      <div className="nkb-panel nkb-search-panel">
        <div className="nkb-search">
          <SearchGlyph />
          <input
            className="nkb-input"
            value={query}
            placeholder="搜索文档标题或正文（默认排除 10-历史归档）…"
            aria-label="搜索知识库"
            data-nkb-search-input
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void runSearch() } }}
          />
          <button type="button" className="nkb-btn nkb-btn--primary" onClick={() => void runSearch()} disabled={searching || !query.trim()} data-nkb-search-btn>{searching ? '搜索中…' : '搜索'}</button>
          <label className="nkb-check nkb-small">
            <input
              type="checkbox"
              checked={includeArchive}
              data-nkb-search-include-archive
              onChange={(e) => {
                const next = e.target.checked
                setIncludeArchive(next)
                if (queryRef.current.trim() && results !== null) void runSearch(next)
              }}
            /> 包含历史归档
          </label>
          {results !== null ? <button type="button" className="nkb-btn" onClick={() => clearLibrarySearch()} data-nkb-search-clear>清除</button> : null}
          <button type="button" className="nkb-btn" onClick={() => setShowNewDoc((v) => !v)} disabled={readOnly} data-nkb-toggle-new-doc aria-expanded={showNewDoc}><PlusGlyph /> 新建文档</button>
        </div>
        {includeArchive ? <p className="nkb-muted nkb-small nkb-search__hint" data-nkb-archive-hint>已显式包含「10-历史归档」；日常检索默认不命中归档资料。</p> : null}
      </div>
      {categoryFilter !== 'all' ? (
        <div className="nkb-category-bar" data-nkb-category-bar={categoryFilter} role="status">
          <span>
            正在查看「{knowledgeCategoryLabel(categoryFilter)}」：按知识库一级目录归类
            <span className="nkb-category-bar__hint">，未匹配此分类的资料保留在全部资料</span>
          </span>
          <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => setCategoryFilter('all')} data-nkb-clear-category>
            查看全部资料
          </button>
        </div>
      ) : null}
      {showNewDoc && !readOnly ? (
        <div className="nkb-panel" data-nkb-new-doc>
          <div className="nkb-row">
            <label className="nkb-small nkb-row">位置
              <select className="nkb-input" value={newDocDir} onChange={(e) => setNewDocDir(e.target.value)} aria-label="新文档位置" data-nkb-new-doc-dir>
                <option value="">知识库根目录</option>
                {allDirs.map((d: any) => <option key={d.rel} value={d.rel}>{d.rel}</option>)}
                {newDocDir && !allDirs.some((d: any) => d.rel === newDocDir) ? <option value={newDocDir}>{newDocDir}</option> : null}
              </select>
            </label>
            <input
              className="nkb-input"
              value={newDocName}
              placeholder="文件名，例如 部署决策.md"
              aria-label="新文档文件名"
              data-nkb-new-doc-name
              onChange={(e) => setNewDocName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void createDoc() } }}
              style={{ flex: 1, minWidth: 180 }}
            />
            <button type="button" className="nkb-btn nkb-btn--primary" onClick={() => void createDoc()} disabled={busy || !newDocName.trim()} data-nkb-new-doc-create><PlusGlyph /> 创建并打开</button>
            <button type="button" className="nkb-btn" onClick={() => setShowNewDoc(false)}>取消</button>
          </div>
        </div>
      ) : null}
      {results !== null ? (
        <div className="nkb-panel" data-nkb-search-results>
          <div className="nkb-panel__head">
            <h2>
              搜索结果 · {(visibleResults ?? results).length}
              {categoryFilter !== 'all' ? `（当前分类：${knowledgeCategoryLabel(categoryFilter)}）` : ''}
              {includeArchive ? '（含历史归档）' : ''}
            </h2>
          </div>
          {(visibleResults ?? results).length === 0 ? (
            categoryFilter !== 'all' && results.length > 0 ? (
              <div className="nkb-empty" data-nkb-category-search-empty="">
                「{knowledgeCategoryLabel(categoryFilter)}」分类内没有匹配的文档，其他分类有 {results.length} 条结果。
                <div className="nkb-row" style={{ justifyContent: 'center', marginTop: 8 }}>
                  <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => setCategoryFilter('all')} data-nkb-search-all-categories>
                    在全部资料中查看
                  </button>
                </div>
              </div>
            ) : (
              <div className="nkb-empty">没有匹配的文档。</div>
            )
          ) : (
            <div className="nkb-dir-list">
              {(visibleResults ?? results).map((r: any) => (
                <button key={r.rel} type="button" className="nkb-result" onClick={() => void openDoc(r.rel)} data-nkb-search-result={r.rel}>
                  <span className="nkb-card__title">{r.title} <span className="nkb-muted nkb-small">· {r.rel}</span></span>
                  <span className="nkb-result__excerpt">{r.excerpt}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
      <div className={`nkb-layout ${mobileDetail ? 'nkb-layout--detail' : ''}`} data-nkb-view={mobileDetail ? 'detail' : 'list'}>
        <aside className="nkb-tree" aria-label="知识库目录" data-nkb-tree>
          {filteredTree.length === 0 ? (
            tree.length === 0 ? (
              <div className="nkb-empty">知识库为空，可新建文档或到本地放入文件。</div>
            ) : (
              <div className="nkb-empty" data-nkb-category-empty="">
                「{knowledgeCategoryLabel(categoryFilter)}」分类下暂无资料。
                <div className="nkb-row" style={{ justifyContent: 'center', marginTop: 8 }}>
                  <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => setCategoryFilter('all')} data-nkb-clear-category-empty>
                    查看全部资料
                  </button>
                </div>
              </div>
            )
          ) : (
            filteredTree.map((node) => <TreeBranch key={node.rel || node.name} node={node} depth={0} currentRel={editor?.rel ?? null} onOpenFile={(rel) => void openDoc(rel)} />)
          )}
        </aside>
        <div className="nkb-layout__detail" data-nkb-detail>
          <EditorPane
            editor={editor}
            saving={saving}
            busy={busy}
            readOnly={readOnly}
            saveError={saveError}
            notice={editorNotice}
            projectOf={projectOf}
            allDirs={allDirs}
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
        </div>
      </div>
    </>
  )

  const renderProjects = () => (
    <>
      <div className="nkb-layout nkb-layout--projects">
        <section className="nkb-panel">
          <div className="nkb-panel__head"><h2>新建项目</h2></div>
          <div className="nkb-grid" style={{ gap: 8 }}>
            <input className="nkb-input" placeholder="项目名称（必填）" aria-label="项目名称" data-nkb-project-name value={newProject.name} onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} disabled={readOnly} />
            <input className="nkb-input" placeholder="业务分类，例如 06-技术与研发（可空）" aria-label="业务分类" data-nkb-project-category value={newProject.category} onChange={(e) => setNewProject({ ...newProject, category: e.target.value })} disabled={readOnly} />
            <input className="nkb-input" placeholder="负责人（可空）" aria-label="负责人" data-nkb-project-owner value={newProject.owner} onChange={(e) => setNewProject({ ...newProject, owner: e.target.value })} disabled={readOnly} />
            <input className="nkb-input" placeholder="目标（可空）" aria-label="项目目标" data-nkb-project-goal value={newProject.goal} onChange={(e) => setNewProject({ ...newProject, goal: e.target.value })} disabled={readOnly} />
            <input className="nkb-input" placeholder="下一步（可空）" aria-label="下一步" data-nkb-project-next value={newProject.next} onChange={(e) => setNewProject({ ...newProject, next: e.target.value })} disabled={readOnly} />
            <button type="button" className="nkb-btn nkb-btn--primary" disabled={busy || readOnly || !newProject.name.trim()} onClick={() => void createProject()} data-nkb-project-create><PlusGlyph /> 创建项目（8 个子目录）</button>
            <p className="nkb-muted nkb-small" style={{ margin: 0 }}>
              项目会创建在 04-业务项目 下，同步生成 8 个标准子目录，并在 00-总控台/05-项目管理/项目索引.md 登记。
            </p>
            <details className="nkb-details">
              <summary className="nkb-small nkb-muted">查看 8 个项目子目录</summary>
              <ul className="nkb-plain-list nkb-small">
                {(meta.projectSubdirs ?? []).map((name: string) => <li key={name}>{name}</li>)}
              </ul>
            </details>
          </div>
        </section>
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }} data-nkb-projects>
          {projects.length === 0 ? <div className="nkb-empty" data-nkb-projects-empty><p className="nkb-empty__title">还没有业务项目</p><span>从左侧用模板创建第一个项目。</span></div> : projects.map((p: any) => {
            const projectDocs = allFiles.filter((f) => f.rel.startsWith(`${p.rel}/`) && f.kind === 'document')
            const picked = deliveryPick[p.id] ?? ''
            const drafts: any[] = Array.isArray(p.drafts) ? p.drafts : []
            const isTarget = focusProjectId === p.id
            return (
              <section
                key={p.id}
                className={`nkb-panel ${isTarget ? 'nkb-panel--target' : ''}`}
                data-nkb-project-id={p.id}
                data-nkb-target={isTarget ? 'true' : undefined}
                tabIndex={-1}
              >
                <div className="nkb-panel__head">
                  <div><h2>{p.name}</h2><div className="nkb-row nkb-small nkb-muted">{p.category ? `${p.category} · ` : ''}{p.rel}</div></div>
                  <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => void openDoc(`${p.rel}/00-项目说明/README.md`)} data-nkb-edit-project-doc={p.id}>编辑项目说明</button>
                </div>
                <dl className="nkb-fields">
                  <div className="nkb-field" data-nkb-field="goal"><dt>目标</dt><dd>{p.goal || '待补充'}</dd></div>
                  <div className="nkb-field" data-nkb-field="owner"><dt>负责人</dt><dd>{p.owner || '待补充'}</dd></div>
                  <div className="nkb-field" data-nkb-field="next"><dt>下一步</dt><dd>{p.next || '待补充'}</dd></div>
                </dl>
                <div className="nkb-card" style={{ marginTop: 8 }}>
                  <div className="nkb-row">
                    <span className="nkb-small nkb-muted">最新交付</span>
                    {p.delivery && p.delivery.exists ? (
                      <button type="button" className="nkb-btn nkb-btn--sm nkb-btn--primary" onClick={() => void openDoc(p.delivery.rel)} data-nkb-project-delivery={p.id} data-nkb-open-delivery={p.delivery.rel}>
                        <FileGlyph /> {p.delivery.name || p.delivery.rel.split('/').pop()}
                      </button>
                    ) : p.delivery ? <span className="nkb-status nkb-status--warn" data-nkb-delivery-missing>原交付文件已不存在</span> : <span className="nkb-status nkb-status--warn" data-nkb-delivery-none>未指定</span>}
                  </div>
                  <div className="nkb-row">
                    <select
                      className="nkb-input"
                      value={picked}
                      onChange={(e) => setDeliveryPick({ ...deliveryPick, [p.id]: e.target.value })}
                      aria-label={`为 ${p.name} 选择交付文件`}
                      data-nkb-delivery-select={p.id}
                      disabled={readOnly || projectDocs.length === 0}
                      style={{ flex: 1, minWidth: 180 }}
                    >
                      <option value="">{projectDocs.length === 0 ? '项目内暂无可选文档' : '选择项目内文件…'}</option>
                      {projectDocs.map((d: any) => <option key={d.rel} value={d.rel}>{d.rel.slice(p.rel.length + 1)}</option>)}
                    </select>
                    <button type="button" className="nkb-btn nkb-btn--sm" disabled={busy || readOnly || !picked} onClick={() => void setDelivery(p.id, picked)} data-nkb-set-delivery={p.id}>设为最新交付</button>
                  </div>
                  {drafts.length > 0 ? (
                    <div className="nkb-drafts" data-nkb-drafts={p.id} role="note">
                      <div className="nkb-drafts__title">新文件 {drafts.length} 个（仅提示，不自动替换最新交付）</div>
                      <div className="nkb-row">
                        {drafts.slice(0, 10).map((d: any) => (
                          <button key={d.rel} type="button" className="nkb-btn nkb-btn--sm nkb-btn--ghost" onClick={() => void openDoc(d.rel)} data-nkb-draft={d.rel} title={d.rel}>
                            {d.name || String(d.rel).split('/').pop()} · {formatTime(d.updatedAt)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </>
  )

  const renderSkills = () => (
    <>
      <div className="nkb-msg nkb-info" data-nkb-skills-notice>
        <strong>本地 Skill 资产库</strong> · 放在 <span className="nkb-mono">{'08-AI工具与工作流/01-Skills技能库/<技能名>/SKILL.md'}</span> 的技能目录会被自动识别与版本追踪。
        这里只做收录、版本识别与变更记录，<strong>绝不执行脚本、不联网、不安装、不启用、不注入指令</strong>；宿主生效版本未知。
      </div>
      {skills.length === 0 ? (
        <div className="nkb-empty" data-nkb-skills-empty>
          <p className="nkb-empty__title">还没有收录 Skill</p>
          <span>在本地进入 08-AI工具与工作流/01-Skills技能库/，新建一个技能目录并放入带 name、description 的 SKILL.md，或直接复制技能文件夹到这里；插件会自动识别整包内容与修订。</span>
        </div>
      ) : (
        <div className="nkb-grid nkb-grid--two" data-nkb-skills>
          {skills.map((s: any, index: number) => {
            const valid = s.valid !== false && s.status !== 'invalid'
            const hash = s.hash || s.packageHash || ''
            const sourceText = typeof s.source === 'string'
              ? s.source
              : s.source?.kind === 'local'
                ? `本地 · ${s.source.rel || s.rel}`
                : (s.source?.kind || '本地')
            const files: string[] = Array.isArray(s.files) ? s.files : []
            return (
              <section key={s.rel || s.name || index} className="nkb-panel nkb-skill" data-nkb-skill={s.rel || s.name} data-skill-status={valid ? 'valid' : 'invalid'} data-skill-valid={valid ? 'true' : 'false'}>
                <div className="nkb-panel__head">
                  <div className="nkb-row"><SkillGlyph /><h2>{s.name || s.rel}</h2></div>
                  <span className={`nkb-status ${valid ? 'nkb-status--ok' : 'nkb-status--danger'}`}>{valid ? '有效' : '错误'}</span>
                </div>
                <p className="nkb-small nkb-skill__desc">{s.description || '（缺少 description）'}</p>
                {!valid || s.error ? (
                  <div className="nkb-msg nkb-msg--error" role="alert" data-skill-error>
                    {s.error || 'SKILL.md 格式无效'}
                    {s.updatedAt ? <span className="nkb-muted"> · 保留上次有效记录（{formatTime(s.updatedAt)}）</span> : null}
                  </div>
                ) : null}
                <dl className="nkb-fields">
                  <div className="nkb-field"><dt>来源</dt><dd data-skill-source>{sourceText}</dd></div>
                  <div className="nkb-field"><dt>声明版本</dt><dd data-skill-version>{s.version || `本地修订 r${s.revision ?? 0}`}</dd></div>
                  <div className="nkb-field"><dt>本地修订</dt><dd data-skill-revision>r{s.revision ?? 0}</dd></div>
                  <div className="nkb-field"><dt>整包 Hash</dt><dd className="nkb-mono" title={hash} data-skill-hash={hash}>{hash ? shortHash(hash) : '—'}</dd></div>
                  <div className="nkb-field"><dt>最近变更</dt><dd>{formatTime(s.updatedAt || s.detectedAt)}</dd></div>
                  <div className="nkb-field"><dt>包内文件</dt><dd>{files.length > 0 ? `${files.length} 个：${files.join('、')}` : '—'}</dd></div>
                  <div className="nkb-field"><dt>DSH 生效版本</dt><dd data-skill-host-effective>{!s.hostEffective || s.hostEffective.status === 'unknown' ? '未知（插件不安装、不启用）' : `${s.hostEffective.status}${s.hostEffective.version ? ` · ${s.hostEffective.version}` : ''}`}</dd></div>
                </dl>
                <div className="nkb-row" style={{ marginTop: 8 }}>
                  <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => void openDoc(`${s.rel}/SKILL.md`)} data-nkb-open-skill={s.rel}>查看 SKILL.md</button>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </>
  )

  const renderRecent = () => {
    const pendingDrafts: any[] = []
    for (const p of projects) {
      const drafts: any[] = Array.isArray(p.drafts) ? p.drafts : []
      for (const d of drafts) pendingDrafts.push({ ...d, projectId: p.id, projectName: p.name })
    }
    const invalidSkills = skills.filter((s: any) => s.valid === false || s.status === 'invalid')
    const failedReason = error || syncError || meta.lastScanError || null
    const lastSuccess = meta.lastScanAt || lastRefreshOkAt
    return (
      <>
        <div className="nkb-panel" data-nkb-recent>
          <div className="nkb-panel__head">
            <div>
              <h2>最近更新 · 来自本地自动索引</h2>
              <p className="nkb-muted nkb-small" style={{ margin: '3px 0 0' }}>
                概览中的「近 {overviewModel.recent.windowDays} 天更新」按当前保留的变更记录时间范围统计；下方列出当前保留的变更记录。
              </p>
            </div>
            <div className="nkb-row">
              <button type="button" className="nkb-btn nkb-btn--sm" onClick={() => void syncNow()} disabled={busy} data-nkb-check-now aria-label="立即检查知识库更新">
                <RefreshGlyph /> {busy ? '检查中…' : failedReason ? '重试检查' : '立即检查更新'}
              </button>
            </div>
          </div>
          <div className="nkb-sync-grid" data-nkb-sync-status>
            <div className="nkb-sync-item"><span className="nkb-muted">上次成功时间</span><div data-nkb-last-scan>{lastSuccess ? formatFullTime(lastSuccess) : '尚无成功记录'}</div></div>
            <div className="nkb-sync-item"><span className="nkb-muted">最近变更</span><div>{meta.lastChangeAt ? formatFullTime(meta.lastChangeAt) : '暂无'}</div></div>
            <div className="nkb-sync-item"><span className="nkb-muted">自动更新</span><div>{meta.missingRoot ? '根目录离线（保留本地视图）' : meta.watcher === 'fs.watch' ? '文件监听中' : meta.watcher === 'poll' ? '低频轮询中' : '已停止'}</div></div>
            <div className="nkb-sync-item"><span className="nkb-muted">待确认</span><div data-nkb-pending>{pendingDrafts.length + invalidSkills.length > 0 ? `新文件候选 ${pendingDrafts.length} 项 · 无效技能 ${invalidSkills.length} 项` : '无'}</div></div>
          </div>
          {failedReason ? <div className="nkb-msg nkb-msg--error" role="alert" data-nkb-sync-error style={{ marginTop: 10 }}><strong>失败原因：</strong>{failedReason}</div> : null}
          {pendingDrafts.length > 0 ? (
            <div className="nkb-drafts" data-nkb-pending-drafts style={{ marginTop: 10 }}>
              <div className="nkb-drafts__title">待确认的新文件（仅提示，不顶替正式交付）</div>
              <div className="nkb-row">
                {pendingDrafts.map((d: any) => (
                  <button key={`${d.projectId}:${d.rel}`} type="button" className="nkb-btn nkb-btn--sm nkb-btn--ghost" onClick={() => void openDoc(d.rel)} data-nkb-draft={d.rel} title={d.rel}>
                    {d.projectName} · {d.name || String(d.rel).split('/').pop()} · {formatTime(d.updatedAt)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {invalidSkills.length > 0 ? (
            <div className="nkb-msg nkb-msg--warn" style={{ marginTop: 10 }} data-nkb-invalid-skills>
              待修复的技能说明：{invalidSkills.map((s: any) => s.name).join('、')}
              <button type="button" className="nkb-btn nkb-btn--sm nkb-btn--ghost" style={{ marginLeft: 8 }} onClick={() => switchTab('skills')}>查看技能库</button>
            </div>
          ) : null}
        </div>
        <div className="nkb-panel">
          <div className="nkb-panel__head"><h2>变更记录（{changeLog.length}）</h2></div>
          {changeLog.length === 0 ? (
            <div className="nkb-empty" data-nkb-changes-empty>{changeLogReset ? '更早的变更记录已超出保留范围，当前没有可读取的记录。' : '暂无变更记录。在本地修改文件后会自动出现在这里。'}</div>
          ) : (
            <div className="nkb-changes" data-nkb-changes role="list">
              {changeLog.map((c: any) => {
                let clickable: string | null = null
                if (c.type === 'added' || c.type === 'updated') {
                  if (allFiles.some((f) => f.rel === c.rel)) clickable = c.rel
                } else if (c.type === 'skill-updated') {
                  const skillMain = `${c.rel}/SKILL.md`
                  if (allFiles.some((f) => f.rel === skillMain)) clickable = skillMain
                }
                return (
                  <div key={`${c.revision ?? ''}|${c.type}|${c.rel}|${c.at ?? ''}`} className="nkb-change" role="listitem" data-nkb-change={c.rel} data-change-type={c.type}>
                    <span className={`nkb-change__type nkb-change__type--${changeTypeTone(c.type)}`}>{changeTypeLabel(c.type)}</span>
                    {clickable
                      ? <button type="button" className="nkb-btn nkb-btn--sm nkb-btn--ghost nkb-change__rel" onClick={() => void openDoc(clickable!)}>{c.rel}</button>
                      : <span className="nkb-change__rel">{c.rel}</span>}
                    <span className="nkb-change__rev">{typeof c.revision === 'number' ? `r${c.revision}` : ''}</span>
                    <span className="nkb-change__time">{formatTime(c.at)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
        <p className="nkb-muted nkb-small">知识库根目录：<span className="nkb-mono">{meta.root}</span> · 索引是派生的，Markdown 原件仍是唯一真源。</p>
      </>
    )
  }

  const body = reconfiguring && reconfigureAllowed ? (
    <SetupView meta={meta} mode="reconfigure" onCancel={() => setReconfiguring(false)} onDone={handleSetupDone} />
  ) : (
    <>
      <div className="nkb-tabs" role="tablist" aria-label="知识库导航">
        {tabDefs.map((t) => (
          <button
            key={t.id}
            id={`nkb-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`nkb-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className="nkb-tab"
            data-nkb-tab={t.id}
            onClick={() => { switchTab(t.id) }}
            onKeyDown={(e) => onTabKeyDown(e, t.id)}
          >{t.icon}{t.label}</button>
        ))}
      </div>
      {tab === 'home' ? <div role="tabpanel" id="nkb-panel-home" aria-labelledby="nkb-tab-home" className="nkb-tabpanel" data-nkb-panel="home">{renderHome()}</div> : null}
      {tab === 'library' ? <div role="tabpanel" id="nkb-panel-library" aria-labelledby="nkb-tab-library" className="nkb-tabpanel" data-nkb-panel="library">{renderLibrary()}</div> : null}
      {tab === 'projects' ? <div role="tabpanel" id="nkb-panel-projects" aria-labelledby="nkb-tab-projects" className="nkb-tabpanel" data-nkb-panel="projects">{renderProjects()}</div> : null}
      {tab === 'skills' ? <div role="tabpanel" id="nkb-panel-skills" aria-labelledby="nkb-tab-skills" className="nkb-tabpanel" data-nkb-panel="skills">{renderSkills()}</div> : null}
      {tab === 'recent' ? <div role="tabpanel" id="nkb-panel-recent" aria-labelledby="nkb-tab-recent" className="nkb-tabpanel" data-nkb-panel="recent">{renderRecent()}</div> : null}
    </>
  )

  if (view === 'overview') {
    return (
      <div ref={rootRef} className="nkb-root" {...rootAttrs}>
        <div className="nkb-frame nkb-frame--overview">
          <KnowledgeOverview
            model={overviewModel}
            banner={banners}
            empty={emptyLibrary}
            readOnly={readOnly}
            offline={offline}
            onAddMaterial={openAddMaterial}
            onSearch={openSearchMaterial}
            onOpenEntry={openEntry}
            onOpenHome={openHome}
            onOpenSkills={openSkills}
          />
        </div>
      </div>
    )
  }

  return (
    <div ref={rootRef} className="nkb-root" {...rootAttrs}>
      <div className="nkb-frame">
        {hero}
        {banners}
        {body}
        <footer className="nkb-footer">
          <span>插件 no996-workbench-knowledge v{meta.plugin?.version ?? '0.1.0'} · 官方 DSH Web Host / Client · 数据根 <span className="nkb-mono">{meta.root}</span></span>
          <span>停用或卸载插件不会删除知识库文件；索引仅存于库内 .no996/，可重建。</span>
        </footer>
      </div>
    </div>
  )
}

/* ---------------------------- conversation panel ------------------------- */

type SideProps = {
  sessionId?: string
  presentation?: string
  dismissOverlay?: () => void
  layout?: any
}

function KnowledgeSidebar({ sessionId, presentation, dismissOverlay, layout }: SideProps) {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const [meta, setMeta] = useState<any | null>(null)
  const [bindingRes, setBindingRes] = useState<any | null>(null)
  const [projects, setProjects] = useState<any[]>([])
  const [files, setFiles] = useState<any[]>([])
  const [filesLoading, setFilesLoading] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [bindingError, setBindingError] = useState<string | null>(null)
  const [opError, setOpError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const [seenRevision, setSeenRevision] = useState<number | null>(null)

  const aliveRef = useRef(true)
  const metaRef = useRef<any | null>(null)
  const bindingRef = useRef<any | null>(null)
  const revRef = useRef<number>(-1)
  const libKeyRef = useRef<string | null>(null)
  const seenKeyRef = useRef<string>('')
  const triggerRef = useRef<() => void>(() => {})
  const busyRef = useRef(false)
  const pickerOpenRef = useRef(false)
  const filesLoadedForRef = useRef<string | null>(null)
  const sessionRef = useRef(sid)
  const filesCtrlRef = useRef<AbortController | null>(null)
  const tickCtrlRef = useRef<AbortController | null>(null)
  busyRef.current = busy
  pickerOpenRef.current = pickerOpen
  sessionRef.current = sid

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      triggerRef.current = () => {}
      try { filesCtrlRef.current?.abort() } catch { /* ignore */ }
      try { tickCtrlRef.current?.abort() } catch { /* ignore */ }
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => { if (aliveRef.current) setNotice(null) }, 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const loadFiles = useCallback(async () => {
    if (!aliveRef.current) return
    try { filesCtrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    filesCtrlRef.current = ctrl
    setFilesLoading(true)
    try {
      const res = await api('/tree', { timeoutMs: 15000, signal: ctrl.signal })
      if (!aliveRef.current || ctrl.signal.aborted) return
      const flat = walkFiles(Array.isArray(res?.children) ? res.children : []).map((f) => ({ rel: f.rel, name: f.name, kind: f.kind }))
      flat.sort((a, b) => a.rel.localeCompare(b.rel))
      setFiles(flat)
      filesLoadedForRef.current = libKeyRef.current
    } catch (e) {
      if (aliveRef.current && !isAbortError(e)) setOpError(describeError(e))
    } finally {
      if (aliveRef.current && filesCtrlRef.current === ctrl) setFilesLoading(false)
    }
  }, [])

  const rememberSeen = useCallback((rev: number) => {
    if (!seenKeyRef.current || typeof rev !== 'number' || !Number.isFinite(rev)) return
    writeSeen(seenKeyRef.current, rev)
    setSeenRevision(rev)
  }, [])

  const applyMutationResult = useCallback((res: any, message: string) => {
    if (!aliveRef.current || !res) return
    bindingRef.current = res
    setBindingRes(res)
    const rev = typeof res?.revision === 'number' ? res.revision : metaRef.current?.revision
    if (typeof rev === 'number') {
      revRef.current = rev
      rememberSeen(rev)
    }
    setNotice(message)
    setOpError(null)
  }, [rememberSeen])

  /* ------------------------------ polling loop ----------------------------- */

  useEffect(() => {
    if (!sid) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let tickBusy = false
    let projectsLoaded = false

    const schedule = () => {
      if (cancelled) return
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
      timer = setTimeout(() => { void tick() }, hidden ? HIDDEN_POLL_MS : POLL_MS)
    }

    const tick = async () => {
      if (cancelled || tickBusy) return
      tickBusy = true
      const ctrl = new AbortController()
      tickCtrlRef.current = ctrl
      try {
        let m: any
        try {
          m = await api('/meta', { timeoutMs: 12000, signal: ctrl.signal })
        } catch (e) {
          if (cancelled || ctrl.signal.aborted) return
          if (!isAbortError(e)) setFailed(describeError(e))
          return
        }
        if (cancelled || ctrl.signal.aborted || !aliveRef.current) return
        setFailed(null)
        metaRef.current = m
        setMeta(m)
        const nextLibKey = `${m.libraryId || ''}|${m.root || ''}`
        if (libKeyRef.current !== null && libKeyRef.current !== nextLibKey) {
          libKeyRef.current = nextLibKey
          bindingRef.current = null
          setBindingRes(null)
          setProjects([])
          setFiles([])
          setPickerOpen(false)
          setOpError(null)
          setNotice(null)
          setBindingError(null)
          revRef.current = -1
          projectsLoaded = false
          filesLoadedForRef.current = null
          seenKeyRef.current = seenStorageKey(sid, nextLibKey)
          setSeenRevision(readSeen(seenKeyRef.current))
        } else {
          libKeyRef.current = nextLibKey
          if (!seenKeyRef.current) {
            seenKeyRef.current = seenStorageKey(sid, nextLibKey)
            setSeenRevision(readSeen(seenKeyRef.current))
          }
        }
        if (m.configured && m.initialized) {
          try {
            const res = await api('/session/binding/get', { method: 'POST', body: { sessionId: sid }, timeoutMs: 12000, signal: ctrl.signal })
            if (cancelled || ctrl.signal.aborted || !aliveRef.current) return
            setBindingError(null)
            bindingRef.current = res
            setBindingRes(res)
            const rev = typeof res?.revision === 'number' ? res.revision : (typeof m.revision === 'number' ? m.revision : 0)
            const key = seenKeyRef.current
            if (key) {
              const stored = readSeen(key)
              if (stored === null) {
                writeSeen(key, rev)
                setSeenRevision(rev)
              } else if (stored > rev) {
                writeSeen(key, rev)
                setSeenRevision(rev)
              } else {
                setSeenRevision(stored)
              }
            }
            const changed = rev !== revRef.current
            if (changed || !projectsLoaded) {
              revRef.current = rev
              try {
                const p = await api('/projects', { timeoutMs: 12000, signal: ctrl.signal })
                if (!cancelled && !ctrl.signal.aborted && aliveRef.current) {
                  setProjects(Array.isArray(p?.projects) ? p.projects : [])
                  projectsLoaded = true
                }
              } catch { /* projects list is auxiliary for the select; next tick retries */ }
              if (pickerOpenRef.current) void loadFiles()
            }
          } catch (e) {
            if (cancelled || ctrl.signal.aborted || !aliveRef.current) return
            if (!isAbortError(e)) setBindingError(describeError(e))
          }
        } else {
          bindingRef.current = null
          setBindingRes(null)
          setProjects([])
        }
      } finally {
        if (tickCtrlRef.current === ctrl) tickCtrlRef.current = null
        tickBusy = false
        if (!cancelled) schedule()
      }
    }

    triggerRef.current = () => {
      if (cancelled) return
      if (timer) { clearTimeout(timer); timer = null }
      if (!tickBusy) void tick()
    }
    void tick()

    const onVisibility = () => {
      if (cancelled || typeof document === 'undefined') return
      if (document.visibilityState === 'visible') triggerRef.current()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      try { tickCtrlRef.current?.abort() } catch { /* ignore */ }
      if (timer) clearTimeout(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      triggerRef.current = () => {}
    }
  }, [sid, loadFiles])

  /* ------------------------------ mutations -------------------------------- */

  const mutateBinding = useCallback(async (patch: { projectId?: string | null; pinned?: string[] }, message: string) => {
    if (!sessionRef.current) return
    if (busyRef.current) return
    const m = metaRef.current
    if (m?.readOnly || m?.lockConflict) { setOpError('当前知识库为只读模式（另一个实例正在写入），无法修改会话绑定。'); return }
    if (m?.missingRoot) { setOpError('知识库根目录离线，恢复后才能修改会话绑定。'); return }
    busyRef.current = true
    setBusy(true); setOpError(null); setNotice(null)
    try {
      const res = await api('/session/binding/set', { method: 'POST', body: { sessionId: sessionRef.current, ...patch }, timeoutMs: 15000 })
      if (!aliveRef.current) return
      applyMutationResult(res, message)
      triggerRef.current()
    } catch (e) {
      if (!aliveRef.current || isAbortError(e)) return
      setOpError(describeError(e))
      if (errorStatus(e) === 423 || errorCode(e) === 'LIBRARY_LOCKED') triggerRef.current()
      if (errorStatus(e) === 409 || errorCode(e) === 'REVISION_CONFLICT') triggerRef.current()
    } finally {
      busyRef.current = false
      if (aliveRef.current) setBusy(false)
    }
  }, [applyMutationResult])

  const togglePin = useCallback((rel: string) => {
    const current: string[] = Array.isArray(bindingRef.current?.binding?.pinned) ? bindingRef.current.binding.pinned : []
    const pinned = current.includes(rel) ? current.filter((r) => r !== rel) : [...current, rel]
    return mutateBinding({ pinned }, current.includes(rel) ? '已取消选取该资料。' : '已选取该资料。')
  }, [mutateBinding])

  const markSeen = () => {
    const rev = metaRef.current?.revision
    if (typeof rev === 'number') rememberSeen(rev)
  }

  const openWithIntent = (intent?: { projectId?: string | null; docRel?: string | null }) => {
    const b = bindingRef.current?.binding
    const projectId = intent && 'projectId' in intent ? intent.projectId ?? null : (b?.projectId ?? null)
    requestKnowledgeIntent(intent ? { ...intent, projectId } : (projectId ? { projectId } : {}))
    markSeen()
    try { layout?.selectPanel?.(PANEL_KEY) } catch { /* ignore */ }
    try { dismissOverlay?.() } catch { /* ignore */ }
  }

  const openTab = (tab: Tab) => {
    requestKnowledgeIntent({ tab })
    markSeen()
    try { layout?.selectPanel?.(PANEL_KEY) } catch { /* ignore */ }
    try { dismissOverlay?.() } catch { /* ignore */ }
  }

  const togglePicker = () => {
    if (pickerOpen) { setPickerOpen(false); return }
    setPickerOpen(true)
    if (filesLoadedForRef.current !== libKeyRef.current || files.length === 0) void loadFiles()
  }

  /* --------------------------------- render -------------------------------- */

  const binding = bindingRes?.binding ?? null
  const boundProjectId: string | null = binding?.projectId ?? null
  const boundProject: any | null = boundProjectId
    ? (bindingRes?.project ?? projects.find((p: any) => p.id === boundProjectId) ?? null)
    : null
  const pinned: string[] = Array.isArray(binding?.pinned) ? binding.pinned : []
  const pinnedSet = new Set(pinned)
  const readOnly = Boolean(meta?.readOnly || meta?.lockConflict)
  const offline = Boolean(meta && meta.configured && meta.initialized && meta.missingRoot)
  const ready = Boolean(meta && meta.configured && meta.initialized)
  const currentRevision = typeof meta?.revision === 'number' ? meta.revision : null
  const showUpdate = Boolean(ready && currentRevision !== null && seenRevision !== null && currentRevision > seenRevision)
  const writeDisabled = busy || readOnly || offline

  let sideState: string
  if (!sid) sideState = 'no-session'
  else if (failed && !meta) sideState = 'error'
  else if (!meta) sideState = 'loading'
  else if (!meta.configured || !meta.initialized) sideState = 'uninitialized'
  else if (meta.missingRoot) sideState = 'offline'
  else if (bindingError && !bindingRes) sideState = 'binding-error'
  else if (!bindingRes) sideState = 'loading'
  else if (boundProjectId && !boundProject) sideState = 'project-missing'
  else if (boundProjectId) sideState = 'bound'
  else sideState = 'unbound'

  const filterText = pickerQuery.trim().toLowerCase()
  const filteredFiles = filterText ? files.filter((f: any) => String(f.rel).toLowerCase().includes(filterText)) : files
  const draftsOfBound: any[] = boundProject && Array.isArray(boundProject.drafts) ? boundProject.drafts : []

  return (
    <div
      className={`nkb-side ${presentation === 'overlay' ? 'nkb-side--overlay' : ''}`}
      data-nkb-sidebar-summary=""
      data-nkb-side-state={sideState}
      data-nkb-side-session={sid}
      data-nkb-side-revision={currentRevision !== null ? String(currentRevision) : ''}
      data-nkb-side-readonly={readOnly ? 'true' : 'false'}
      role="group"
      aria-label="知识库会话摘要"
    >
      {failed ? (
        <div className="nkb-side__banner nkb-side__banner--warn" role="status" data-nkb-side-service-error>
          知识库服务暂不可用：{failed}
          <button type="button" className="nkb-btn nkb-btn--sm" style={{ marginLeft: 6 }} onClick={() => triggerRef.current()} data-nkb-side-retry>重试</button>
        </div>
      ) : null}

      {!sid ? <div className="nkb-small nkb-muted" data-nkb-side-no-session>未获取到当前会话标识，无法读取知识库绑定。</div> : null}

      {sid && !meta && !failed ? <div className="nkb-small nkb-muted" data-nkb-side-loading>正在读取知识库与当前会话绑定…</div> : null}

      {sid && failed && !meta ? (
        <div className="nkb-small" data-nkb-side-error>
          <div>知识库服务暂不可用。</div>
          <button type="button" className="nkb-btn nkb-btn--sm nkb-side__btn" style={{ marginTop: 6 }} onClick={() => triggerRef.current()} data-nkb-side-retry>重试</button>
        </div>
      ) : null}

      {sid && meta && (!meta.configured || !meta.initialized) ? (
        <div className="nkb-side__empty" data-nkb-side-uninitialized>
          <div>{meta.configured ? '知识库尚未初始化，请先完成目录确认。' : '尚未配置知识库。'}</div>
          <button type="button" className="nkb-btn nkb-btn--sm nkb-side__btn" style={{ marginTop: 6 }} onClick={() => openWithIntent({})} data-nkb-side-setup>去设置知识库</button>
        </div>
      ) : null}

      {sid && ready ? (
        <>
          {offline ? (
            <div className="nkb-side__banner nkb-side__banner--warn" role="status" data-nkb-side-offline>
              知识库根目录离线，已保留本地视图；恢复后自动补齐。
            </div>
          ) : null}
          {readOnly ? (
            <div className="nkb-side__banner nkb-side__banner--warn" role="status" data-nkb-side-readonly-banner>
              只读模式：另一个实例正在写入此目录，会话绑定与资料选取已停用。
            </div>
          ) : null}
          {bindingError ? (
            <div className="nkb-side__banner nkb-side__banner--error" role="alert" data-nkb-side-binding-error>
              读取会话绑定失败：{bindingError}
              <button type="button" className="nkb-btn nkb-btn--sm" style={{ marginLeft: 6 }} onClick={() => triggerRef.current()} data-nkb-side-retry>重试</button>
            </div>
          ) : null}
          {!bindingRes && !bindingError ? <div className="nkb-small nkb-muted" data-nkb-side-loading>正在读取当前会话绑定…</div> : null}

          {bindingRes ? (
            <>
              <label className="nkb-side__field">
                <span className="nkb-side__label">绑定项目</span>
                <select
                  className="nkb-input nkb-side__select"
                  value={boundProjectId ?? ''}
                  onChange={(e) => { const value = e.target.value; void mutateBinding({ projectId: value || null }, value ? '已绑定项目。' : '已取消项目绑定。') }}
                  disabled={writeDisabled}
                  aria-label="为当前会话选择绑定项目"
                  data-nkb-side-project-select
                >
                  <option value="">未绑定项目</option>
                  {projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  {boundProjectId && !projects.some((p: any) => p.id === boundProjectId) ? (
                    <option value={boundProjectId}>{boundProject ? boundProject.name : '（绑定项目已不存在）'}</option>
                  ) : null}
                </select>
              </label>

              {boundProjectId && boundProject ? (
                <div className="nkb-side__project" data-nkb-side-project={boundProject.id}>
                  <div className="nkb-side__project-name" data-nkb-side-project-name>{boundProject.name}</div>
                  <div className="nkb-side__row"><span>下一步</span><span data-nkb-side-next>{boundProject.next || '待补充'}</span></div>
                  <div className="nkb-side__row"><span>最新交付</span>
                    <span className="nkb-side__value">
                      {boundProject.delivery && boundProject.delivery.exists ? (
                        <button
                          type="button"
                          className="nkb-side__link"
                          onClick={() => openWithIntent({ projectId: boundProject.id, docRel: boundProject.delivery.rel })}
                          data-nkb-side-open-delivery={boundProject.delivery.rel}
                          title={boundProject.delivery.rel}
                        >{boundProject.delivery.name || String(boundProject.delivery.rel).split('/').pop()}</button>
                      ) : boundProject.delivery ? <span className="nkb-status nkb-status--warn">原交付文件已不存在</span> : <span className="nkb-muted" data-nkb-side-delivery-none>未指定</span>}
                    </span>
                  </div>
                  {draftsOfBound.length > 0 ? (
                    <div className="nkb-side__hint" data-nkb-side-drafts>有新文件 {draftsOfBound.length} 个（仅提示，不替换正式交付）</div>
                  ) : null}
                </div>
              ) : boundProjectId ? (
                <div className="nkb-side__empty" data-nkb-side-project-missing>
                  绑定项目已不存在（可能已被删除）。请重新选择绑定项目。
                </div>
              ) : (
                <div className="nkb-side__empty" data-nkb-side-unbound>当前会话尚未绑定项目</div>
              )}

              {showUpdate ? (
                <div className="nkb-side__update" role="status" data-nkb-side-update>
                  <span>本会话上次查看 r{seenRevision} 后，知识库有更新（当前 r{currentRevision}）。</span>
                  <button type="button" className="nkb-btn nkb-btn--sm" onClick={markSeen} data-nkb-side-mark-seen aria-label="将知识库更新标记为已读">知道了</button>
                </div>
              ) : null}

              <div className="nkb-side__section-head">
                <span className="nkb-side__label">已选取资料（{pinned.length}）</span>
                <button
                  type="button"
                  className="nkb-btn nkb-btn--sm"
                  onClick={togglePicker}
                  disabled={writeDisabled}
                  aria-expanded={pickerOpen}
                  data-nkb-side-pick-toggle
                >{pickerOpen ? '收起选取' : '选取资料'}</button>
              </div>
              {pinned.length === 0 ? (
                <div className="nkb-small nkb-muted" data-nkb-side-pinned-empty>尚未选取资料</div>
              ) : (
                <ul className="nkb-side__pins" data-nkb-side-pinned>
                  {pinned.map((rel) => (
                    <li key={rel} className="nkb-side__pin" data-nkb-side-pinned-item={rel}>
                      <button
                        type="button"
                        className="nkb-side__pin-link"
                        onClick={() => openWithIntent({ projectId: boundProjectId, docRel: rel })}
                        title={rel}
                        data-nkb-side-open-pinned={rel}
                      >{String(rel).split('/').pop()}</button>
                      <button
                        type="button"
                        className="nkb-btn nkb-btn--sm"
                        onClick={() => void togglePin(rel)}
                        disabled={writeDisabled}
                        aria-label={`取消选取 ${rel}`}
                        data-nkb-side-unpin={rel}
                      >取消选取</button>
                    </li>
                  ))}
                </ul>
              )}
              {pickerOpen ? (
                <div className="nkb-side__picker" data-nkb-side-picker>
                  <input
                    className="nkb-input nkb-side__filter"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="筛选库内文件…"
                    aria-label="筛选库内文件"
                    data-nkb-side-filter
                  />
                  {filesLoading ? <div className="nkb-small nkb-muted">正在读取库内文件…</div> : files.length === 0 ? (
                    <div className="nkb-small nkb-muted">知识库暂无可选取文件。</div>
                  ) : filteredFiles.length === 0 ? (
                    <div className="nkb-small nkb-muted">没有匹配的文件。</div>
                  ) : (
                    <ul className="nkb-side__filelist">
                      {filteredFiles.slice(0, 60).map((f: any) => {
                        const isPinned = pinnedSet.has(f.rel)
                        return (
                          <li key={f.rel} className="nkb-side__filerow">
                            <button
                              type="button"
                              className={`nkb-btn nkb-btn--sm ${isPinned ? 'nkb-btn--primary' : ''}`}
                              onClick={() => void togglePin(f.rel)}
                              disabled={writeDisabled}
                              aria-pressed={isPinned}
                              aria-label={`${isPinned ? '取消选取' : '选取'} ${f.rel}`}
                              data-nkb-side-pick-file={f.rel}
                            >{isPinned ? '已选取' : '选取'}</button>
                            <span className="nkb-side__filename" title={f.rel}>{f.rel}</span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {filteredFiles.length > 60 ? <div className="nkb-small nkb-muted">仅显示前 60 项，请继续输入筛选。</div> : null}
                </div>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}

      {opError ? <div className="nkb-side__banner nkb-side__banner--error" role="alert" data-nkb-side-error-message>{opError}</div> : null}
      {notice ? <div className="nkb-side__banner nkb-side__banner--ok" role="status" aria-live="polite" data-nkb-side-notice>{notice}</div> : null}

      {ready ? (
        <div className="nkb-side__quick" data-nkb-side-quick>
          <button type="button" className="nkb-btn nkb-btn--sm" data-nkb-side-open-tab="home" onClick={() => openTab('home')}>总控台</button>
          <button type="button" className="nkb-btn nkb-btn--sm" data-nkb-side-open-tab="projects" onClick={() => openTab('projects')}>项目</button>
          <button type="button" className="nkb-btn nkb-btn--sm" data-nkb-side-open-tab="skills" onClick={() => openTab('skills')}>技能库</button>
          <button type="button" className="nkb-btn nkb-btn--sm" data-nkb-side-open-tab="recent" onClick={() => openTab('recent')}>最近更新</button>
        </div>
      ) : null}
      <div className="nkb-side__footer">
        <button type="button" className="nkb-btn nkb-btn--sm nkb-side__open" onClick={() => openWithIntent()} data-nkb-side-open>打开知识库</button>
        {meta && meta.configured && meta.initialized ? (
          <span className="nkb-side__meta" data-nkb-side-meta>{offline ? '离线' : readOnly ? '只读' : `资料 ${meta.docsCount ?? 0} 份 · r${currentRevision ?? 0}`}</span>
        ) : null}
      </div>
    </div>
  )
}

/* ------------------------------ slot exports ----------------------------- */

export function apply(ctx: any) {
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-plugin', 'no996-workbench-knowledge')
    style.textContent = css
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'workbench-knowledge: scoped styles')

  const Panel = () => <KnowledgePanel layout={ctx.layout} />
  const Sidebar = (props: any) => (
    <KnowledgeSidebar
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      presentation={props?.presentation}
      dismissOverlay={props?.dismissOverlay}
      layout={ctx.layout}
    />
  )

  ctx.effect(
    () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_KEY }, Panel)),
    'workbench-knowledge: main panel',
  )
  ctx.effect(
    () => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_KEY, order: 45, label: () => '知识库' }, KnowledgeGlyph)),
    'workbench-knowledge: sidebar entry',
  )
  ctx.effect(
    () => ctx.slots.inject('conversation.session.panel.section', () =>
      ctx.slots.register({ name: 'conversation.session.panel.section', id: 'no996.knowledge.summary', order: 60, label: () => '知识库' }, Sidebar),
    ),
    'workbench-knowledge: conversation sidebar summary',
  )
}
