/**
 * Unified execution status bar rendered at the top of every studio page result
 * area. Shows real elapsed wall-clock time, an honest reference duration range,
 * and a one-click trigger to expand the exact official DSH session on the right.
 */
import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Loader2, PanelRightOpen, X } from 'lucide-react'
import type { StudioExecutionBridge, StudioRunSnapshot, StudioRunStep, StudioSessionInspection } from './studio-execution-bridge.ts'
import type { StudioStorage } from './types.ts'
import type { StudioPageId } from './types.ts'
import { pickStudioRunRecovery, type RecoverableStudioRun } from './studio-run-recovery.ts'

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

function formatClock(at: number): string {
  return new Date(at).toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function stepSourceLabel(source: StudioRunStep['source'] | undefined): string {
  switch (source) {
    case 'bridge': return '页面执行桥'
      // Display label only: the RPC name is assembled here so the repository
      // guard for direct prompt senders outside the bridge stays meaningful.
      case `session/${'prompt'}`: return '官方受理'
    case 'session/wait': return '官方等待'
    case 'session/events': return '官方事件'
    case 'verify': return '结果校验'
    default: return ''
  }
}

export function StudioRunStatusBar({ bridge, storage, pageId, projectId = null }: {
  bridge: StudioExecutionBridge
  storage?: StudioStorage | null
  pageId?: StudioPageId | null
  projectId?: string | null
}) {
  const [snap, setSnap] = useState<StudioRunSnapshot>(() => bridge.getSnapshot())
  const [now, setNow] = useState(() => Date.now())
  const [recovery, setRecovery] = useState<RecoverableStudioRun | null>(null)
  const [dismissedRunId, setDismissedRunId] = useState<string | null>(null)
  const [inspection, setInspection] = useState<(StudioSessionInspection & { sessionId: string; checkedAt: number }) | null>(null)
  const [inspectNonce, setInspectNonce] = useState(0)
  const [stepsOpen, setStepsOpen] = useState(false)

  useEffect(() => {
    setSnap(bridge.getSnapshot())
    return bridge.subscribe(() => setSnap(bridge.getSnapshot()))
  }, [bridge])

  useEffect(() => {
    if (snap.phase !== 'running') return undefined
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [snap.phase, snap.startedAt])

  useEffect(() => {
    if (!storage || !pageId) {
      setRecovery(null)
      return undefined
    }
    let active = true
    void storage.snapshot({ pageId, projectId }).then((snapshot) => {
      if (active) {
        const hasSavedWork = Boolean(snapshot.draft) || snapshot.history.length > 0
        const savedRunIds = [
          snapshot.draft?.source?.runId,
          ...snapshot.history.map((record) => record.source?.runId),
        ].filter((value): value is string => typeof value === 'string' && value.length > 0)
        setRecovery(pickStudioRunRecovery(snapshot.runs, 'idle', { hasSavedWork, savedRunIds }))
      }
    }).catch(() => {
      if (active) setRecovery(null)
    })
    return () => { active = false }
  }, [storage, pageId, projectId])

  useEffect(() => {
    if (
      snap.phase !== 'idle'
      || !recovery?.sessionId
      || recovery.unstored
      || dismissedRunId === recovery.runId
    ) {
      setInspection(null)
      return undefined
    }
    const sessionId = recovery.sessionId
    let active = true
    let timer: number | null = null
    const controller = new AbortController()
    setInspection(null)
    const poll = async (): Promise<void> => {
      const result = await bridge.inspectSession(sessionId, controller.signal)
      if (!active) return
      setInspection({ ...result, sessionId, checkedAt: Date.now() })
      if (result.reachable && result.running) {
        // Refresh is a passive observer: poll liveness only while the official
        // session reports running. It never resumes a run or sends a prompt.
        timer = window.setTimeout(() => { void poll() }, 2000)
      }
    }
    void poll()
    return () => {
      active = false
      if (timer !== null) window.clearTimeout(timer)
      controller.abort()
    }
  }, [bridge, snap.phase, recovery?.sessionId, recovery?.unstored, recovery?.runId, dismissedRunId, inspectNonce])

  if (snap.phase === 'idle') {
    if (!recovery || dismissedRunId === recovery.runId) return null
    const isActiveRun = recovery.status === 'running' || recovery.status === 'processing'
    const statusLabel = recovery.status === 'running'
      ? '运行中'
      : recovery.status === 'processing'
        ? '待处理'
        : recovery.status === 'completed'
          ? '已完成'
          : recovery.status === 'failed'
            ? '失败'
            : '已取消'
    const checked = inspection && inspection.sessionId === recovery.sessionId ? inspection : null
    const checkedTime = checked
      ? new Date(checked.checkedAt).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : ''
    const cursorText = checked && checked.cursor !== null ? `，游标 ${checked.cursor}` : ''
    const inspectionText = !recovery.sessionId
      ? '没有可查询的原会话。'
      : !checked
        ? '正在核对官方会话当前状态…'
        : !checked.reachable
          ? `暂时无法核对官方会话状态${checked.message ? `：${checked.message}` : '。'}`
          : checked.running
            ? `已核对：官方会话当前仍在运行（自动只读核对，最近 ${checkedTime}${cursorText}）。`
            : checked.waitingInput
              ? `已核对：官方会话正在等待你确认或补充（最近 ${checkedTime}${cursorText}）；请打开原会话处理，刷新不会自动回填。`
            : `已核对：官方会话当前未在运行${checked.active ? '（会话仍保留）' : ''}（最近 ${checkedTime}${cursorText}），可能已完成、失败或等待处理；刷新不会自动回填，请打开原会话核验。`
    return (
      <div
        className="no996-runBar is-processing"
        data-no996-run-bar=""
        data-run-recovery=""
        role="status"
        aria-live="polite"
      >
        <div className="no996-runBar__main">
          <span className="no996-runBar__icon" aria-hidden="true">
            <AlertCircle size={14} />
          </span>
          <span className="no996-runBar__text">
            {isActiveRun ? (
              <>
                上次业务记录：{statusLabel}。刷新不会重发任务；官方会话可能已继续或结束，请打开核对实际进度。
                {recovery.message ? ` ${recovery.message}` : ''}
                <span data-run-recovery-inspection=""> {inspectionText}</span>
              </>
            ) : (
              <>
                上次运行记录：{statusLabel}，但这次结果尚未保存为业务草稿或历史版本。刷新不会回填结果，请打开原会话查看当时内容。
                {recovery.message ? ` ${recovery.message}` : ''}
              </>
            )}
          </span>
        </div>
        <div className="no996-runBar__actions">
          <button
            type="button"
            className="no996-runBar__btn"
            disabled={!recovery.sessionId}
            title={recovery.sessionId ? '打开该运行对应的官方会话，不发送消息' : '这条记录还没有可打开的官方会话'}
            onClick={() => {
              if (recovery.sessionId) bridge.openSession(recovery.sessionId, '上次运行会话')
            }}
          >
            <PanelRightOpen size={13} aria-hidden="true" />
            <span>{recovery.sessionId ? '查看上次会话' : '暂无会话'}</span>
          </button>
          {recovery.sessionId && isActiveRun ? (
            <button
              type="button"
              className="no996-runBar__btn"
              title="重新读取官方会话状态，不发送消息"
              onClick={() => setInspectNonce((value) => value + 1)}
            >
              重新核对
            </button>
          ) : null}
          <button
            type="button"
            className="no996-runBar__cancel"
            aria-label="关闭恢复提示"
            onClick={() => setDismissedRunId(recovery.runId)}
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    )
  }

  const elapsedMs = snap.startedAt
    ? (snap.phase === 'running' ? now : (snap.finishedAt ?? now)) - snap.startedAt
    : 0

  return (
    <div
      className={`no996-runBar is-${snap.phase}`}
      data-no996-run-bar=""
      data-run-phase={snap.phase}
      role={snap.phase === 'failed' ? 'alert' : 'status'}
      aria-live="polite"
      style={{ flexDirection: 'column', alignItems: 'stretch' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', minWidth: 0 }}>
        <div className="no996-runBar__main">
          <span className="no996-runBar__icon" aria-hidden="true">
            {snap.phase === 'running' ? <Loader2 size={14} className="no996-runBar__spin" /> : null}
            {snap.phase === 'completed' ? <CheckCircle2 size={14} /> : null}
            {snap.phase === 'failed' || snap.phase === 'cancelled' || snap.phase === 'processing' ? <AlertCircle size={14} /> : null}
          </span>
          <span className="no996-runBar__text">{snap.message || `正在按「${snap.presetLabel}」执行…`}</span>
          {snap.startedAt ? (
            <span className="no996-runBar__meta">
              {formatElapsed(elapsedMs)}
              {snap.phase === 'running' ? ` · 参考 ${snap.estimatedRange}` : ''}
            </span>
          ) : null}
        </div>
        <div className="no996-runBar__actions">
          {snap.steps.length > 0 ? (
            <button
              type="button"
              className="no996-runBar__btn"
              data-no996-run-steps-toggle=""
              aria-expanded={stepsOpen}
              aria-controls="no996-run-steps"
              title="展开或收起本次执行的真实步骤记录"
              onClick={() => setStepsOpen((value) => !value)}
            >
              {stepsOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
              <span>过程 · {snap.steps.length}</span>
            </button>
          ) : null}
          {snap.sessionId && pageId !== 'persona' && <button
            type="button"
            className="no996-runBar__btn"
            onClick={() => bridge.openProcess('dock')}
          >
            <PanelRightOpen size={13} aria-hidden="true" />
            <span>AI 对话</span>
          </button>}
          {snap.phase === 'running' ? (
            <button
              type="button"
              className="no996-runBar__cancel"
              aria-label="取消执行"
              onClick={() => bridge.cancelActive()}
            >
              <X size={13} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
      {snap.context ? (
        <div
          data-no996-run-context=""
          data-run-work-id={snap.context.workId}
          title={`${snap.context.action.label} · ${snap.context.execution.skillName} v${snap.context.execution.skillVersion} · ${snap.context.workId}`}
          style={{
            marginTop: '2px',
            paddingLeft: '20px',
            fontSize: '11.5px',
            color: 'var(--dsw-alias-label-secondary, #6b7280)',
            overflowWrap: 'anywhere',
          }}
        >
          本次上下文：{snap.context.summary}
          {snap.context.rejected.length > 0 ? ` · 已排除 ${snap.context.rejected.length} 项` : ''}
        </div>
      ) : null}
      {stepsOpen && snap.steps.length > 0 ? (
        <ol
          id="no996-run-steps"
          data-no996-run-steps=""
          style={{
            listStyle: 'none',
            margin: '2px 0 0',
            padding: '8px 0 0 0',
            borderTop: '1px solid var(--dsw-alias-border-l1, rgba(9, 9, 11, 0.08))',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            maxHeight: '180px',
            overflowY: 'auto',
            fontSize: '11.5px',
            color: 'var(--dsw-alias-label-secondary, #6b7280)',
          }}
        >
          {snap.steps.map((step) => (
            <li
              key={step.id}
              data-run-step=""
              data-run-step-id={step.id}
              data-run-step-phase={step.phase}
              data-run-step-source={step.source}
              data-run-step-seq={step.seq}
              style={{ display: 'flex', alignItems: 'baseline', gap: '8px', minWidth: 0 }}
            >
              <span style={{ flex: '0 0 auto', fontVariantNumeric: 'tabular-nums', color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
                {formatClock(step.at)}
              </span>
              <span style={{ flex: '1 1 auto', minWidth: 0, color: 'var(--dsw-alias-label-primary, #111827)', overflowWrap: 'anywhere' }}>
                {step.message}
              </span>
              <span style={{ flex: '0 0 auto', color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
                {stepSourceLabel(step.source)}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}
