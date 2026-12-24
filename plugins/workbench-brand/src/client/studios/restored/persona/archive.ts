/**
 * 人设草稿的进度、摘要、引用文本与知识库存档 Markdown 纯逻辑。
 * 只根据当前页面草稿事实生成，不自动补全、不写入 MyBrain。
 */
import type { ModuleValues, PackagingId, PersonaDraft, PositioningId } from './types.ts'
import { INTRO_GROUPS, MODULE_DEFS, PACKAGING_LABELS, POSITIONING_LABELS } from './options.ts'
import { profilePairs } from './draft.ts'

export function formatPersonaCardTime(ts: number): string {
  const date = new Date(ts)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function personaCardProgress(data: PersonaDraft): { filled: number; total: number } {
  const total = profilePairs(data.profile).length + MODULE_DEFS.reduce((sum, def) => sum + def.fields.length, 0)
  const filled = profilePairs(data.profile).filter(([, value]) => value.trim()).length
    + MODULE_DEFS.reduce(
      (sum, def) => sum + def.fields.filter((label) => Boolean((data.modules[def.id]?.[label] ?? '').trim())).length,
      0,
    )
  return { filled, total }
}

export function personaTitleOf(data: PersonaDraft): string {
  return data.profile.publicName.trim() || data.profile.role.trim() || data.profile.industry.trim() || '人设账号卡草稿'
}

export function personaSummaryOf(data: PersonaDraft): string {
  let moduleFilled = 0
  for (const def of MODULE_DEFS) {
    for (const label of def.fields) {
      if ((data.modules[def.id]?.[label] ?? '').trim()) moduleFilled += 1
    }
  }
  const introFilled = INTRO_GROUPS.flatMap((group) => group.fields).filter((field) => {
    const value = data.profile[field.key]
    return typeof value === 'string' && value.trim().length > 0 && !value.trim().startsWith('待补充')
  }).length
  const parts = [`${introFilled} 项人设档案`]
  if (moduleFilled > 0) parts.push(`${moduleFilled} 项模块内容（旧草稿）`)
  if (data.selectedPositioning) parts.push(`定位 ${data.selectedPositioning}`)
  if (data.selectedPackaging) parts.push(`包装 ${PACKAGING_LABELS[data.selectedPackaging]}`)
  if (data.candidates.length > 0) parts.push(`${data.candidates.length} 条候选`)
  if (data.knowledgeDoc) parts.push('含已验证知识库原件')
  return parts.join(' · ')
}

export function moduleValuesText(moduleValues: ModuleValues): string {
  const lines: string[] = []
  for (const def of MODULE_DEFS) {
    const rows = def.fields
      .map((label) => ({ label, value: (moduleValues[def.id]?.[label] ?? '').trim() }))
      .filter((row) => row.value)
    if (rows.length === 0) continue
    lines.push(`${def.title}：`)
    for (const row of rows) lines.push(`- ${row.label}：${row.value}`)
  }
  return lines.join('\n')
}

export function personaReferenceText(data: PersonaDraft): string {
  const hasModules = MODULE_DEFS.some((def) =>
    def.fields.some((label) => Boolean((data.modules[def.id]?.[label] ?? '').trim())),
  )
  if (hasModules) return composeModuleMarkdown(data.modules, data.selectedPositioning, data.selectedPackaging)
  const pairs = profilePairs(data.profile).filter(([, value]) => value.trim())
  if (pairs.length === 0) return ''
  return [personaTitleOf(data), ...pairs.map(([label, value]) => `${label}：${value.trim()}`)].join('\n')
}

export function personaArchiveDefaultName(rawName: string, fallback: string): string {
  const base = (rawName.trim() || fallback)
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
  return base || fallback
}

/** Deterministic Markdown archive built only from the current persona draft facts. */
export function buildPersonaArchiveMarkdown(data: PersonaDraft): string {
  const title = personaTitleOf(data).replace(/[\r\n"]/g, ' ').trim() || '人设账号卡草稿'
  const hasModules = MODULE_DEFS.some((def) =>
    def.fields.some((label) => Boolean((data.modules[def.id]?.[label] ?? '').trim())),
  )
  const lines: string[] = [
    '---',
    'kind: persona',
    `title: "${title}"`,
    '---',
    '',
    `# ${personaTitleOf(data)}`,
    '',
    '> 由人设账号卡页面显式保存到当前空间知识库；未填写字段保留为“待补充”，不自动补全，不写入 MyBrain 或长期记忆。',
    '',
    '## 人设档案与基础信息',
    ...profilePairs(data.profile).map(([label, value]) => `- ${label}：${value.trim() || '（待补充）'}`),
  ]
  // 旧五模块仅在旧草稿确有内容时附带，防止新草稿归档出一整段空模块。
  if (hasModules) {
    lines.push(
      '',
      composeModuleMarkdown(data.modules, data.selectedPositioning, data.selectedPackaging).replace(/^# .*\n+/, ''),
    )
  }
  if (data.knowledgeDoc) {
    lines.push('', `- 已验证知识库原件（更新前）：${data.knowledgeDoc.rel}`)
  }
  return `${lines.join('\n').trimEnd()}\n`
}

export function moduleTitle(def: (typeof MODULE_DEFS)[number], positioning: PositioningId | '', packaging: PackagingId | ''): string {
  if (def.id === 'positioning' && positioning) return `方案 ${positioning}：${POSITIONING_LABELS[positioning]}`
  if (def.id === 'packaging' && packaging) return PACKAGING_LABELS[packaging]
  return def.title
}

export function composeModuleMarkdown(
  moduleValues: ModuleValues,
  positioning: PositioningId | '',
  packaging: PackagingId | '',
): string {
  const lines: string[] = ['# 人设定位 Profile', '']
  for (const def of MODULE_DEFS) {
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
    lines.push(`## ${heading}`)
    for (const label of def.fields) {
      const value = (moduleValues[def.id]?.[label] ?? '').trim().replace(/\r?\n+/g, '\n  ')
      lines.push(`- ${label}：${value || '待补充'}`)
    }
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}
