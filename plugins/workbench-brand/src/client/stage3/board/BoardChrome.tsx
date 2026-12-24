import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { ToolIcon } from './icons.tsx'

export function BoardEmpty({ loading }: { readonly loading: boolean }) {
  return (
    <div className="no996-s3-plane__empty" data-stage3-plane-empty="">
      <strong>{loading ? '正在读取成员…' : '尚未连接团队'}</strong>
      {loading ? null : <p>在工作群开始协作后，这里会显示成员和任务依赖。</p>}
    </div>
  )
}

export interface BoardToolbarProps {
  readonly scale: number
  readonly freeMode: boolean
  readonly hasMoves: boolean
  readonly onZoomOut: () => void
  readonly onZoomIn: () => void
  readonly onFit: () => void
  readonly onToggleFree: () => void
  readonly onReset: () => void
}

export function BoardToolbar({
  scale,
  freeMode,
  hasMoves,
  onZoomOut,
  onZoomIn,
  onFit,
  onToggleFree,
  onReset,
}: BoardToolbarProps) {
  return (
    <div className="no996-s3-plane__tools" data-stage3-plane-tools="" role="toolbar" aria-label="画布工具">
      <Pressable className="no996-s3-toolBtn" data-stage3-zoom-out="" aria-label="缩小画布" title="缩小画布" onClick={onZoomOut}>
        <ToolIcon name="minus" />
      </Pressable>
      <span className="no996-s3-plane__zoom" aria-live="off" data-stage3-zoom-label="">{Math.round(scale * 100)}%</span>
      <Pressable className="no996-s3-toolBtn" data-stage3-zoom-in="" aria-label="放大画布" title="放大画布" onClick={onZoomIn}>
        <ToolIcon name="plus" />
      </Pressable>
      <span className="no996-s3-plane__toolSep" aria-hidden="true" />
      <Pressable className="no996-s3-toolBtn" data-stage3-zoom-fit="" aria-label="适应画布" title="适应画布" onClick={onFit}>
        <ToolIcon name="fit" /><span className="no996-s3-toolBtn__label">适应</span>
      </Pressable>
      <Pressable
        className="no996-s3-toolBtn"
        data-stage3-free-toggle=""
        aria-label="自由移动岗位节点"
        aria-pressed={freeMode}
        title={freeMode ? '拖动节点调整布局' : '自由移动岗位节点'}
        onClick={onToggleFree}
      >
        <ToolIcon name={freeMode ? 'move' : 'lock'} /><span className="no996-s3-toolBtn__label">移动</span>
      </Pressable>
      {hasMoves || freeMode ? (
        <Pressable className="no996-s3-toolBtn" data-stage3-layout-reset="" aria-label="恢复默认布局" title="恢复默认布局" onClick={onReset}>
          <ToolIcon name="reset" /><span className="no996-s3-toolBtn__label">复位</span>
        </Pressable>
      ) : null}
    </div>
  )
}

export function BoardStaticNotice() {
  return <span className="no996-s3-srOnly" data-stage3-plane-static="">已按减少动态效果静态显示</span>
}
