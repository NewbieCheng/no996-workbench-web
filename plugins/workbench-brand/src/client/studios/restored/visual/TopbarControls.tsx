/**
 * 视觉四页顶栏业务控件：视图切换与各页专属的下拉参数。
 *
 * 受控组件：state 与 update 由页面入口传入，不持有状态、不执行请求。
 */
import { Select } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { StudioViewSwitch, type StudioViewMode } from '../shared/history.tsx'
import {
  DETAIL_STRUCTURES,
  DETAIL_TONE_OPTIONS,
  POSTER_RATIO_OPTIONS,
  POSTER_TEMPLATES,
  PRODUCT_IMAGE_RATIO_OPTIONS,
  PRODUCT_IMAGE_STYLE_OPTIONS,
  REMAKE_RATIO_OPTIONS,
  REMAKE_SCOPE_OPTIONS,
  REMAKE_TONE_OPTIONS,
  type DetailState,
  type PosterRemakeState,
  type PostersState,
  type ProductImagesState,
} from '../../pages/visual-model.ts'

interface TopbarBaseProps<T> {
  readonly view: StudioViewMode
  readonly onViewChange: (view: StudioViewMode) => void
  readonly historyCount: number
  readonly state: T
  readonly update: (updater: (prev: T) => T) => void
}

export function ProductImagesTopbar({
  view, onViewChange, historyCount, state, update,
}: TopbarBaseProps<ProductImagesState>) {
  return (
    <>
      <StudioViewSwitch view={view} onChange={onViewChange} historyCount={historyCount} ariaLabel="产品细节图视图" />
      <Select
        variant="toolbar"
        size="sm"
        value={state.params.ratio}
        options={PRODUCT_IMAGE_RATIO_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        onChange={(v) => update((p) => ({ ...p, params: { ...p.params, ratio: v } }))}
        ariaLabel="图片比例"
      />
      <Select
        variant="toolbar"
        size="sm"
        value={state.params.style}
        options={PRODUCT_IMAGE_STYLE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        onChange={(v) => update((p) => ({ ...p, params: { ...p.params, style: v } }))}
        ariaLabel="画面风格"
      />
    </>
  )
}

export function PostersTopbar({
  view, onViewChange, historyCount, state, update,
}: TopbarBaseProps<PostersState>) {
  return (
    <>
      <StudioViewSwitch view={view} onChange={onViewChange} historyCount={historyCount} ariaLabel="模板海报视图" />
      <Select
        variant="toolbar"
        size="sm"
        value={state.templateId}
        options={POSTER_TEMPLATES.map((o) => ({ value: o.value, label: o.label }))}
        onChange={(v) => update((p) => ({ ...p, templateId: v }))}
        ariaLabel="海报模板"
      />
      <Select
        variant="toolbar"
        size="sm"
        value={state.params.ratio}
        options={POSTER_RATIO_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        onChange={(v) => update((p) => ({ ...p, params: { ...p.params, ratio: v } }))}
        ariaLabel="海报比例"
      />
    </>
  )
}

export function PosterRemakeTopbar({
  view, onViewChange, historyCount, state, update,
}: TopbarBaseProps<PosterRemakeState>) {
  return (
    <>
      <StudioViewSwitch view={view} onChange={onViewChange} historyCount={historyCount} ariaLabel="海报复刻视图" />
      <Select
        variant="toolbar"
        size="sm"
        value={state.params.scope}
        options={REMAKE_SCOPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        onChange={(v) => update((p) => ({ ...p, params: { ...p.params, scope: v } }))}
        ariaLabel="替换范围"
      />
      <Select
        variant="toolbar"
        size="sm"
        value={state.params.ratio}
        options={REMAKE_RATIO_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        onChange={(v) => update((p) => ({ ...p, params: { ...p.params, ratio: v } }))}
        ariaLabel="比例"
      />
      <Select
        variant="toolbar"
        size="sm"
        value={state.params.tone}
        options={REMAKE_TONE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        onChange={(v) => update((p) => ({ ...p, params: { ...p.params, tone: v } }))}
        ariaLabel="色调"
      />
    </>
  )
}

export function DetailTopbar({
  view, onViewChange, historyCount, state, update, onStructureChange,
}: TopbarBaseProps<DetailState> & { readonly onStructureChange: (structureId: string) => void }) {
  return (
    <>
      <StudioViewSwitch view={view} onChange={onViewChange} historyCount={historyCount} ariaLabel="电商详情页视图" />
      <Select
        variant="toolbar"
        size="sm"
        value={state.structureId}
        options={DETAIL_STRUCTURES.map((o) => ({ value: o.value, label: o.label }))}
        onChange={onStructureChange}
        ariaLabel="详情结构"
      />
      <Select
        variant="toolbar"
        size="sm"
        value={state.params.tone}
        options={DETAIL_TONE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        onChange={(v) => update((p) => ({ ...p, params: { ...p.params, tone: v } }))}
        ariaLabel="语气风格"
      />
    </>
  )
}
