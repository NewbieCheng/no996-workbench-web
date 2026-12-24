/**
 * 原生右侧栏知识库标签页：列表 / 启用开关 / 内联引导。
 * 数据来自同源 `/api/workbench-knowledge/*` 路由；不使用示例数据。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  IconChevronLeftOutlineRegular,
  IconFolderOpenRegular,
  IconPlusOutlineRegular,
  IconSettingsOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Banner,
  Button,
  EmptyState,
  IconButton,
  Pressable,
  SearchField,
  SkeletonRows,
} from '../../../../../shared/workbench-ui/client/ui'
import {
  describeWorkbenchError,
  isAbortError,
} from '../../../../../shared/workbench-ui/client/api'
import { KnowledgeOnboarding } from '../onboarding'
import {
  HIDDEN_POLL_MS,
  PANEL_KEY,
  PANEL_POLL_MS,
  api,
} from './panel-api'
import {
  derivePanelTabState,
  filterLibrariesByName,
  isInitialized,
  isMissingRoot,
  isReadOnly,
  normalizeLibraries,
  normalizeSelection,
  scanErrorOf,
  type KnowledgeLibrary,
  type SelectionResponse,
} from './panel-model'
import {
  emitSelectionChanged,
  subscribeSelectionChanged,
} from './panel-sync'
import { KnowledgeBookGlyph, PanelLibraryRow } from './panel-parts'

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
  const filteredLibraries = filterLibrariesByName(libraries, query)
  const canSwitch = Boolean(sid) && loadedOnce && selection !== null && !busy && (enabled || libraries.some((lib) => isInitialized(lib)))
  const toggleDisabled = !canSwitch
  const canSelectBase = Boolean(sid) && !busy
  const panelState = derivePanelTabState({ sid, loading, selection, loadError, libraries, enabled })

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
