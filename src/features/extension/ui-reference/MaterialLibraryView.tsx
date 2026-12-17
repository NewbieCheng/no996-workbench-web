import { useState } from 'react'
import type { Dispatch } from 'react'
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  FolderArchive,
  Grid,
  Image as ImageIcon,
  Layers,
  MoreHorizontal,
  Play,
  RotateCcw,
  Search,
  Settings,
  Trash2,
} from 'lucide-react'
import { createPreviewNotice } from '../../../local/ui-reference/index.ts'
import type { UiPreviewNotice } from '../../../local/ui-reference/index.ts'
import ExtensionConfirmDialog from './ConfirmDialog.tsx'
import {
  EXT_IMPORT_PAGE_SIZE,
  PLATFORM_FILTER_OPTIONS,
  PLATFORM_META,
} from './fixtures.ts'
import {
  filterMaterials,
  getMaterialById,
  groupMaterialsByDate,
  groupMaterialsByTask,
  isVideoMaterial,
  mediaCountLabel,
  platformBadgeClass,
} from './model.ts'
import MaterialDetailView from './MaterialDetailView.tsx'
import type {
  ExtensionAction,
  ExtensionReferenceState,
  MaterialViewMode,
  SavedMaterial,
} from './types.ts'

export interface MaterialLibraryViewProps {
  state: ExtensionReferenceState
  dispatch: Dispatch<ExtensionAction>
  onNotice?: (notice: UiPreviewNotice) => void
}

interface PendingConfirm {
  title: string
  message: string
  confirmLabel: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
}

const VIEW_MODE_OPTIONS: readonly { value: MaterialViewMode; label: string }[] = [
  { value: 'task', label: '按任务' },
  { value: 'date', label: '按日期' },
  { value: 'flat', label: '平铺' },
]

function viewModeIcon(mode: MaterialViewMode) {
  if (mode === 'task') return <Layers size={12} aria-hidden="true" />
  if (mode === 'date') return <Calendar size={12} aria-hidden="true" />
  return <Grid size={12} aria-hidden="true" />
}

function MaterialCardGrid({
  materials,
  selectedIds,
  dispatch,
}: {
  materials: readonly SavedMaterial[]
  selectedIds: readonly string[]
  dispatch: Dispatch<ExtensionAction>
}) {
  return (
    <ul className="extref-grid">
      {materials.map((material, index) => {
        const selected = selectedIds.includes(material.id)
        const cover = material.media.covers[0] ?? material.media.images[0]
        const platform = PLATFORM_META[material.platformId]
        return (
          <li
            key={material.id}
            className={`extref-item${selected ? ' is-selected' : ''}`}
            style={{ animationDelay: `${Math.min(index, 8) * 24}ms` }}
          >
            <div className={`extref-item__cover extref-item__cover--${material.platformId}`}>
              {cover ? (
                <img
                  className="extref-item__img"
                  src={cover}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              ) : null}
              <div className="extref-item__shade" aria-hidden="true" />
              {isVideoMaterial(material) ? (
                <span className="extref-item__play" aria-hidden="true">
                  <Play size={18} fill="currentColor" />
                </span>
              ) : null}
              <label className="extref-item__check">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => dispatch({ type: 'toggle-material-selection', id: material.id })}
                  aria-label={`选择素材：${material.title}`}
                />
              </label>
              <span
                className={`extref-platform-badge extref-item__badge ${platformBadgeClass(material.platformId)}`}
                title={platform.label}
                aria-hidden="true"
              >
                {platform.badge}
              </span>
              <button
                type="button"
                className="extref-item__open"
                aria-label={`打开素材详情：${material.title}`}
                onClick={() => dispatch({ type: 'open-material-detail', id: material.id })}
              >
                <span className="extref-item__cover-title">{material.title}</span>
              </button>
            </div>
            <button
              type="button"
              className="extref-item__caption"
              onClick={() => dispatch({ type: 'open-material-detail', id: material.id })}
            >
              <span className="extref-item__caption-title">{material.title}</span>
              <span className="extref-item__caption-meta">
                {platform.label} · {mediaCountLabel(material)}
                {material.author ? ` · ${material.author}` : ''}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default function MaterialLibraryView({ state, dispatch, onNotice }: MaterialLibraryViewProps) {
  const [menu, setMenu] = useState<'more' | 'settings' | null>(null)
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null)

  const detailMaterial = state.detailId ? getMaterialById(state.materials, state.detailId) : undefined
  if (detailMaterial) {
    return <MaterialDetailView material={detailMaterial} materials={state.materials} dispatch={dispatch} onNotice={onNotice} />
  }

  const filtered = filterMaterials(state.materials, state.materialPlatform, state.materialSearch)
  const selectedExisting = state.materials.filter((material) => state.selectedMaterialIds.includes(material.id))
  const hasMaterials = state.materials.length > 0

  function preview(label: string, target?: string, effect?: string) {
    onNotice?.(createPreviewNotice(label, { target, effect }))
  }

  function requestClearAll() {
    setMenu(null)
    setConfirm({
      title: '清空素材库示例？',
      message: `确定清空当前页面示例素材库？${state.materials.length} 条示例素材将从本页内存移除，不会改动真实数据；之后可用“恢复示例素材”重新载入。`,
      confirmLabel: '清空示例素材',
      tone: 'danger',
      onConfirm: () => dispatch({ type: 'clear-all-materials' }),
    })
  }

  function requestDeleteSelected() {
    const ids = selectedExisting.map((material) => material.id)
    if (ids.length === 0) return
    setMenu(null)
    setConfirm({
      title: `删除选中的 ${ids.length} 条示例素材？`,
      message: '仅从当前页面的示例素材库中移除所选条目，不会删除任何真实数据或本地文件。',
      confirmLabel: `删除 ${ids.length} 条示例素材`,
      tone: 'danger',
      onConfirm: () => dispatch({ type: 'delete-materials', ids }),
    })
  }

  function requestDeleteGroup(groupTitle: string, ids: string[]) {
    setConfirm({
      title: '删除该任务示例素材？',
      message: `确定删除任务「${groupTitle}」下的 ${ids.length} 条示例素材？仅影响本页内存示例，历史记录会标记为素材已清空。`,
      confirmLabel: '删除该任务',
      tone: 'danger',
      onConfirm: () => dispatch({ type: 'delete-materials', ids }),
    })
  }

  function requestClearFallbacks() {
    setMenu(null)
    setConfirm({
      title: '清除图片缓存示例？',
      message: '确定清除所有素材的本地图片缓存示例？素材正文、标签与示例缩略图会保留，仅展示操作反馈，不重写任何本地文件。',
      confirmLabel: '清除缓存示例',
      tone: 'primary',
      onConfirm: () => preview('清除图片缓存', '全部示例素材', '仅展示操作反馈，未删除或重写任何本地图片与缓存。'),
    })
  }

  function togglePersistImages() {
    const next = !state.persistImages
    dispatch({ type: 'set-persist-images', value: next })
    preview(
      '保存图片到本机',
      '示例开关',
      next
        ? '已开启示例开关，仅影响本页展示，不写入浏览器存储或保存任何真实图片。'
        : '已关闭示例开关，不改动任何本地图片或存储。',
    )
  }

  function renderTaskGroups() {
    const groups = groupMaterialsByTask(filtered)
    return (
      <div className="extref-groups">
        {groups.map((group) => {
          const collapsed = state.collapsedGroups.includes(group.batchId)
          const ids = group.items.map((item) => item.id)
          const allSelected = ids.length > 0 && ids.every((id) => state.selectedMaterialIds.includes(id))
          const focused = state.focusedBatchId === group.batchId
          return (
            <section
              key={group.batchId}
              className={`extref-group${focused ? ' is-focused' : ''}`}
              data-testid={`material-group-${group.batchId}`}
            >
              <div className="extref-group__head">
                <button
                  type="button"
                  className="extref-group__toggle"
                  aria-expanded={!collapsed}
                  onClick={() => dispatch({ type: 'toggle-group-collapsed', groupId: group.batchId })}
                >
                  {collapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                  <span className="extref-group__copy">
                    <span className="extref-group__title-row">
                      <Layers size={14} className="extref-group__icon" />
                      <strong>{group.batchTitle}</strong>
                      <span className="extref-soft-badge extref-soft-badge--primary">
                        {group.items.length} 篇
                      </span>
                      {focused ? <span className="extref-soft-badge">本次采集</span> : null}
                      {group.captureKeyword ? (
                        <span className="extref-soft-badge extref-group__keyword">
                          关键词: {group.captureKeyword}
                        </span>
                      ) : null}
                    </span>
                    <span className="extref-group__time">
                      采集时间：{group.batchTimeLabel}
                      {group.captureType === 'plugin_import' ? ' · 来自“从插件导入”示例' : ''}
                    </span>
                  </span>
                </button>
                <div className="extref-group__actions">
                  <button
                    type="button"
                    className="extref-text-btn"
                    onClick={() => dispatch({ type: 'set-group-selection', ids, selected: !allSelected })}
                  >
                    {allSelected ? '取消全选本组' : '全选本组'}
                  </button>
                  <button
                    type="button"
                    className="extref-text-btn extref-text-btn--danger"
                    onClick={() => requestDeleteGroup(group.batchTitle, ids)}
                  >
                    删除该任务
                  </button>
                </div>
              </div>
              {!collapsed ? (
                <div className="extref-group__body">
                  <MaterialCardGrid
                    materials={group.items}
                    selectedIds={state.selectedMaterialIds}
                    dispatch={dispatch}
                  />
                </div>
              ) : null}
            </section>
          )
        })}
      </div>
    )
  }

  function renderDateGroups() {
    const groups = groupMaterialsByDate(filtered)
    return (
      <div className="extref-groups">
        {groups.map((group) => {
          const collapsed = state.collapsedGroups.includes(group.dateKey)
          const ids = group.items.map((item) => item.id)
          const allSelected = ids.length > 0 && ids.every((id) => state.selectedMaterialIds.includes(id))
          return (
            <section key={group.dateKey} className="extref-group">
              <div className="extref-group__head">
                <button
                  type="button"
                  className="extref-group__toggle"
                  aria-expanded={!collapsed}
                  onClick={() => dispatch({ type: 'toggle-group-collapsed', groupId: group.dateKey })}
                >
                  {collapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                  <span className="extref-group__copy">
                    <span className="extref-group__title-row">
                      <Calendar size={14} className="extref-group__icon" />
                      <strong>{group.dateLabel}</strong>
                      <span className="extref-soft-badge">共 {group.items.length} 篇</span>
                    </span>
                    <span className="extref-group__time">按采集日期归档（示例日期）</span>
                  </span>
                </button>
                <div className="extref-group__actions">
                  <button
                    type="button"
                    className="extref-text-btn"
                    onClick={() => dispatch({ type: 'set-group-selection', ids, selected: !allSelected })}
                  >
                    {allSelected ? '取消全选本组' : '全选本组'}
                  </button>
                </div>
              </div>
              {!collapsed ? (
                <div className="extref-group__body">
                  <MaterialCardGrid
                    materials={group.items}
                    selectedIds={state.selectedMaterialIds}
                    dispatch={dispatch}
                  />
                </div>
              ) : null}
            </section>
          )
        })}
      </div>
    )
  }

  return (
    <div className="extref-library" data-testid="extension-material-library">
      <div className="extref-card extref-material-toolbar">
        <div className="extref-material-toolbar__left">
          <span className="extref-select-wrap extref-select-wrap--toolbar">
            <select
              className="extref-select extref-select--toolbar"
              aria-label="按平台筛选素材"
              value={state.materialPlatform}
              onChange={(event) =>
                dispatch({
                  type: 'set-material-platform',
                  platform: event.target.value as ExtensionReferenceState['materialPlatform'],
                })
              }
            >
              {PLATFORM_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </span>

          <span className="extref-toolbar-divider" aria-hidden="true" />

          <div className="extref-view-switch" role="group" aria-label="素材库分组视图">
            {VIEW_MODE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`extref-view-switch__btn${state.materialView === option.value ? ' is-active' : ''}`}
                aria-pressed={state.materialView === option.value}
                onClick={() => dispatch({ type: 'set-material-view', view: option.value })}
              >
                {viewModeIcon(option.value)} {option.label}
              </button>
            ))}
          </div>

          {selectedExisting.length > 0 ? (
            <div className="extref-selection-bar" role="status">
              <span>已选 {selectedExisting.length} 条</span>
              <button
                type="button"
                className="extref-btn extref-btn--danger-outline extref-btn--xs"
                onClick={requestDeleteSelected}
              >
                <Trash2 size={12} /> 删除选中 ({selectedExisting.length})
              </button>
              <button
                type="button"
                className="extref-text-btn"
                onClick={() => dispatch({ type: 'clear-material-selection' })}
              >
                取消选择
              </button>
            </div>
          ) : null}
        </div>

        <div className="extref-material-toolbar__right">
          <div className="extref-search-box">
            <Search size={13} aria-hidden="true" />
            <input
              type="search"
              className="extref-input extref-input--sm"
              aria-label="搜索素材标题、正文、作者或标签"
              placeholder="搜索标题、正文、作者..."
              value={state.materialSearch}
              onChange={(event) => dispatch({ type: 'set-material-search', search: event.target.value })}
            />
          </div>

          <div className="extref-menu-wrap">
            <button
              type="button"
              className="extref-icon-btn extref-icon-btn--bordered"
              aria-label="更多管理选项"
              title="更多管理选项"
              aria-haspopup="menu"
              aria-expanded={menu === 'more'}
              onClick={() => setMenu((current) => (current === 'more' ? null : 'more'))}
            >
              <MoreHorizontal size={15} />
            </button>
            {menu === 'more' ? (
              <div className="extref-menu extref-menu--narrow" role="menu" aria-label="更多管理选项">
                <button
                  type="button"
                  role="menuitem"
                  className="extref-menu__item extref-menu__item--danger"
                  disabled={!hasMaterials}
                  onClick={requestClearAll}
                >
                  <Trash2 size={13} /> 清空素材库
                </button>
              </div>
            ) : null}
          </div>

          <div className="extref-menu-wrap">
            <button
              type="button"
              className="extref-icon-btn extref-icon-btn--bordered"
              aria-label="素材库设置"
              title="素材库设置"
              aria-haspopup="dialog"
              aria-expanded={menu === 'settings'}
              onClick={() => setMenu((current) => (current === 'settings' ? null : 'settings'))}
            >
              <Settings size={15} />
            </button>
            {menu === 'settings' ? (
              <div className="extref-menu extref-menu--settings" role="dialog" aria-label="素材库设置">
                <div className="extref-switch-row">
                  <span className="extref-switch-row__copy">
                    <strong>保存图片到本机</strong>
                    <small>占用存储空间，提供离线预览（示例）</small>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.persistImages}
                    aria-label="保存图片到本机（示例开关）"
                    className={`extref-switch${state.persistImages ? ' is-on' : ''}`}
                    onClick={togglePersistImages}
                  >
                    <span />
                  </button>
                </div>
                <div className="extref-menu__sep" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  className="extref-menu__item extref-menu__item--stack"
                  disabled={!hasMaterials}
                  onClick={requestClearFallbacks}
                >
                  <ImageIcon size={14} />
                  <span>
                    <strong>清除图片缓存</strong>
                    <small>保留素材正文，重置本地缩略图（示例）</small>
                  </span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <p className="extref-library__note">
        示例素材库 · 共 {state.materials.length} 条，当前筛选显示 {filtered.length} 条；所有勾选、删除、清空与导入仅改变当前页面内存状态。
        {' '}候选项每页 {EXT_IMPORT_PAGE_SIZE} 条。
      </p>

      {filtered.length === 0 ? (
        <div className="extref-empty" data-testid="material-empty-state">
          <span className="extref-empty__icon">
            <FolderArchive size={36} />
          </span>
          <h3>{hasMaterials ? '暂无匹配的本机素材' : '素材库为空（示例）'}</h3>
          <p>
            {hasMaterials
              ? '没有找到符合当前筛选条件的素材，请尝试清空筛选或搜索关键词。'
              : '示例素材已全部移除。可以恢复示例素材，或使用“从插件导入”把候选素材加入本页素材库。'}
          </p>
          <div className="extref-empty__actions">
            {hasMaterials ? (
              <button
                type="button"
                className="extref-btn extref-btn--primary extref-btn--sm"
                onClick={() => dispatch({ type: 'clear-material-filters' })}
              >
                清空筛选
              </button>
            ) : (
              <button
                type="button"
                className="extref-btn extref-btn--primary extref-btn--sm"
                onClick={() => {
                  dispatch({ type: 'restore-sample-materials' })
                  preview('恢复示例素材', '初始 9 条虚构素材', '示例素材已重新载入当前页面，不读取任何真实存储。')
                }}
              >
                <RotateCcw size={14} /> 恢复示例素材
              </button>
            )}
            <button
              type="button"
              className="extref-btn extref-btn--outline extref-btn--sm"
              onClick={() => dispatch({ type: 'set-tab', tab: 'capture' })}
            >
              前往爆款采集
            </button>
          </div>
        </div>
      ) : state.materialView === 'task' ? (
        renderTaskGroups()
      ) : state.materialView === 'date' ? (
        renderDateGroups()
      ) : (
        <div className="extref-card extref-card--grid">
          <MaterialCardGrid materials={filtered} selectedIds={state.selectedMaterialIds} dispatch={dispatch} />
        </div>
      )}

      {confirm ? (
        <ExtensionConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          tone={confirm.tone}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const run = confirm.onConfirm
            setConfirm(null)
            run()
          }}
        />
      ) : null}
    </div>
  )
}
