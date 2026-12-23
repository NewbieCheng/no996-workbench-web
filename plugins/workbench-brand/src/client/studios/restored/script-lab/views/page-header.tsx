/**
 * 顶栏视图页签：创作 / 历史的受控切换控件。
 *
 * 共享顶栏外壳（RestoredHeader / RestoredSelect / RestoredTopbarBind）仍由页面入口
 * 组合，既有源码契约要求入口保留这些共享控件。
 */
import type { PageView } from '../types.ts'

export interface ScriptViewTabsProps {
  readonly view: PageView
  readonly onViewChange: (next: PageView) => void
}

export function ScriptViewTabs({ view, onViewChange }: ScriptViewTabsProps) {
  return (
    <div className="slr-tabs no996-topbarSeg" role="tablist" aria-label="页面视图">
      <button
        type="button"
        role="tab"
        className="slr-tab"
        aria-selected={view === 'work'}
        onClick={() => onViewChange('work')}
      >
        创作
      </button>
      <button
        type="button"
        role="tab"
        className="slr-tab"
        aria-selected={view === 'history'}
        onClick={() => onViewChange('history')}
      >
        历史
      </button>
    </div>
  )
}
