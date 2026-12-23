import { CheckSquare, Maximize2, PanelRight, Send } from 'lucide-react'
import type { Stage3Role } from '../api.ts'

export interface GroupWorkHeaderProps {
  readonly headerTitle: string
  readonly headerSubtitle?: string
  readonly taskCount: number
  readonly dispatchBusy: boolean
  readonly onOpenDispatch?: (trigger?: HTMLElement | null) => void
  readonly drawerOpen: boolean
  readonly onToggleDrawer: () => void
  readonly onOpenSide: () => void
  readonly onOpenFloat: () => void
  readonly recipientKind: 'member' | 'lead' | 'none'
  readonly activeContinuable: boolean
  readonly activeRole: Stage3Role | null
  readonly boundSessionId: string
  readonly activeUnavailable: boolean
  readonly activeUnavailableText: string
}

export function GroupWorkHeader({
  headerTitle,
  headerSubtitle,
  taskCount,
  dispatchBusy,
  onOpenDispatch,
  drawerOpen,
  onToggleDrawer,
  onOpenSide,
  onOpenFloat,
  recipientKind,
  activeContinuable,
  activeRole,
  boundSessionId,
  activeUnavailable,
  activeUnavailableText,
}: GroupWorkHeaderProps) {
  return (
    <>
      <header className="no996-s3-wx__head" style={{ flexWrap: 'wrap' }}>
        <div className="no996-s3-wx__headInfo">
          <strong>{headerTitle}</strong>
          <span>{headerSubtitle}</span>
        </div>
        <div className="no996-s3-wx__headActions" style={{ flexWrap: 'wrap', justifyContent: 'flex-end', minWidth: 0, flex: '1 1 auto' }}>
          {onOpenDispatch ? (
            <button
              type="button"
              className="no996-s3-wx__toolBtn"
              data-stage3-dispatch-open="group"
              data-stage3-group-dispatch=""
              disabled={dispatchBusy}
              onClick={(event) => onOpenDispatch(event.currentTarget)}
              title="按当前架构向团队主管派工（先确认再派发，不经过下方官方输入框）"
            >
              <Send size={13} strokeWidth={1.85} aria-hidden="true" />
              <span>按当前架构派工</span>
            </button>
          ) : null}
          <button
            type="button"
            className={`no996-s3-wx__toolBtn${drawerOpen ? ' is-active' : ''}`}
            aria-expanded={drawerOpen}
            onClick={onToggleDrawer}
            title="展开或收起共享任务看板"
          >
            <CheckSquare size={14} strokeWidth={1.85} aria-hidden="true" />
            <span>任务看板 ({taskCount})</span>
          </button>
          <button
            type="button"
            className="no996-s3-wx__toolBtn"
            onClick={onOpenSide}
            title="在右侧协作面板打开"
          >
            <PanelRight size={14} strokeWidth={1.85} aria-hidden="true" />
            <span>侧栏</span>
          </button>
          <button
            type="button"
            className="no996-s3-wx__toolBtn"
            onClick={onOpenFloat}
            title="在悬浮对话窗中打开"
          >
            <Maximize2 size={13} strokeWidth={1.85} aria-hidden="true" />
            <span>浮窗</span>
          </button>
        </div>
      </header>

      <div
        className="no996-s3-wx__recipient"
        data-stage3-group-recipient={recipientKind}
        role="status"
        style={{
          flex: 'none', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px',
          padding: '6px 16px', borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(9, 9, 11, 0.08))',
          background: 'var(--dsw-alias-bg-layer-1, #f9f9fa)',
          fontSize: 11.5, lineHeight: 1.5, color: 'var(--dsw-alias-label-secondary, #5c6268)',
        }}
      >
        {activeContinuable && activeRole ? (
          <span>
            <strong style={{ color: 'var(--dsw-alias-label-primary, #0a0b0d)', fontWeight: 600 }}>将发给：{activeRole.name}</strong>
            （该成员可续聊，消息直接进入其官方专属会话）
          </span>
        ) : boundSessionId ? (
          <>
            <span>
              <strong style={{ color: 'var(--dsw-alias-label-primary, #0a0b0d)', fontWeight: 600 }}>将发给：团队主管</strong>
              （下方官方输入框的消息只发给当前主管；@ 文本不会改派成员）
            </span>
            {activeUnavailable && activeRole ? (
              <span data-stage3-group-unavailable="" style={{ color: '#9c2f1c', fontWeight: 600 }}>
                {activeUnavailableText}；不会发给 {activeRole.name}
              </span>
            ) : null}
          </>
        ) : (
          <span>尚未连接团队主管：请先打开主对话。</span>
        )}
      </div>
    </>
  )
}
