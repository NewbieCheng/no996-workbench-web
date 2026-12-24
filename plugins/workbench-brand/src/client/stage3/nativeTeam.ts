import { TEAM_LEAD_PRESET, TEAM_PRESETS, TEAM_REVIEW_PRESET, TEAM_VIDEO_PRESET } from '../../../../../shared/team-presets.ts'
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from './api.ts'
import type { IslandBindingInput } from './island/runtime.ts'
import { ISLAND_SEAT_COUNT } from './island/seating.ts'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../shared/team-architectures.ts'

export function previewTeam(id: TeamArchitecture, quickKind: 'text' | 'image' | 'video'): Stage3Template {
  const plan = TEAM_ARCHITECTURES[id]
  const quickName = quickKind === 'image' ? '图片生成' : quickKind === 'video' ? '视频剪辑师' : '文本创作'
  const quickPreset = quickKind === 'video' ? TEAM_VIDEO_PRESET : `no996-${quickKind}`
  return { id: `preview-${id}`, name: plan.name, tagline: `架构预览 · ${plan.description}`, roles: [
    { id: 'lead', lead: true, name: '团队主管', duty: '协调任务，汇总交付', presetId: TEAM_LEAD_PRESET },
    ...plan.steps.map(step => ({
      id: step.id, name: id === 'quick' ? quickName : step.name,
      duty: step.duty, reviewer: step.preset === TEAM_REVIEW_PRESET,
      presetId: id === 'quick' ? quickPreset : step.preset,
      managerId: step.after.length ? null : 'lead',
      handoffTo: plan.steps.filter(next => next.after.includes(step.id)).map(next => next.id),
    })),
  ] }
}

/** Read-only view of one official root. Never persist or infer identities from presets. */
export function buildNativeTeam(rootSessionId: string, members: NativeMember[], tasks: NativeTask[] = [], rootPreset?: string, running: readonly string[] = []) {
  const template: Stage3Template = { id: 'native-team', name: '我的团队', roles: [] }
  const boundMembers: Record<string, NativeMember> = {}
  const bindings: IslandBindingInput[] = []
  if (!rootSessionId) return { template, boundMembers, bindings }

  const counts = new Map<string, number>()
  for (const { id } of members) counts.set(id, (counts.get(id) ?? 0) + 1)
  const bySession = new Map<string, Stage3Role>()
  const byTask = new Map(tasks.map(task => [task.id, task]))
  const add = (member: NativeMember, lead: boolean) => {
    const preset = TEAM_PRESETS.find(item => item.id === member.agentPreset)
    const owned = tasks.filter(task => task.ownerId === member.id)
    const active = owned.find(task => task.status === 'in_progress') ?? owned.find(task => task.status === 'pending')
    const role: Stage3Role = {
      id: lead ? 'lead' : `member-${member.id}`,
      name: lead ? rootPreset === TEAM_LEAD_PRESET ? '团队主管' : '主会话' : member.label || preset?.name || (member.agentPreset === TEAM_VIDEO_PRESET ? '视频剪辑师' : member.name || '团队成员'),
      lead, reviewer: member.agentPreset === TEAM_REVIEW_PRESET,
      managerId: lead ? null : 'lead', presetId: member.agentPreset,
      duty: active ? `${active.status === 'in_progress' ? '进行中' : '待办'} · ${active.subject || active.id}`
        : owned.length ? `${owned.length} 项任务，当前无待办` : '尚无分派任务',
      brief: lead && rootPreset !== TEAM_LEAD_PRESET ? '当前绑定的主对话。' : preset?.description || member.label,
      handoffTo: [],
    }
    template.roles.push(role)
    bySession.set(member.id, role)
    boundMembers[role.id] = member
  }
  add({ id: rootSessionId, name: 'lead', label: '主会话', agentPreset: rootPreset }, true)
  for (const member of members) {
    if (member.id && member.id !== rootSessionId && counts.get(member.id) === 1) add(member, false)
  }
  const activeOwners = new Set(running)
  for (const task of tasks) {
    if (!task.ownerId) continue
    const target = bySession.get(task.ownerId)
    if (!target) continue
    if (task.status === 'in_progress') activeOwners.add(task.ownerId)
    for (const dependency of task.blockedBy ?? []) {
      const source = bySession.get(byTask.get(dependency)?.ownerId ?? '')
      if (source && source !== target && !source.handoffTo?.includes(target.id)) source.handoffTo?.push(target.id)
    }
  }
  // The original island has seven seats; never drop overflow from the other views.
  const seated = [...bySession].sort(([a], [b]) => Number(activeOwners.has(b)) - Number(activeOwners.has(a)))
  const firstWorker = seated.find(([id]) => id !== rootSessionId && activeOwners.has(id))
  const seats = [0, 2, 1, 4, 5, 3, 6]
  for (const [memberId, role] of seated.slice(0, ISLAND_SEAT_COUNT)) {
    // The courtyard is the island's walking pose; give it to the first specialist.
    role.workstation = firstWorker?.[0] === memberId ? 6 : seats.shift()!
    bindings.push({ roleId: role.id, memberId, rootSessionId, templateId: template.id,
      workstation: role.workstation, status: 'bound', lead: role.lead })
  }
  template.aiCount = template.roles.length
  template.tagline = `${template.aiCount} 位成员 · ${tasks.length} 项共享任务`
  return { template, boundMembers, bindings }
}
