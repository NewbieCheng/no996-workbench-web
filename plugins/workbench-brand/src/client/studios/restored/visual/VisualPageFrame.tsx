/**
 * 视觉四页共享外壳：VisualShell + 视图切换（宽屏 tabs / 窄屏下拉）。
 *
 * 受控组件：只接收顶部状态与业务 leading 控件，不持有状态、不发起请求。
 */
import type { ReactNode } from 'react'
import { StudioViewCompactSelect, type StudioViewMode } from '../shared/history.tsx'
import { VisualShell } from './shell.tsx'

export interface VisualPageFrameProps {
  readonly pageId: 'product-images' | 'posters' | 'poster-remake' | 'detail-page'
  readonly title: string
  readonly view: StudioViewMode
  readonly onViewChange: (view: StudioViewMode) => void
  readonly historyCount: number
  readonly saving: boolean
  readonly connected: boolean
  readonly reason?: string
  readonly onSaveDraft: () => void
  readonly onBack?: () => void
  readonly leading: ReactNode
  readonly children: ReactNode
}

export function VisualPageFrame({
  pageId,
  title,
  view,
  onViewChange,
  historyCount,
  saving,
  connected,
  reason,
  onSaveDraft,
  onBack,
  leading,
  children,
}: VisualPageFrameProps) {
  return (
    <VisualShell
      pageId={pageId}
      title={title}
      connected={connected}
      reason={reason}
      saving={saving}
      onSaveDraft={onSaveDraft}
      onBack={onBack}
      leading={leading}
      compact={
        <StudioViewCompactSelect
          view={view}
          onChange={onViewChange}
          historyCount={historyCount}
          ariaLabel={`${title}视图`}
        />
      }
    >
      {children}
    </VisualShell>
  )
}
