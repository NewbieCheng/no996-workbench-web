/**
 * 会话摘要区紧凑知识库面板：读取当前会话选择、启用开关、库状态与右侧面板入口。
 * 数据来自同源 `/api/workbench-knowledge/*`；会话信息始终基于传入的真实 sessionId。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Banner,
  Button,
  Chip,
  Pressable,
  SkeletonRows,
} from '../../../../../shared/workbench-ui/client/ui'
import {
  describeWorkbenchError,
  isAbortError,
} from '../../../../../shared/workbench-ui/client/api'
import { api } from './panel-api'
import {
  deriveSummaryState,
  docsCountOf,
  isInitialized,
  libraryChips,
  normalizeSelection,
  selectedLibraryOf,
  type KnowledgeLibrary,
  type SelectionResponse,
} from './panel-model'
import {
  emitSelectionChanged,
  subscribeSelectionChanged,
} from './panel-sync'
import { KnowledgeBookGlyph } from './panel-parts'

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
  const lib = selectedLibraryOf(selection)
  const libName = lib?.name
    ?? (libraries.length === 0 ? '尚未连接知识库' : selectedId ? '未知知识库' : '尚未选择知识库')
  const docs = docsCountOf(lib)
  const chips = lib ? libraryChips(lib) : []
  const toggleDisabled = !sid || busy || loading || !selection
    || (!enabled && !libraries.some((item) => isInitialized(item)))
  const summaryState = deriveSummaryState({ sid, loading, selection, loadError, enabled })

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
