/**
 * Pure display mappings for the read-only「工具」overview. All values are
 * derived from whitelisted catalog/overview projections; missing booleans
 * stay unknown and preview-only entries are never relabeled as ready.
 */
import {
  capabilityCounts,
  categoryLabel,
  formatTimestamp,
  triStateLabel,
  type CapabilityCatalogView,
  type CapabilityItemView,
  type SystemOverviewView,
  type SystemPluginView,
} from '../model.ts'

export interface CapabilityCountsView {
  readonly total: number
  readonly ready: number
  readonly needsSetup: number
  readonly previewOnly: number
  readonly other: number
}

export type ToolSectionState = 'loading' | 'ready' | 'partial' | 'error'

export function toolsStateAttr(
  loading: boolean,
  catalog: CapabilityCatalogView | null,
  overview: SystemOverviewView | null,
): string {
  return loading ? 'loading' : catalog && overview ? 'ready' : catalog || overview ? 'partial' : 'error'
}

export function toolsStatusText(
  loading: boolean,
  catalog: CapabilityCatalogView | null,
  overview: SystemOverviewView | null,
): string {
  const state = toolsStateAttr(loading, catalog, overview)
  if (loading) return '正在读取能力目录与系统自述…'
  if (state === 'ready' && catalog && overview) {
    return `已读取能力目录（${capabilityCounts(catalog).total} 项）与系统自述（${overview.plugins.length} 个插件条目）`
  }
  if (state === 'partial') return '只读数据部分读取失败，下方已分别标注；未成功的部分不会用占位内容代替。'
  return '能力目录与系统自述均读取失败，请重试或前往官方插件管理确认插件状态。'
}

export function capabilityCatalogCardState(
  catalog: CapabilityCatalogView | null,
  catalogError: string | null,
): 'ready' | 'error' | 'loading' {
  return catalog ? 'ready' : catalogError ? 'error' : 'loading'
}

export function systemOverviewCardState(
  overview: SystemOverviewView | null,
  overviewError: string | null,
): 'ready' | 'error' | 'loading' {
  return overview ? 'ready' : overviewError ? 'error' : 'loading'
}

export function capabilityTone(availability: string): 'ok' | 'warn' | 'quiet' {
  return availability === 'ready' ? 'ok' : availability === 'needs_setup' ? 'warn' : 'quiet'
}

export function capabilityCountsAttr(counts: CapabilityCountsView | null): string {
  return counts ? `${counts.total}:${counts.ready}:${counts.needsSetup}:${counts.previewOnly}:${counts.other}` : ''
}

export function capabilityCountsText(counts: CapabilityCountsView | null): string {
  return `可用 ${counts?.ready ?? 0} · 待配置 ${counts?.needsSetup ?? 0} · 仅预览（未接线） ${counts?.previewOnly ?? 0} · 未知 ${counts?.other ?? 0}`
}

export function capabilityMeta(item: CapabilityItemView): string {
  return `${categoryLabel(item.category)}${item.slotKey ? ` · 输出槽 ${item.slotKey}` : ''}`
}

export function pluginTone(enabled: boolean | null): 'ok' | 'quiet' | 'warn' {
  return enabled === true ? 'ok' : enabled === false ? 'quiet' : 'warn'
}

export function pluginEnabledTag(plugin: Pick<SystemPluginView, 'enabled'>): string {
  return triStateLabel(plugin.enabled, '自述已启用', '自述已停用')
}

export function pluginEnabledAttr(plugin: Pick<SystemPluginView, 'enabled'>): string {
  return triStateLabel(plugin.enabled, 'true', 'false')
}

export function pluginMeta(plugin: SystemPluginView): string {
  return `${plugin.kind} · ${plugin.version ?? '版本未知'} · 安装：${triStateLabel(plugin.installed, '是', '否')} · 连接：${triStateLabel(plugin.connected, '是', '否')}`
}

export interface OverviewFact {
  readonly key: string
  readonly label: string
  readonly value: string
}

export function systemOverviewFacts(overview: SystemOverviewView): readonly OverviewFact[] {
  return [
    { key: 'product', label: '产品', value: overview.product || '未提供' },
    { key: 'architecture', label: '架构', value: overview.architecture || '未提供' },
    { key: 'dshVersion', label: 'DSH 版本', value: overview.dshVersion ?? '未提供' },
    { key: 'nodeVersion', label: 'Node 版本', value: overview.nodeVersion || '未提供' },
    { key: 'observedAt', label: '观察时间', value: formatTimestamp(overview.observedAt) || '未提供' },
    { key: 'subscriptionNote', label: '订阅来源', value: overview.subscriptionNote || '未提供说明' },
  ]
}
