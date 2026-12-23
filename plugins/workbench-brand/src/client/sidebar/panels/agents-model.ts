/**
 * Pure view mappings for the read-only「智能体」overview. They only relabel
 * official Agent Teams projections and persisted stage-3 adoption state.
 */
import {
  findPresetRole,
  taskStatusLabel,
  type TemplateBrief,
} from '../model.ts'
import type { NativeMember, NativeTask } from '../../stage3/api.ts'

export interface AdoptedView {
  adoptedTemplateId: string | null
  updatedAt: string | null
  presetIds: string[]
}

export interface ProjectionView {
  enabled: boolean
  tasks: NativeTask[]
  members: NativeMember[]
}

export interface AgentsStatusInput {
  readonly bootLoading: boolean
  readonly bootError: string | null
  readonly adoptedTemplate: TemplateBrief | null
  readonly templates: readonly TemplateBrief[]
  readonly roleTotal: number
}

export function agentsStatusText({
  bootLoading,
  bootError,
  adoptedTemplate,
  templates,
  roleTotal,
}: AgentsStatusInput): string {
  if (bootLoading) return '正在读取当前空间的组织模板与采用状态…'
  if (bootError) return '组织模板与采用状态读取失败，可使用下方重试。'
  if (adoptedTemplate) return `当前已采用：${adoptedTemplate.name} · ${adoptedTemplate.roles.length} 个岗位预设`
  if (templates.length > 0) {
    return `共 ${templates.length} 套组织模板 · ${roleTotal} 个岗位预设；当前空间尚未采用模板`
  }
  return '当前空间没有返回组织模板'
}

export function adoptedTagLabel(adoptedTemplate: TemplateBrief | null): '已采用' | '未采用' {
  return adoptedTemplate ? '已采用' : '未采用'
}

/** Exact official agentPreset matching only; never guesses from a member name. */
export function memberPresetLabel(
  member: Pick<NativeMember, 'agentPreset'>,
  templates: readonly TemplateBrief[],
): string {
  const matched = findPresetRole(templates, member.agentPreset)
  if (matched) return `${matched.templateName} · ${matched.roleName}`
  if (member.agentPreset) return `未映射到当前岗位预设（${member.agentPreset}）`
  return '官方投影未提供岗位预设标识（agentPreset 缺失）'
}

export function taskOwnerMeta(task: Pick<NativeTask, 'status' | 'ownerName'>): string {
  const status = taskStatusLabel(task.status)
  return task.ownerName ? `${status} · 负责人 ${task.ownerName}` : status
}
