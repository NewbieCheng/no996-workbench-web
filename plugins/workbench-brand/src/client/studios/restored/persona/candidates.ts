/**
 * 人设 AI 候选的归一化与 Skill 输出解析纯逻辑。
 * 候选只生成待确认建议；未采用的候选不写入模块内容。
 */
import type { ModuleId, PersonaAiCandidate } from './types.ts'
import type { StudioExecutionOutcome } from '../../types.ts'
import { MAX_PERSONA_CANDIDATES, MODULE_DEFS, MODULE_VALUE_MAX } from './options.ts'

export function normalizePersonaCandidates(raw: unknown): PersonaAiCandidate[] {
  if (!Array.isArray(raw)) return []
  const out: PersonaAiCandidate[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < MAX_PERSONA_CANDIDATES; index += 1) {
    const item = raw[index]
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const moduleId = typeof record.moduleId === 'string' && MODULE_DEFS.some((def) => def.id === record.moduleId)
      ? (record.moduleId as ModuleId)
      : ''
    const def = moduleId ? MODULE_DEFS.find((entry) => entry.id === moduleId) : undefined
    const field = def && typeof record.field === 'string' && def.fields.includes(record.field) ? record.field : (def ? def.fields[0] ?? '' : '')
    const text = typeof record.text === 'string' ? record.text.slice(0, MODULE_VALUE_MAX) : ''
    if (!text.trim()) continue
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 160) : `ai-cand-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`
    seen.add(id)
    const note = typeof record.note === 'string' && record.note.trim() ? record.note.trim().slice(0, 200) : ''
    out.push({
      id,
      moduleId,
      field,
      text,
      selected: record.selected !== false,
      ...(note ? { note } : {}),
    })
  }
  return out
}

/** Deterministic fallback field order when a real Skill returns plain module texts. */
export function personaSkillFieldTargets(): Array<{ moduleId: ModuleId; field: string }> {
  return MODULE_DEFS.map((def, index) => ({
    moduleId: def.id,
    field: ['可放大的竞争力', '核心客户', '一句话专业定位', '账号简介', '内容红线'][index]!,
  }))
}

/**
 * Maps real `persona:build` / `persona:profile` output into structured candidate
 * fields. Only labeled lines matching known module fields are mapped; anything
 * else stays in the fallback order and still requires explicit user adoption.
 */
export function parsePersonaSkillCandidates(
  outcome: StudioExecutionOutcome,
): Array<{ moduleId: ModuleId; field: string; text: string }> {
  const itemTexts = (outcome.items ?? []).map((item) => (item.text ?? '').trim()).filter(Boolean)
  const rawLines = (itemTexts.length > 0 ? itemTexts : outcome.text ? [outcome.text] : [])
    .flatMap((text) => text.split(/\r?\n/))
  const matched: Array<{ moduleId: ModuleId; field: string; text: string }> = []
  for (const line of rawLines) {
    const parsed = line.match(/^\s*[-*\d.\s]*([^：:]{2,24})\s*[：:]\s*(.+?)\s*$/)
    if (!parsed) continue
    const label = parsed[1]!.trim()
    const value = parsed[2]!.trim()
    if (!value) continue
    const def = MODULE_DEFS.find((entry) => entry.fields.includes(label))
    if (def) matched.push({ moduleId: def.id, field: label, text: value })
    if (matched.length >= MAX_PERSONA_CANDIDATES) break
  }
  if (matched.length > 0) return matched
  return personaSkillFieldTargets()
    .map((target, index) => ({ ...target, text: itemTexts[index] ?? '' }))
    .filter((target) => Boolean(target.text.trim()))
}
