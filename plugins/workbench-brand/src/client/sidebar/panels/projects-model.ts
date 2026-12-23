/**
 * Pure display mappings for the read-only「项目」overview. Project master data
 * is owned by the knowledge plugin; nothing here invents samples or deep-links.
 */
import {
  formatTimestamp,
  type KnowledgeDeliveryView,
  type KnowledgeProjectView,
} from '../model.ts'

export interface ProjectFactRow {
  readonly key: 'owner' | 'goal' | 'next'
  readonly label: string
  readonly value: string
}

export function projectsStatusText(loading: boolean, hasLoadError: boolean, projectCount: number): string {
  if (loading) return '正在读取知识库项目摘要…'
  if (hasLoadError) return '知识库项目摘要读取失败，可使用下方重试。'
  return `共 ${projectCount} 个真实项目（来自知识库只读摘要）`
}

export function projectCategoryTag(project: Pick<KnowledgeProjectView, 'category'>): string {
  return project.category || '知识库项目'
}

export function projectFactRows(project: Pick<KnowledgeProjectView, 'owner' | 'goal' | 'next'>): readonly ProjectFactRow[] {
  return [
    { key: 'owner', label: '负责人', value: project.owner || '待补充' },
    { key: 'goal', label: '目标', value: project.goal || '待补充' },
    { key: 'next', label: '下一步', value: project.next || '待补充' },
  ]
}

export function deliveryStatusLabel(delivery: KnowledgeDeliveryView): string {
  return `${delivery.exists ? '文件当前存在于库中' : '文件当前不在库中'}${delivery.updatedAt ? ` · 更新于 ${formatTimestamp(delivery.updatedAt)}` : ''}`
}

export function deliveryDraftWarning(draftCount: number): string | null {
  return draftCount > 0 ? `有 ${draftCount} 个新增或更新文件待人工确认，不自动替换正式交付。` : null
}
