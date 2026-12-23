/**
 * 受控提示条：只按传入的 notice / 执行状态展示，不写入或清除任何状态。
 */
import type { NoticeTone } from '../types.ts'

export interface NoticeBarProps {
  readonly notice: { readonly tone: NoticeTone; readonly text: string } | null
}

export function NoticeBar({ notice }: NoticeBarProps) {
  if (!notice) return null
  return (
    <p
      className={`slr-notice slr-notice--${notice.tone}`}
      role={notice.tone === 'error' || notice.tone === 'warning' ? 'alert' : 'status'}
    >
      {notice.text}
    </p>
  )
}

export type ScriptRunState = 'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'

export interface RunNoticeProps {
  readonly runState: ScriptRunState
  readonly message: string
}

export function RunNotice({ runState, message }: RunNoticeProps) {
  if (runState === 'idle' || !message) return null
  return (
    <p
      className={`slr-notice slr-notice--${runState === 'done' ? 'ok' : runState === 'error' ? 'error' : runState === 'pending' ? 'warning' : 'info'}`}
      role={runState === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      {message}
    </p>
  )
}
