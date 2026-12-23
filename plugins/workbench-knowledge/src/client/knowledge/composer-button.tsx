/**
 * 输入区紧凑书本按钮：仅打开原生右侧栏面板标签；无原生右栏会话表面时
 * 回退到共享 SideSheet 抽屉。数据来自同源 `/api/workbench-knowledge/*`。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Pressable,
  SideSheet,
} from '../../../../../shared/workbench-ui/client/ui'
import {
  describeWorkbenchError,
  isAbortError,
} from '../../../../../shared/workbench-ui/client/api'
import {
  COMPOSER_POLL_MS,
  HIDDEN_POLL_MS,
  api,
} from './panel-api'
import {
  deriveComposerState,
  isInitialized,
  isIndexing,
  isMissingRoot,
  isReadOnly,
  normalizeSelection,
  scanErrorOf,
  selectedLibraryOf,
  type SelectionResponse,
} from './panel-model'
import { subscribeSelectionChanged } from './panel-sync'
import { KnowledgeBookGlyph } from './panel-parts'
import { KnowledgePanelTab } from './panel-tab'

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

  const lib = selectedLibraryOf(selection)
  const state = deriveComposerState({ sid, loadError, selection, meta })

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
