/**
 * Unified execution status bar rendered at the top of every studio page result
 * area. Shows real elapsed wall-clock time, an honest reference duration range,
 * and a one-click trigger to expand the exact official DSH session on the right.
 */
import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, PanelRightOpen, X } from 'lucide-react'
import type { StudioExecutionBridge, StudioRunSnapshot } from './studio-execution-bridge.ts'

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function StudioRunStatusBar({ bridge }: { bridge: StudioExecutionBridge }) {
  const [snap, setSnap] = useState<StudioRunSnapshot>(() => bridge.getSnapshot())
  const [now, setNow] = useState(() => Date.now())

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

  if (snap.phase === 'idle') return null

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
    >
      <div className="no996-runBar__main">
        <span className="no996-runBar__icon" aria-hidden="true">
          {snap.phase === 'running' ? <Loader2 size={14} className="no996-runBar__spin" /> : null}
          {snap.phase === 'completed' ? <CheckCircle2 size={14} /> : null}
          {snap.phase === 'failed' || snap.phase === 'cancelled' ? <AlertCircle size={14} /> : null}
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
        <button
          type="button"
          className="no996-runBar__btn"
          onClick={() => bridge.openProcess('dock')}
        >
          <PanelRightOpen size={13} aria-hidden="true" />
          <span>{snap.phase === 'running' ? '展开执行过程' : '查看右侧过程'}</span>
        </button>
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
  )
}
