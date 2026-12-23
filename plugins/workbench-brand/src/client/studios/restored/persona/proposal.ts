/**
 * 人设记忆待确认提案的标题/正文/来源构造与回执、快照解析纯逻辑。
 * 提案只是待本人确认素材，不代表正式记忆；长度上限与校验保持原行为。
 */
import type { MemoryEntityCandidate, MemoryProposalSummary, PackagingId, PersonaDraft, PersonaMemoryProposalReceipt, PositioningId } from './types.ts'
import { MODULE_DEFS, PACKAGING_LABELS, PERSONA_MEMORY_ENTITY_NAME_MAX, PERSONA_PROPOSAL_BODY_MAX, PERSONA_PROPOSAL_SOURCE_MAX, PERSONA_PROPOSAL_TITLE_MAX, POSITIONING_LABELS } from './options.ts'
import { profilePairs } from './draft.ts'
import { personaTitleOf } from './archive.ts'

export function limitProposalText(text: string, maxLength: number, note: string): string {
  if (text.length <= maxLength) return text
  if (note.length >= maxLength) return text.slice(0, maxLength)
  return `${text.slice(0, maxLength - note.length).trimEnd()}${note}`
}

export function proposalModuleHeading(
  def: (typeof MODULE_DEFS)[number],
  positioning: PositioningId | '',
  packaging: PackagingId | '',
): string {
  let heading = def.title
  if (def.id === 'advantages') heading = '一、人物优势'
  if (def.id === 'audience') heading = '二、目标人群与需求'
  if (def.id === 'positioning') {
    heading = positioning
      ? `三、人设定位方案｜方案 ${positioning}：${POSITIONING_LABELS[positioning]}`
      : '三、人设定位方案'
  }
  if (def.id === 'packaging') {
    heading = packaging ? `四、账号包装建议｜${PACKAGING_LABELS[packaging]}` : '四、账号包装建议'
  }
  if (def.id === 'redlines') heading = '五、禁止事项与表达红线'
  return heading
}

export function buildPersonaProposalTitle(data: PersonaDraft): string {
  const title = `人设记忆提案｜${personaTitleOf(data)}`
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return limitProposalText(title || '人设记忆提案', PERSONA_PROPOSAL_TITLE_MAX, '…')
}

/** Deterministic proposal body: only current page facts/selected text plus source notes. */
export function buildPersonaProposalBody(data: PersonaDraft): string {
  const lines: string[] = [
    '以下内容整理自当前人设账号卡创作草稿，仅作为待本人确认的记忆提案素材，不代表正式记忆或已生效人设。',
    '',
    '## 基础信息',
  ]
  const filledProfile = profilePairs(data.profile).filter(([, value]) => value.trim())
  if (filledProfile.length === 0) {
    lines.push('- （基础信息尚未填写）')
  } else {
    for (const [label, value] of filledProfile) {
      lines.push(`- ${label}：${value.trim().replace(/\r?\n+/g, '\n  ')}`)
    }
  }
  const directions: string[] = []
  if (data.selectedPositioning) {
    directions.push(`- 已选定位方案：方案 ${data.selectedPositioning}：${POSITIONING_LABELS[data.selectedPositioning]}`)
  }
  if (data.selectedPackaging) {
    directions.push(`- 已选账号包装：${PACKAGING_LABELS[data.selectedPackaging]}`)
  }
  if (directions.length > 0) {
    lines.push('', '## 已选方向', ...directions)
  }
  lines.push('', '## 人设模块')
  let hasModuleContent = false
  for (const def of MODULE_DEFS) {
    const rows = def.fields
      .map((label) => ({ label, value: (data.modules[def.id]?.[label] ?? '').trim() }))
      .filter((row) => row.value)
    if (rows.length === 0) continue
    hasModuleContent = true
    lines.push('', `### ${proposalModuleHeading(def, data.selectedPositioning, data.selectedPackaging)}`)
    for (const row of rows) {
      lines.push(`- ${row.label}：${row.value.replace(/\r?\n+/g, '\n  ')}`)
    }
  }
  if (!hasModuleContent) lines.push('- （人设模块尚未填写）')
  lines.push(
    '',
    '---',
    '来源：当前人设账号卡创作草稿（由用户手动整理/编辑后提交）。提交后只创建待本人确认提案；需本人在记忆页审核，本页不执行审核，也不会自动写入正式记忆、不会自动采用或注入。',
  )
  return limitProposalText(
    `${lines.join('\n').trimEnd()}\n`,
    PERSONA_PROPOSAL_BODY_MAX,
    '\n\n（正文超过长度上限，已截断；请精简后重新提交。）\n',
  )
}

/** Raw source text sent alongside the proposal for later human review. */
export function buildPersonaProposalSourceText(data: PersonaDraft): string {
  const lines: string[] = [`来源：当前人设账号卡创作草稿｜${personaTitleOf(data)}`]
  for (const [label, value] of profilePairs(data.profile)) {
    if (value.trim()) lines.push(`${label}：${value.trim()}`)
  }
  for (const def of MODULE_DEFS) {
    for (const label of def.fields) {
      const value = (data.modules[def.id]?.[label] ?? '').trim()
      if (value) lines.push(`${def.title} / ${label}：${value}`)
    }
  }
  if (data.selectedPositioning) {
    lines.push(`已选定位方案：${data.selectedPositioning}：${POSITIONING_LABELS[data.selectedPositioning]}`)
  }
  if (data.selectedPackaging) {
    lines.push(`已选账号包装：${PACKAGING_LABELS[data.selectedPackaging]}`)
  }
  lines.push('备注：以上只来自当前页面人设草稿，未包含未采用的 AI 候选建议。')
  return limitProposalText(
    lines.join('\n'),
    PERSONA_PROPOSAL_SOURCE_MAX,
    '\n（来源文本超过长度上限，已截断。）',
  )
}

export function buildPersonaMemoryEntityName(data: PersonaDraft): string {
  return limitProposalText(
    personaTitleOf(data).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim() || '人设账号卡草稿',
    PERSONA_MEMORY_ENTITY_NAME_MAX,
    '…',
  )
}

export function parseMemorySnapshot(raw: unknown): {
  entities: MemoryEntityCandidate[]
  proposals: MemoryProposalSummary[]
} | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const rawEntities = Array.isArray(record.entities) ? record.entities : []
  const seen = new Set<string>()
  const entities: MemoryEntityCandidate[] = []
  for (const item of rawEntities) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const entity = item as Record<string, unknown>
    if (entity.type !== 'persona') continue
    const id = typeof entity.id === 'string' ? entity.id.trim() : ''
    if (!id || seen.has(id)) continue
    const status = typeof entity.status === 'string' && entity.status.trim() ? entity.status.trim() : 'active'
    if (status === 'archived') continue
    const name = typeof entity.name === 'string' && entity.name.trim() ? entity.name.trim() : id
    seen.add(id)
    entities.push({
      id: id.slice(0, 64),
      name: name.slice(0, PERSONA_MEMORY_ENTITY_NAME_MAX),
      status,
      description: typeof entity.description === 'string' ? entity.description.trim().slice(0, 240) : '',
    })
  }
  const rawProposals = Array.isArray(record.proposals) ? record.proposals : []
  const proposals: MemoryProposalSummary[] = []
  for (const item of rawProposals) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const proposal = item as Record<string, unknown>
    const id = typeof proposal.id === 'string' ? proposal.id.trim() : ''
    const status = typeof proposal.status === 'string' ? proposal.status.trim() : ''
    if (!id || !status) continue
    const proposed = proposal.proposed && typeof proposal.proposed === 'object' && !Array.isArray(proposal.proposed)
      ? proposal.proposed as Record<string, unknown>
      : null
    const title = proposed && typeof proposed.title === 'string' ? proposed.title.slice(0, 200) : ''
    proposals.push({ id: id.slice(0, 160), status: status.slice(0, 32), title })
  }
  return { entities, proposals }
}

export function extractCreatedPersonaEntity(raw: unknown): MemoryEntityCandidate | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const entityValue = (raw as Record<string, unknown>).entity
  if (!entityValue || typeof entityValue !== 'object' || Array.isArray(entityValue)) return null
  const entity = entityValue as Record<string, unknown>
  const id = typeof entity.id === 'string' ? entity.id.trim() : ''
  if (!id || !/^per_[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id)) return null
  if (entity.type !== undefined && entity.type !== 'persona') return null
  const name = typeof entity.name === 'string' && entity.name.trim() ? entity.name.trim() : id
  return {
    id,
    name: name.slice(0, PERSONA_MEMORY_ENTITY_NAME_MAX),
    status: typeof entity.status === 'string' && entity.status.trim() ? entity.status.trim() : 'active',
    description: typeof entity.description === 'string' ? entity.description.trim().slice(0, 240) : '',
  }
}

export function parseProposalCreateResult(
  raw: unknown,
  fallbackTitle: string,
  entity: MemoryEntityCandidate,
): { receipt: PersonaMemoryProposalReceipt; created: boolean } | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const result = raw as Record<string, unknown>
  const proposalValue = result.proposal
  if (!proposalValue || typeof proposalValue !== 'object' || Array.isArray(proposalValue)) return null
  const proposal = proposalValue as Record<string, unknown>
  const proposalId = typeof proposal.id === 'string' ? proposal.id.trim() : ''
  const status = typeof proposal.status === 'string' ? proposal.status.trim() : ''
  if (!proposalId || !status) return null
  const proposed = proposal.proposed && typeof proposal.proposed === 'object' && !Array.isArray(proposal.proposed)
    ? proposal.proposed as Record<string, unknown>
    : null
  const proposedTitle = proposed && typeof proposed.title === 'string'
    ? proposed.title
    : ''
  const receipt: PersonaMemoryProposalReceipt = {
    proposalId: proposalId.slice(0, 160),
    status: status.slice(0, 32),
    title: (proposedTitle || fallbackTitle).slice(0, 200),
    entityId: entity.id,
    entityName: entity.name,
    createdAt: typeof proposal.createdAt === 'string' ? proposal.createdAt.trim().slice(0, 64) : '',
  }
  return { receipt, created: result.created === true }
}

export function describeMemoryError(error: unknown, action: string): string {
  const code = error && typeof error === 'object' && typeof (error as { code?: unknown }).code === 'string'
    ? (error as { code: string }).code
    : ''
  const detail = error instanceof Error && error.message.trim() ? error.message.trim() : ''
  switch (code) {
    case 'NETWORK_ERROR':
    case 'TIMEOUT':
      return `无法连接当前空间的记忆服务（离线或服务不可用），${action}未完成；当前人设草稿已保留，请检查连接后重试。`
    case 'INVALID_INPUT':
      return `记忆服务拒绝了${action}请求（INVALID_INPUT）${detail ? `：${detail}` : ''}；当前人设草稿已保留，请核对必填字段后重试。`
    case 'REQUEST_CONFLICT':
      return `记忆服务报告请求冲突（REQUEST_CONFLICT）${detail ? `：${detail}` : ''}；当前人设草稿已保留，未确认写入。`
    case 'NOT_FOUND':
      return `记忆服务未找到要操作的对象（NOT_FOUND）${detail ? `：${detail}` : ''}；当前人设草稿已保留，请重新读取记忆库后再试。`
    case 'STORAGE_UNAVAILABLE':
    case 'INTERNAL_ERROR':
      return `记忆服务暂时不可用（${code}）${detail ? `：${detail}` : ''}；${action}未完成，当前人设草稿已保留，请稍后重试。`
    default:
      return `${action}失败${code ? `（${code}）` : ''}${detail ? `：${detail}` : ''}；未确认写入，当前人设草稿已保留。`
  }
}
