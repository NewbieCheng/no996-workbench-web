/**
 * Read-only live inspection of the official Host services for batch preview
 * and confirmation: preset registry, pinned Skill, lead root state, capacity
 * and depth. These helpers never create a session, task or member.
 */
import { TEAM_LEAD_PRESET } from '../../../../shared/team-presets.ts'
import { sha256 } from './contract.js'
import { pinnedSkillFor } from './evidence.js'

export async function checkActualSkill(ctx, skillPin, actionId) {
  const skills = ctx?.get?.('skills')
  if (!skills || typeof skills.get !== 'function') {
    return { code: 'SKILL_UNAVAILABLE', message: '当前空间无法读取已注册 Skill。' }
  }
  let pinned
  try {
    pinned = pinnedSkillFor(actionId).skill
  } catch (error) {
    return { code: 'SKILL_ROUTE_MISMATCH', message: error instanceof Error ? error.message : 'Skill 版本 pin 无效。' }
  }
  if (
    pinned.name !== skillPin.name ||
    pinned.version !== skillPin.version ||
    pinned.contentHash !== skillPin.contentHash
  ) {
    return { code: 'SKILL_VERSION_MISMATCH', message: '动作绑定的 Skill pin 与构建清单不一致。' }
  }
  let actual
  try {
    actual = await skills.get(pinned.name)
  } catch {
    return { code: 'SKILL_UNAVAILABLE', message: '读取 Skill 注册表失败，无法核对版本。' }
  }
  if (!actual) return { code: 'SKILL_NOT_REGISTERED', message: `Skill「${pinned.name}」尚未注册。` }
  if (
    actual.source !== 'runtime' ||
    actual.provider !== pinned.provider ||
    actual.metadata?.version !== pinned.version ||
    actual.metadata?.contentHash !== pinned.contentHash ||
    typeof actual.content !== 'string' ||
    sha256(actual.content) !== pinned.contentHash ||
    actual.invocation?.modelInvocable === false
  ) {
    return { code: 'SKILL_VERSION_MISMATCH', message: `Skill「${pinned.name}」的来源、版本或正文哈希不匹配。` }
  }
  return { actual, pinned }
}

function maxActiveSubagentsOf(agents) {
  try {
    const value = agents?.maxActiveSubagents
    const number = typeof value === 'function' ? value.call(agents) : value
    return Number.isInteger(number) && number > 0 ? number : null
  } catch {
    return null
  }
}

async function inspectExistingLead(ctx, leadSessionId, required, signal) {
  const sessions = ctx?.get?.('sessionController')
  const teams = ctx?.get?.('agentTeams')
  const agents = ctx?.get?.('subagents')
  if (!sessions || !teams || !agents?.getProvider?.('spawn')?.continuable) {
    return {
      lead: { mode: 'existing', sessionId: leadSessionId, valid: false },
      issues: [{ code: 'TEAM_UNAVAILABLE', message: '当前空间原生团队服务未就绪。' }],
    }
  }
  const issues = []
  let parent = null
  let projection = null
  try {
    projection = await sessions.projections({ sessionId: leadSessionId }, signal)
    if (projection?.kind !== 'sequenced' || projection.values?.agentPreset !== TEAM_LEAD_PRESET) {
      issues.push({ code: 'LEAD_INVALID', message: 'leadSessionId 必须是团队主管（no996-team-lead）会话。' })
    } else {
      const resolved = await sessions.resolveAgent(leadSessionId)
      parent = resolved?.agent
      if (!parent || parent.id !== leadSessionId || agents.rootOf(parent) !== parent) {
        issues.push({ code: 'LEAD_INVALID', message: '无法确认该团队主管会话为当前空白根。' })
        parent = null
      }
    }
  } catch {
    issues.push({ code: 'LEAD_INVALID', message: '无法读取 team 根会话的官方投影。' })
  }
  if (!parent) {
    return { lead: { mode: 'existing', sessionId: leadSessionId, valid: false, presetId: projection?.values?.agentPreset ?? null }, issues, parent: null }
  }
  let checking = '团队开关'
  try {
    const enabled = teams.isEnabled(parent)
    if (!enabled) return {
      lead: { mode: 'existing', sessionId: leadSessionId, valid: false, presetId: TEAM_LEAD_PRESET, teamEnabled: false },
      issues: [{ code: 'TEAM_DISABLED', message: '请先在主管会话开启团队，再确认批量计划。' }], parent: null,
    }
    checking = '成员列表'
    const descendants = await agents.listDescendants(leadSessionId, signal)
    checking = '任务板'
    const tasks = teams.listTasks(parent)
    checking = '会话历史'
    const messages = parent.session.deriveMessages().length
    if (
      descendants.length > 0 ||
      tasks.length > 0 ||
      messages > 0 ||
      parent.status !== 'idle'
    ) {
      issues.push({ code: 'LEAD_OCCUPIED', message: '只能使用空白主管根；该会话已有消息、任务或成员，请新建一批。' })
    }
    checking = '模型'
    const model = parent.model.current()
    if (!model?.provider || !model?.model) {
      issues.push({ code: 'MODEL_UNAVAILABLE', message: '请先在主管会话选择可用模型，再确认批量计划。' })
    }
    checking = '成员容量'
    const capacity = agents.capacityOf(parent)
    checking = '成员深度'
    const maxDepth = agents.resolveMaxDepth()
    const available = Math.max(0, Number(capacity?.limit ?? 0) - Number(capacity?.running ?? 0))
    if (maxDepth === 0) {
      issues.push({ code: 'DEPTH_INSUFFICIENT', message: '原生子智能体深度上限为 0，无法创建成员。' })
    }
    if (!Number.isFinite(available) || available < required) {
      issues.push({ code: 'CAPACITY_INSUFFICIENT', message: `原生子成员可用容量不足（需要 ${required}，可用 ${Number.isFinite(available) ? available : 0}）。` })
    }
    const lead = {
      mode: 'existing',
      sessionId: leadSessionId,
      presetId: projection.values.agentPreset,
      teamEnabled: enabled,
      model: model?.provider && model?.model ? { provider: model.provider, model: model.model } : null,
      capacity: {
        running: Number(capacity?.running ?? 0),
        limit: Number(capacity?.limit ?? 0),
        available,
        required,
        sufficient: Number.isFinite(available) && available >= required,
      },
      maxDepth: maxDepth ?? null,
    }
    return { lead: { ...lead, valid: issues.length === 0 }, issues, parent, projection }
  } catch {
    return {
      lead: { mode: 'existing', sessionId: leadSessionId, valid: false, presetId: TEAM_LEAD_PRESET },
      issues: [{ code: 'LEAD_INSPECTION_FAILED', message: `无法核对主管的${checking}，请刷新后重试。` }],
      parent: null,
    }
  }
}

async function inspectNewLead(ctx, required) {
  const agents = ctx?.get?.('subagents')
  const teams = ctx?.get?.('agentTeams')
  const sessions = ctx?.get?.('sessionController')
  if (!sessions || !teams || !agents?.getProvider?.('spawn')?.continuable) {
    return {
      lead: { mode: 'new', sessionId: null, valid: false },
      issues: [{ code: 'TEAM_UNAVAILABLE', message: '当前空间原生团队服务未就绪。' }],
    }
  }
  const issues = []
  const maxDepth = agents.resolveMaxDepth()
  const limit = maxActiveSubagentsOf(agents)
  if (maxDepth === 0) {
    issues.push({ code: 'DEPTH_INSUFFICIENT', message: '原生子智能体深度上限为 0，无法创建成员。' })
  }
  if (limit !== null && limit < required) {
    issues.push({ code: 'CAPACITY_INSUFFICIENT', message: `原生子成员容量上限不足（需要 ${required}，上限 ${limit}）。` })
  }
  const lead = {
    mode: 'new',
    sessionId: null,
    presetId: TEAM_LEAD_PRESET,
    teamEnabled: false,
    model: null,
    capacity: {
      running: 0,
      limit,
      available: limit,
      required,
      sufficient: limit === null ? true : limit >= required,
    },
    maxDepth: maxDepth ?? null,
    valid: issues.length === 0,
  }
  return { lead, issues }
}

export async function evaluateLive(ctx, normalization, leadSessionId, signal) {
  const rows = normalization.rows.map((row) => ({ ...row, issues: [...row.issues], valid: row.valid }))
  const issues = [...normalization.issues]
  const rowIssueMap = new Map()
  const addRowIssue = (rowId, code, message) => {
    const row = rows.find((item) => item.rowId === rowId)
    if (row) {
      row.issues = [...row.issues, { rowId, code, message }]
      row.valid = false
    }
    const issue = { rowId, code, message }
    issues.push(issue)
    const bucket = rowIssueMap.get(rowId) ?? []
    bucket.push(issue)
    rowIssueMap.set(rowId, bucket)
  }

  let presetList = null
  const agentPresets = ctx?.get?.('agentPresets')
  if (agentPresets && typeof agentPresets.list === 'function') {
    try {
      presetList = await agentPresets.list()
    } catch {
      presetList = null
      issues.push({ code: 'PRESET_UNAVAILABLE', message: '无法读取官方预设列表，暂不能确认路由。' })
    }
  }
  if (Array.isArray(presetList)) {
    const leadPreset = presetList.find((item) => item?.id === TEAM_LEAD_PRESET)
    if (!leadPreset || leadPreset.broken) {
      issues.push({ code: 'PRESET_UNAVAILABLE', message: '官方团队主管预设缺失或不可用。' })
    }
  }

  const actualSkills = new Map()
  for (const row of rows) {
    if (!row.normalized || !row.skill) continue
    if (Array.isArray(presetList)) {
      const preset = presetList.find((item) => item?.id === row.resolvedPresetId)
      if (!preset || preset.broken) {
        addRowIssue(row.rowId, 'PRESET_UNAVAILABLE', `动作路由的官方预设「${row.resolvedPresetId}」缺失或不可用。`)
      }
    }
    const checked = await checkActualSkill(ctx, row.skill, row.actionId)
    if (checked.code) {
      addRowIssue(row.rowId, checked.code, checked.message)
    } else {
      actualSkills.set(row.actionId, checked.actual)
    }
  }

  let leadResult
  if (leadSessionId) {
    leadResult = await inspectExistingLead(ctx, leadSessionId, rows.length, signal)
  } else {
    leadResult = await inspectNewLead(ctx, rows.length)
  }
  for (const issue of leadResult.issues) issues.push(issue)

  const valid = rows.every((row) => row.valid) && leadResult.lead.valid === true && !issues.some((issue) => ['PRESET_UNAVAILABLE', 'TEAM_UNAVAILABLE'].includes(issue.code))
  return {
    valid,
    rows,
    issues,
    lead: leadResult.lead,
    parent: leadResult.parent ?? null,
    actualSkills,
  }
}
