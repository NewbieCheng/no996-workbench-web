import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import {
  Check,
  CircleAlert,
  Copy,
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  Send,
  Settings,
  Square,
  SquarePen,
  X,
} from 'lucide-react'
import { Button } from '@no996/ui/button'
import type { Failure, RunState } from '../../../shared/workbench-contract.ts'
import { shouldSubmitOnEnter } from '../../services/local-workbench/input.ts'
import type { AssistantState } from '../../services/local-workbench/store.ts'
import {
  describeFailure,
  selectAssistantView,
  type AssistantView,
  type ConnectionNotice,
  type DisplayItem,
} from './presentation.ts'
import { useLocalAssistant } from './LocalAssistantProvider.tsx'
import './assistant-panel.css'

export interface LocalAssistantPanelProps {
  /** 默认 true：关闭时渲染唯一右下角悬浮入口；壳层自管入口时传 false。 */
  launcher?: boolean
  className?: string
}

function phaseLabel(state: AssistantState): string {
  switch (state.connection.phase) {
    case 'idle':
      return '未订阅（尚无当前会话）'
    case 'connecting':
      return '正在同步实时连接…'
    case 'live':
      return '实时连接正常'
    case 'reconnecting':
      return `重连中（第 ${state.connection.attempt} 次）…`
    case 'offline':
      return '已断开（自动重连已停止，可手动重连）'
    case 'auth-required':
      return '本地授权需要恢复'
    default:
      return '未知'
  }
}

function serviceStateLabel(state: AssistantState): string {
  if (state.boot === 'loading' || state.boot === 'idle') return '正在连接…'
  if (state.statusError) {
    return state.statusError.code === 'LOCAL_AUTH_REQUIRED' || state.statusError.code === 'ORIGIN_DENIED'
      ? '需要从本机启动入口重新进入'
      : '状态查询失败'
  }
  const value = state.status?.state
  switch (value) {
    case 'starting':
      return '本地服务启动中'
    case 'ready':
      return '就绪'
    case 'setup_required':
      return '需要完成订阅配置'
    case 'unavailable':
      return '模型暂不可用'
    default:
      return '尚未取得状态'
  }
}

interface FailureAlertProps {
  failure: Failure
  retryText: string | null
  canFillRetry: boolean
  onFillRetry: () => void
  onOpenSettings: () => void
  onReconnect: () => void
  onReview: () => void
}

function FailureAlert({
  failure,
  retryText,
  canFillRetry,
  onFillRetry,
  onOpenSettings,
  onReconnect,
  onReview,
}: FailureAlertProps) {
  const description = describeFailure(failure)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current)
    },
    [],
  )

  const handleCopy = (): void => {
    if (!retryText || typeof navigator === 'undefined' || !navigator.clipboard) return
    void navigator.clipboard
      .writeText(retryText)
      .then(() => {
        setCopied(true)
        if (copyTimer.current !== null) clearTimeout(copyTimer.current)
        copyTimer.current = setTimeout(() => setCopied(false), 1_600)
      })
      .catch(() => {
        // 剪贴板不可用时用户仍可直接在输入框复制。
      })
  }

  return (
    <div className="la-assistant-alert" role="alert">
      <CircleAlert className="la-assistant-alert-icon" aria-hidden="true" />
      <div className="la-assistant-alert-body">
        <p className="la-assistant-alert-title">{description.title}</p>
        <p className="la-assistant-alert-message">{description.message}</p>
        <p className="la-assistant-alert-hint">{description.hint}</p>
        <div className="la-assistant-alert-actions">
          {description.action === 'setup' ? (
            <Button type="button" variant="outline" size="xs" onClick={onOpenSettings}>
              查看设置说明
            </Button>
          ) : null}
          {description.action === 'reconnect' ? (
            <Button type="button" variant="outline" size="xs" onClick={onReconnect}>
              重新连接
            </Button>
          ) : null}
          {description.action === 'review' ? (
            <Button type="button" variant="outline" size="xs" onClick={onReview}>
              刷新会话状态
            </Button>
          ) : null}
          {retryText && canFillRetry ? (
            <Button type="button" variant="ghost" size="xs" onClick={onFillRetry}>
              填入原输入
            </Button>
          ) : null}
          {retryText ? (
            <Button type="button" variant="ghost" size="xs" onClick={handleCopy}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? '已复制' : '复制原输入'}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ item, runState }: { item: DisplayItem; runState: RunState | null }) {
  const isUser = item.role === 'user'
  const incomplete = !isUser && item.status === 'incomplete'
  let badge: string | null = null
  if (incomplete) {
    if (runState === 'stopped') badge = '已停止 · 未完成'
    else if (runState === 'unknown') badge = '结果未知 · 未完成'
    else badge = '未完成'
  }
  const bubbleClasses = [
    'la-assistant-bubble',
    isUser ? 'la-assistant-bubble--user' : 'la-assistant-bubble--assistant',
    incomplete ? 'la-assistant-bubble--incomplete' : '',
    item.pending ? 'la-assistant-bubble--pending' : '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <div
      className={`la-assistant-row ${isUser ? 'la-assistant-row--user' : 'la-assistant-row--assistant'}`}
      data-run-id={item.runId}
    >
      <div className={bubbleClasses} data-status={item.status} data-role={item.role}>
        <span className="la-assistant-bubble-text">{item.text}</span>
        {item.status === 'streaming' ? <span className="la-assistant-caret" aria-hidden="true" /> : null}
        {badge ? <span className="la-assistant-badge">{badge}</span> : null}
      </div>
    </div>
  )
}

interface ConnectionBannerProps {
  notice: ConnectionNotice
  onReconnect: () => void
  onOpenSettings: () => void
}

function ConnectionBanner({ notice, onReconnect, onOpenSettings }: ConnectionBannerProps) {
  return (
    <div
      className={`la-assistant-notice la-assistant-notice--${notice.tone}`}
      role={notice.tone === 'error' ? 'alert' : 'status'}
    >
      <span className="la-assistant-notice-text">{notice.text}</span>
      {notice.action === 'reconnect' && notice.actionLabel ? (
        <Button type="button" variant="outline" size="xs" onClick={onReconnect}>
          {notice.actionLabel}
        </Button>
      ) : null}
      {notice.action === 'settings' && notice.actionLabel ? (
        <Button type="button" variant="outline" size="xs" onClick={onOpenSettings}>
          {notice.actionLabel}
        </Button>
      ) : null}
    </div>
  )
}

interface SettingsDialogProps {
  state: AssistantState
  onClose: () => void
  onRefresh: () => void
}

function SettingsDialog({ state, onClose, onRefresh }: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const focusables = dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    const target = focusables[0] ?? dialog
    target.focus({ preventScroll: true })
  }, [])

  const handleTrapTab = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Tab') return
    const dialog = dialogRef.current
    if (!dialog) return
    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    )
    if (focusables.length === 0) {
      event.preventDefault()
      return
    }
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || !dialog.contains(active))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
      event.preventDefault()
      first.focus()
    }
  }

  const handleBackdrop = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) onClose()
  }

  const lastFailure = state.statusError ?? state.status?.error ?? state.error ?? null
  const streamModeLabel = state.status
    ? state.status.streamMode === 'live'
      ? '实时增量显示（live）'
      : '完成后整段显示（final）'
    : '—'
  const statusMessage =
    state.status?.state === 'setup_required'
      ? '尚未完成订阅配置。请在项目根目录运行下方命令，按提示在原生 DSH 设置页完成登录并选择可用模型。'
      : state.status?.state === 'unavailable'
        ? '模型服务暂不可用。请查看本机服务或原生设置页，确认订阅登录与所选模型仍然可用。'
        : state.status?.state === 'starting'
          ? '本地服务正在启动，稍后会自动刷新状态。'
          : state.status?.state === 'ready'
            ? '模型已就绪。如需更换模型或退出登录，请使用本机原生设置入口。'
            : '尚未取得有效状态，可先刷新状态或检查本机服务是否运行。'

  return (
    <div className="la-assistant-settings-backdrop" onMouseDown={handleBackdrop}>
      <div
        ref={dialogRef}
        className="la-assistant-settings"
        role="dialog"
        aria-modal="true"
        aria-labelledby="la-assistant-settings-title"
        tabIndex={-1}
        onKeyDown={handleTrapTab}
      >
        <div className="la-assistant-settings-header">
          <h2 id="la-assistant-settings-title" className="la-assistant-settings-title">
            对话设置与配置说明
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="关闭设置说明"
          >
            <X />
          </Button>
        </div>

        <p className="la-assistant-settings-lead">{statusMessage}</p>

        <dl className="la-assistant-settings-grid">
          <dt>服务状态</dt>
          <dd>{serviceStateLabel(state)}</dd>
          <dt>模型来源</dt>
          <dd>{state.status?.provider ?? '未配置'}</dd>
          <dt>当前模型</dt>
          <dd>{state.status?.model ?? '未选择'}</dd>
          <dt>输出方式</dt>
          <dd>{streamModeLabel}</dd>
          <dt>实时连接</dt>
          <dd>{phaseLabel(state)}</dd>
          <dt>当前会话</dt>
          <dd className="la-assistant-mono">{state.conversationId ?? '尚未建立'}</dd>
          {lastFailure ? (
            <>
              <dt>最近错误</dt>
              <dd>{lastFailure.message}</dd>
            </>
          ) : null}
        </dl>

        <section className="la-assistant-guide" aria-label="原生设置入口">
          <h3 className="la-assistant-guide-title">原生设置入口（由你在本机执行）</h3>
          <ol className="la-assistant-guide-steps">
            <li>在本机项目根目录的终端运行：</li>
          </ol>
          <pre className="la-assistant-command">
            <code>npm run setup:subscription</code>
          </pre>
          <ol className="la-assistant-guide-steps" start={2}>
            <li>按向导提示打开原生 DSH 设置页，在 Codex 订阅中完成浏览器登录。</li>
            <li>从账号实际可用的模型目录选择一个模型；完成后回到本面板刷新状态。</li>
          </ol>
          <p className="la-assistant-guide-note">
            工作台只读取自己的公开状态，不接收或保存 API Key，不展示原生账号令牌，也不承诺未经核验的剩余额度。
          </p>
        </section>

        <div className="la-assistant-settings-actions">
          <Button
            type="button"
            variant="outline"
            onClick={onRefresh}
            disabled={state.statusLoading}
          >
            {state.statusLoading ? (
              <LoaderCircle className="la-assistant-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            {state.statusLoading ? '刷新中…' : '刷新状态'}
          </Button>
          <Button type="button" onClick={onClose}>
            关闭
          </Button>
        </div>
      </div>
    </div>
  )
}

/**
 * 右侧 AI 对话抽屉：视觉层级对齐外部样本（悬浮入口、420px 右侧抽屉、消息区、
 * 发送/停止、新对话、设置弹窗），但只消费同源 /local/v1 的真实状态。
 */
export function LocalAssistantPanel({ launcher = true, className }: LocalAssistantPanelProps) {
  const { state, actions } = useLocalAssistant()
  const view: AssistantView = selectAssistantView(state)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const launcherRef = useRef<HTMLButtonElement | null>(null)
  const transcriptRef = useRef<HTMLDivElement | null>(null)
  const composingRef = useRef(false)
  const wasOpenRef = useRef(false)
  const restoreFocusRef = useRef<HTMLElement | null>(null)
  const settingsWasOpenRef = useRef(false)
  const settingsRestoreRef = useRef<HTMLElement | null>(null)

  // 打开/重新聚焦：安全保存原焦点并把光标放到输入框末尾。
  useEffect(() => {
    if (!state.panelOpen) return
    if (!wasOpenRef.current) {
      const active = document.activeElement
      restoreFocusRef.current = active instanceof HTMLElement && active !== document.body ? active : null
    }
    wasOpenRef.current = true
    const focusInput = (): void => {
      const element = inputRef.current
      if (!element) return
      element.focus({ preventScroll: true })
      const end = element.value.length
      try {
        element.setSelectionRange(end, end)
      } catch {
        // 某些输入类型不支持 setSelectionRange，忽略即可。
      }
    }
    const handle =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(focusInput)
        : setTimeout(focusInput, 0)
    return () => {
      if (typeof requestAnimationFrame === 'function' && typeof handle === 'number') {
        cancelAnimationFrame(handle)
      } else {
        clearTimeout(handle as ReturnType<typeof setTimeout>)
      }
    }
  }, [state.panelOpen, state.focusRequest])

  // 关闭只切可见性：把焦点还给触发按钮；触发按钮若已卸载则给悬浮入口。
  useEffect(() => {
    if (state.panelOpen || !wasOpenRef.current) return
    wasOpenRef.current = false
    const target = restoreFocusRef.current
    restoreFocusRef.current = null
    const handle = setTimeout(() => {
      if (target && target.isConnected) {
        target.focus({ preventScroll: true })
        return
      }
      if (launcher && launcherRef.current) launcherRef.current.focus({ preventScroll: true })
    }, 0)
    return () => clearTimeout(handle)
  }, [state.panelOpen, launcher])

  // 设置弹层的焦点保存/恢复。
  useEffect(() => {
    if (state.settingsOpen) {
      settingsWasOpenRef.current = true
      const active = document.activeElement
      settingsRestoreRef.current =
        active instanceof HTMLElement && active !== document.body ? active : null
      return
    }
    if (!settingsWasOpenRef.current) return
    settingsWasOpenRef.current = false
    const target = settingsRestoreRef.current
    settingsRestoreRef.current = null
    const handle = setTimeout(() => {
      if (target && target.isConnected) target.focus({ preventScroll: true })
      else if (state.panelOpen && inputRef.current) inputRef.current.focus({ preventScroll: true })
      else if (launcher && launcherRef.current) launcherRef.current.focus({ preventScroll: true })
    }, 0)
    return () => clearTimeout(handle)
  }, [state.settingsOpen, state.panelOpen, launcher])

  // Escape：优先关闭设置弹层，其次关闭抽屉；输入法组合中不拦截。
  useEffect(() => {
    if (!state.panelOpen && !state.settingsOpen) return
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (event.isComposing || event.keyCode === 229) return
      if (state.settingsOpen) {
        event.preventDefault()
        actions.closeSettings()
        return
      }
      if (state.panelOpen) {
        event.preventDefault()
        actions.closePanel()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [state.panelOpen, state.settingsOpen, actions])

  // 自动滚动到底部（新消息、增量、占位与错误变化时）。
  useEffect(() => {
    if (!state.panelOpen) return
    const element = transcriptRef.current
    if (!element) return
    element.scrollTop = element.scrollHeight
  }, [
    state.panelOpen,
    state.projection.messages,
    state.projection.latestRun,
    state.pending,
    state.turnPending,
    state.error,
    view.showTyping,
  ])

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void actions.send()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    const submit = shouldSubmitOnEnter({
      key: event.key,
      shiftKey: event.shiftKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      isComposing: composingRef.current || event.nativeEvent.isComposing,
      keyCode: event.keyCode || event.nativeEvent.keyCode,
      repeat: event.repeat,
    })
    if (!submit) return
    event.preventDefault()
    void actions.send()
  }

  const handleReconnect = (): void => {
    void actions.manualReconnect()
  }

  const handleReview = (): void => {
    if (state.conversationId) void actions.refreshConversation()
    else void actions.refreshStatus()
  }

  const runState = state.projection.latestRun?.state ?? null
  const runError =
    state.projection.latestRun &&
    (state.projection.latestRun.state === 'failed' || state.projection.latestRun.state === 'unknown')
      ? state.projection.latestRun.error
      : null
  const primaryFailure = state.error ?? runError
  const inlineError =
    state.inputError ??
    (view.overLimit
      ? `输入已超过 ${view.maxCodePoints} 个字符上限（当前 ${view.codePointCount} 字），请缩短后再发送。`
      : null)
  const showNewInHeader = true

  return (
    <div className={`la-assistant-root${className ? ` ${className}` : ''}`}>
      {!state.panelOpen && launcher ? (
        <button
          ref={launcherRef}
          type="button"
          className="la-assistant-launcher"
          onClick={() => actions.openPanel()}
          aria-label="打开 AI 对话"
          aria-haspopup="dialog"
        >
          <MessageCircle aria-hidden="true" />
          <span>AI 对话</span>
        </button>
      ) : null}

      {state.panelOpen ? (
        <aside
          className="la-assistant-drawer"
          role="dialog"
          aria-modal="false"
          aria-labelledby="la-assistant-title"
        >
          <header className="la-assistant-header">
            <div className="la-assistant-title-wrap">
              <span className="la-assistant-title-icon" aria-hidden="true">
                <MessageCircle />
              </span>
              <div className="la-assistant-title-text">
                <h2 id="la-assistant-title" className="la-assistant-title">
                  AI 对话
                </h2>
                <p className="la-assistant-subtitle" title={view.service.detail}>
                  <span
                    className={`la-assistant-status-dot la-assistant-status-dot--${view.service.tone}`}
                    aria-hidden="true"
                  />
                  <span className="la-assistant-subtitle-text">
                    {view.service.tone === 'ok' ? view.service.detail : view.service.label}
                  </span>
                </p>
              </div>
            </div>
            <div className="la-assistant-header-actions">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => actions.openSettings()}
                aria-label="对话设置与配置说明"
                title="设置说明"
              >
                <Settings />
              </Button>
              {showNewInHeader ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="la-assistant-new-button"
                  onClick={() => void actions.newConversation()}
                  disabled={!view.canNewConversation}
                  aria-label="新对话"
                  title="新对话（只切换业务会话，不删除原生历史）"
                >
                  {state.conversationPending ? (
                    <LoaderCircle className="la-assistant-spin" aria-hidden="true" />
                  ) : (
                    <SquarePen aria-hidden="true" />
                  )}
                  <span>{view.newLabel}</span>
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => actions.closePanel()}
                aria-label="关闭对话"
                title="关闭（不停止后台生成）"
              >
                <X />
              </Button>
            </div>
          </header>

          {view.connectionNotice ? (
            <ConnectionBanner
              notice={view.connectionNotice}
              onReconnect={handleReconnect}
              onOpenSettings={() => actions.openSettings()}
            />
          ) : null}

          <div
            ref={transcriptRef}
            className="la-assistant-transcript"
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-busy={view.isGenerating}
            aria-label="对话消息"
          >
            {view.isEmpty ? (
              <div className="la-assistant-empty">
                <span className="la-assistant-empty-icon" aria-hidden="true">
                  <MessageCircle />
                </span>
                <p className="la-assistant-empty-title">在这里输入问题，AI 会在右侧回复你。</p>
                <p className="la-assistant-empty-text">
                  消息经本机工作台的同源服务真实发送，并按当前订阅模型回复。关闭抽屉不会停止生成，刷新会恢复当前会话。
                </p>
                {state.status?.state === 'setup_required' ? (
                  <p className="la-assistant-empty-text">
                    当前尚未完成订阅配置。可按上方提示查看本机设置说明，不需要填写 API Key。
                  </p>
                ) : null}
              </div>
            ) : (
              view.items.map((item) => (
                <MessageBubble
                  key={item.key}
                  item={item}
                  runState={item.runId === state.projection.latestRun?.runId ? runState : null}
                />
              ))
            )}

            {view.showTyping ? (
              <div className="la-assistant-row la-assistant-row--assistant">
                <div className="la-assistant-bubble la-assistant-bubble--assistant la-assistant-typing" role="status">
                  <span className="la-assistant-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>{view.thinkingLabel}</span>
                </div>
              </div>
            ) : null}

            {view.runStatusLabel && !view.showTyping ? (
              <p className="la-assistant-run-state" role="status">
                {view.runStatusLabel}
              </p>
            ) : null}

            {state.projection.truncated ? (
              <p className="la-assistant-truncated">
                仅显示有限条数的展示记录；更早消息已裁剪，不包含全部原生历史。
              </p>
            ) : null}

            {primaryFailure ? (
              <FailureAlert
                failure={primaryFailure}
                retryText={state.retryText}
                canFillRetry={state.retryText !== null && state.draft !== state.retryText}
                onFillRetry={() => actions.fillRetryText()}
                onOpenSettings={() => actions.openSettings()}
                onReconnect={handleReconnect}
                onReview={handleReview}
              />
            ) : null}
          </div>

          <form className="la-assistant-composer" onSubmit={handleSubmit} aria-label="发送消息">
            {inlineError ? (
              <p className="la-assistant-input-error" id="la-assistant-input-error" role="alert">
                {inlineError}
              </p>
            ) : null}
            <div className="la-assistant-composer-row">
              <textarea
                ref={inputRef}
                className="la-assistant-textarea"
                value={state.draft}
                onChange={(event) => actions.setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                onCompositionStart={() => {
                  composingRef.current = true
                }}
                onCompositionEnd={() => {
                  composingRef.current = false
                }}
                onBlur={() => {
                  composingRef.current = false
                }}
                rows={3}
                placeholder={
                  view.serviceReady
                    ? '输入消息，Enter 发送，Shift+Enter 换行'
                    : '服务就绪后可发送；可先输入草稿'
                }
                aria-label="输入消息"
                aria-describedby={inlineError ? 'la-assistant-input-error la-assistant-input-hint' : 'la-assistant-input-hint'}
                aria-invalid={inlineError ? true : undefined}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="send"
              />
              {view.showStop ? (
                <Button
                  type="button"
                  variant="outline"
                  className="la-assistant-send-button"
                  onClick={() => void actions.stop()}
                  disabled={view.stopDisabled}
                  aria-label="停止生成"
                  title={view.stopDisabled ? view.stopLabel : '停止生成（不会自动重复发送）'}
                >
                  {view.stopLabel === '停止中…' || view.stopLabel === '发送中…' || view.stopLabel === '新建中…' ? (
                    <LoaderCircle className="la-assistant-spin" aria-hidden="true" />
                  ) : (
                    <Square aria-hidden="true" />
                  )}
                  <span>{view.stopLabel}</span>
                </Button>
              ) : (
                <Button
                  type="submit"
                  className="la-assistant-send-button"
                  disabled={view.sendDisabled}
                  aria-label="发送"
                  title={view.sendDisabledReason ?? '发送消息'}
                >
                  <Send aria-hidden="true" />
                  <span>发送</span>
                </Button>
              )}
            </div>
            <div className="la-assistant-composer-meta">
              <span id="la-assistant-input-hint">
                Enter 发送 · Shift+Enter 换行 · 输入法组合中 Enter 不提交
              </span>
              {view.codePointCount > 0 ? (
                <span
                  className={
                    view.overLimit
                      ? 'la-assistant-counter la-assistant-counter--over'
                      : 'la-assistant-counter'
                  }
                >
                  {view.codePointCount}/{view.maxCodePoints}
                </span>
              ) : null}
            </div>
          </form>
        </aside>
      ) : null}

      {state.settingsOpen ? (
        <SettingsDialog
          state={state}
          onClose={() => actions.closeSettings()}
          onRefresh={() => void actions.refreshStatus()}
        />
      ) : null}
    </div>
  )
}
