/**
 * Controlled status / feedback stack for NavEditor: space loading and error,
 * stored-preference read hints, save failure with retry and success notice.
 */
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react'
import { Button } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { NavReadSource } from '../nav.ts'
import type { NavSpaceStatus } from '../nav-controller.ts'
import { editorReadHint } from './editor-model.ts'

export interface NavEditorStatusProps {
  readonly spaceStatus: NavSpaceStatus
  readonly spaceError: string | null
  readonly readSource: NavReadSource
  readonly saveError: string | null
  readonly notice: string | null
  readonly errorId: string
  readonly noticeId: string
  readonly onRetrySpace: () => void
  readonly onRetrySave: () => void
}

export function NavEditorStatus({
  spaceStatus,
  spaceError,
  readSource,
  saveError,
  notice,
  errorId,
  noticeId,
  onRetrySpace,
  onRetrySave,
}: NavEditorStatusProps) {
  const readHint = editorReadHint(readSource)
  return (
    <>
      {spaceStatus === 'loading' ? (
        <p className="no996-nav-editor__status" role="status" data-no996-nav-space-status="loading">
          <span className="no996-nav-editor__spinner" aria-hidden="true" />
          <span>正在读取当前空间标识…</span>
        </p>
      ) : null}
      {spaceStatus === 'error' && spaceError !== null ? (
        <div className="no996-nav-editor__alert" role="alert" data-no996-nav-space-error="">
          <AlertCircle size={16} strokeWidth={1.85} className="no996-nav-editor__alertIcon" aria-hidden="true" />
          <span className="no996-nav-editor__alertCopy">
            读取当前空间标识失败：{spaceError}。未取得稳定空间 ID 前不会读取或写入其他空间的偏好。
          </span>
          <Button
            variant="outline"
            className="no996-nav-editor__btn no996-nav-editor__btn--small"
            onClick={onRetrySpace}
            icon={<RotateCcw size={13} strokeWidth={1.9} aria-hidden="true" />}
          >
            重试读取空间信息
          </Button>
        </div>
      ) : null}
      {readHint !== null && spaceStatus === 'ready' ? (
        <p className="no996-nav-editor__status no996-nav-editor__status--warn" role="status" data-no996-nav-read-hint="">
          <AlertCircle size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>{readHint}</span>
        </p>
      ) : null}
      {saveError !== null ? (
        <div className="no996-nav-editor__alert" role="alert" id={errorId} data-no996-nav-save-error="">
          <AlertCircle size={16} strokeWidth={1.85} className="no996-nav-editor__alertIcon" aria-hidden="true" />
          <span className="no996-nav-editor__alertCopy">{saveError}。草稿与当前生效布局均已保留。</span>
          <Button
            variant="outline"
            className="no996-nav-editor__btn no996-nav-editor__btn--small"
            onClick={onRetrySave}
            icon={<RotateCcw size={13} strokeWidth={1.9} aria-hidden="true" />}
          >
            重试保存
          </Button>
        </div>
      ) : null}
      {notice !== null ? (
        <p className="no996-nav-editor__notice" role="status" id={noticeId} data-no996-nav-notice="">
          <CheckCircle2 size={14} strokeWidth={1.9} aria-hidden="true" />
          <span>{notice}</span>
        </p>
      ) : null}
    </>
  )
}
