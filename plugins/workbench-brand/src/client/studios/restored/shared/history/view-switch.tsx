/**
 * Controlled `创作 | 历史` view switchers shared by the restored studio pages.
 */
import { Segmented, Select } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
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
    <Segmented
      appearance="toolbar"
      mode="tabs"
      size="md"
      ariaLabel={ariaLabel}
      value={view}
      options={[
        { value: 'work', label: '创作' },
        { value: 'history', label: historyCount > 0 ? `历史 (${historyCount})` : '历史' },
      ]}
      onChange={(value) => onChange(value as StudioViewMode)}
    />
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
