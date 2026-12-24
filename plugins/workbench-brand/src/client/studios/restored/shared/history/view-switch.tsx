/**
 * Controlled `创作 | 历史` view switchers shared by the restored studio pages.
 */
import { Pressable, Select } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioViewMode } from './model.ts'

/** Unified `[ 创作 | 历史 ]` segmented toggle matching `公众号工坊`. */
export function StudioViewSwitch({
  view,
  onChange,
  historyCount = 0,
  ariaLabel = '页面视图',
}: {
  readonly view: StudioViewMode
  readonly onChange: (next: StudioViewMode) => void
  readonly historyCount?: number
  readonly ariaLabel?: string
}) {
  return (
    <div className="no996-topbarSeg" role="tablist" aria-label={ariaLabel} style={{ flex: 'none' }}>
      <Pressable
        role="tab"
        aria-selected={view === 'work'}
        className={view === 'work' ? 'is-active' : ''}
        onClick={() => onChange('work')}
        style={{ whiteSpace: 'nowrap' }}
      >
        创作
      </Pressable>
      <Pressable
        role="tab"
        aria-selected={view === 'history'}
        className={view === 'history' ? 'is-active' : ''}
        onClick={() => onChange('history')}
        style={{ whiteSpace: 'nowrap' }}
      >
        {historyCount > 0 ? `历史 (${historyCount})` : '历史'}
      </Pressable>
    </div>
  )
}

/** Compact topbar fallback dropdown for narrow headers (never truncates). */
export function StudioViewCompactSelect({
  view,
  onChange,
  historyCount = 0,
  ariaLabel = '页面视图',
}: {
  readonly view: StudioViewMode
  readonly onChange: (next: StudioViewMode) => void
  readonly historyCount?: number
  readonly ariaLabel?: string
}) {
  return (
    <Select
      variant="toolbar"
      size="sm"
      className="wb-ui"
      ariaLabel={ariaLabel}
      value={view}
      options={[
        { value: 'work', label: '创作' },
        { value: 'history', label: historyCount > 0 ? `历史 (${historyCount})` : '历史' },
      ]}
      onChange={(value) => onChange(value === 'history' ? 'history' : 'work')}
    />
  )
}
