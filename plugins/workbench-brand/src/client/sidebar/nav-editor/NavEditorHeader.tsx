/**
 * Controlled NavEditor header: title, unsaved marker, scope explanation,
 * visible count summary and modal close button.
 */
import { Eye, PanelLeft, X } from 'lucide-react'
import { IconButton } from '../../../../../../shared/workbench-ui/client/ui.tsx'

export interface NavEditorHeaderProps {
  readonly mode: 'modal' | 'embedded'
  readonly headingId: string
  readonly dirty: boolean
  readonly visibleCount: number
  readonly onClose: () => void
}

export function NavEditorHeader({ mode, headingId, dirty, visibleCount, onClose }: NavEditorHeaderProps) {
  return (
    <header className="no996-nav-editor__head">
      <div className="no996-nav-editor__headMain">
        <span className="no996-nav-editor__mark" aria-hidden="true">
          <PanelLeft size={19} strokeWidth={1.8} />
        </span>
        <div className="no996-nav-editor__headText">
          <div className="no996-nav-editor__titleRow">
            <h2 id={headingId} className="no996-nav-editor__title">自定义侧栏</h2>
            {dirty ? <span className="no996-nav-editor__dirty" data-no996-nav-dirty="">未保存</span> : null}
          </div>
          <p className="no996-nav-editor__lead">
            调整左侧业务入口的显隐、顺序与分组。这里只管理已装配的业务入口；原生对话、插件管理、自动化、设置与相邻插件入口保持可达。隐藏入口不会停用插件或删除项目。
          </p>
        </div>
      </div>
      <div className="no996-nav-editor__headMeta">
        <span className="no996-nav-editor__summary" title="当前会出现在左侧栏的业务入口">
          <Eye size={14} strokeWidth={1.85} aria-hidden="true" />
          <span><strong>{visibleCount}</strong> 项显示中</span>
        </span>
        {mode === 'modal' ? (
          <IconButton
            label="关闭自定义侧栏"
            icon={<X size={16} strokeWidth={1.9} aria-hidden="true" />}
            className="no996-nav-editor__closeBtn"
            title="关闭"
            data-no996-nav-close=""
            onClick={onClose}
          />
        ) : null}
      </div>
    </header>
  )
}
