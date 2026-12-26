/**
 * 视觉四页左栏受控外壳：草稿保存告警、业务字段插槽、提示、动作条与交接说明。
 *
 * 不持有状态、不请求、不读写存储；字段内容由各页通过 children 传入。
 */
import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '../../../../../../../shared/workbench-ui/client/ui.tsx'

export interface VisualLeftPaneProps {
  readonly persistError: string
  readonly notice: string
  readonly handoffState: 'idle' | 'sending' | 'done' | 'error'
  readonly running: boolean
  readonly studioReady: boolean
  readonly executionReason: string | undefined
  readonly handoffAvailable: boolean
  readonly targetBusy?: boolean
  readonly onGenerate: () => void
  readonly onCancel: () => void
  readonly onHandoff: () => void
  readonly children: ReactNode
}

export function VisualLeftPane({
  persistError,
  notice,
  handoffState,
  running,
  studioReady,
  executionReason,
  handoffAvailable,
  targetBusy = false,
  onGenerate,
  onCancel,
  onHandoff,
  children,
}: VisualLeftPaneProps) {
  return (
    <div className="rv-pane rv-pane--left">
      <div className="rv-card">
        {persistError ? (
          <p role="alert" className="rv-error">{persistError}</p>
        ) : null}

        {children}

        {notice ? <p className="rv-notice" role="status" aria-live="polite">{notice}</p> : null}

        <div className="rv-actions">
          <Button
            type="button"
            variant="primary"
            disabled={running || !studioReady}
            title={
              !studioReady
                ? (executionReason || '当前宿主未提供 AI 执行入口')
                : running
                  ? '任务执行中，可先取消'
                  : undefined
            }
            onClick={onGenerate}
            icon={<Sparkles size={14} aria-hidden="true" />}
          >
            {running ? '执行中…' : !studioReady ? 'AI 执行未就绪' : '生成文字方案'}
          </Button>
          {running ? (
            <Button type="button" variant="secondary" onClick={onCancel}>取消执行</Button>
          ) : null}
          {handoffAvailable ? (
            <Button
              type="button"
              variant="secondary"
              disabled={running || handoffState === 'sending' || targetBusy}
              onClick={onHandoff}
            >
              {handoffState === 'sending' ? '正在带入 AI 对话…' : targetBusy ? '正在带入…' : '仅带到 AI 对话'}
            </Button>
          ) : null}
        </div>
        {!studioReady ? (
          <p className="rv-notice">{executionReason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'}</p>
        ) : null}
        {handoffState !== 'idle' ? (
          <p
            className="rv-notice"
            role={handoffState === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {handoffState === 'sending'
              ? '正在打开官方 AI 对话并带入需求草稿…'
              : handoffState === 'done'
                ? '已把需求草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                : '未能带入 AI 对话，已填写的需求与草稿仍保留，可稍后重试。'}
          </p>
        ) : null}
      </div>
    </div>
  )
}
