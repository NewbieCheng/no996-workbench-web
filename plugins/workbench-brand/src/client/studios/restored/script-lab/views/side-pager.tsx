/**
 * 侧栏分页器：页码与翻页结果完全由父级传入，组件只发出目标页回调。
 */
import { Icon } from '../icons.tsx'

export interface SidePanelPagerProps {
  readonly page: number
  readonly pageCount: number
  readonly onPageChange: (next: number) => void
  readonly className?: string
}

export function SidePanelPager({ page, pageCount, onPageChange, className }: SidePanelPagerProps) {
  if (pageCount <= 1) return null
  return (
    <div className={className ? `slr-side-pager ${className}` : 'slr-side-pager'}>
      <button
        type="button"
        className="slr-btn slr-btn--sm slr-side-pager__btn"
        disabled={page === 0}
        onClick={() => onPageChange(Math.max(0, page - 1))}
        aria-label="上一页"
      >
        <Icon name="left" size={14} />
        上一页
      </button>
      <span className="slr-side-pager__meta" aria-live="polite">
        {page + 1} / {pageCount}
      </span>
      <button
        type="button"
        className="slr-btn slr-btn--sm slr-side-pager__btn"
        disabled={page >= pageCount - 1}
        onClick={() => onPageChange(Math.min(pageCount - 1, page + 1))}
        aria-label="下一页"
      >
        下一页
        <Icon name="right" size={14} />
      </button>
    </div>
  )
}
