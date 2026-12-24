import { Sparkles, X } from 'lucide-react'
import { IconButton } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { TitlesChartSvg } from './TitlesChartSvg.tsx'

export function TitlesZoomDialog({ titleId, onClose }: { readonly titleId: string; readonly onClose: () => void }) {
  return (
    <div
      className="tl-zoom"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="tl-zoom__dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="tl-zoom__head">
          <div>
            <h2 className="tl-zoom__title" id={titleId}>
              标题进化图
            </h2>
            <p className="tl-zoom__sub">每个圆点是一条标题。AI 评审修改三轮后，点会往右上角靠，越靠近越好。</p>
          </div>
          <IconButton
            label="关闭放大视图"
            className="tl-iconBtn tl-iconBtn--square"
            autoFocus
            onClick={onClose}
            icon={<X size={16} aria-hidden="true" />}
          />
        </header>
        <div className="tl-chart tl-chart--zoomed">
          <TitlesChartSvg viewWidth={800} viewHeight={480} />
          <div className="tl-chart__empty">
            <span className="tl-chart__emptyBadge">
              <Sparkles size={13} aria-hidden="true" />
              尚无生成结果
            </span>
            <span>暂无可展示的标题变化。</span>
          </div>
        </div>
      </div>
    </div>
  )
}
