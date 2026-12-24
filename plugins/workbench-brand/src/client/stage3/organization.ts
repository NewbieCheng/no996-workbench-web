/**
 * Canonical workbench organization: six real departments from
 * `shared/department-skills.ts`. Pure metadata mapping only — no members,
 * tasks, progress, model calls or permissions live here.
 */
import { DEPARTMENT_SKILLS } from '../../../../../shared/department-skills.ts'

export interface WorkDepartmentDef {
  readonly id: string
  readonly name: string
  readonly badgeChar: string
  readonly summary: string
  readonly accent: string
  readonly skillCount: number
}

export const WORK_DEPARTMENTS: readonly WorkDepartmentDef[] = Object.freeze(
  DEPARTMENT_SKILLS.map((dept) => Object.freeze({
    id: dept.id,
    name: dept.name,
    badgeChar: dept.badgeChar,
    summary: dept.summary,
    accent: dept.accent,
    skillCount: dept.skills.length,
  })),
)

const DEPARTMENT_IDS = new Set(WORK_DEPARTMENTS.map((dept) => dept.id))

export function isWorkDepartmentId(value: unknown): value is string {
  return typeof value === 'string' && DEPARTMENT_IDS.has(value)
}

export function workDepartmentName(id: string | null | undefined): string {
  if (!id) return ''
  return WORK_DEPARTMENTS.find((dept) => dept.id === id)?.name ?? ''
}

export interface WorkDepartmentClassifierInput {
  readonly memberName?: string
  readonly roleId?: string
  readonly name?: string
  readonly duty?: string
  readonly brief?: string
  readonly presetId?: string
  readonly reviewer?: boolean
  readonly lead?: boolean
}

export function commandNodeForPreset(presetId?: string) {
  if (presetId === 'no996-advisor') return 'advisor'
  if (presetId === 'no996-dispatcher') return 'dispatcher'
  return null
}

const namedDepartments = new Map([
  ['business', 'dept-biz'], ['content', 'dept-content'], ['visual', 'dept-visual'],
  ['video-script', 'dept-video'], ['video-edit', 'dept-video'],
  ['product-ops', 'dept-product'], ['legal', 'dept-legal'],
])

/**
 * Map a real role/member hint to one of the six canonical departments.
 * Returns null when the input carries no reliable hint (for example an
 * artifact-only delivery whose member has no known preset).
 */
export function classifyWorkDepartment(input: WorkDepartmentClassifierInput): string | null {
  if (input.lead || commandNodeForPreset(input.presetId)) return null
  if (input.presetId === 'no996-business') return 'dept-biz'
  if (input.presetId === 'no996-product-ops') return 'dept-product'
  if (input.presetId === 'openfilm-video-editing') return 'dept-video'
  if (input.presetId === 'no996-image') return 'dept-visual'
  if (input.reviewer || input.presetId === 'no996-review') return 'dept-legal'
  // The text preset serves several departments. A stable member name wins over
  // wording in the current assignment (e.g. a video script about a poster).
  const named = namedDepartments.get((input.memberName ?? '').replace(/-\d+$/, ''))
  if (named) return named

  const text = [input.roleId, input.name, input.duty, input.brief].filter(Boolean).join(' ')
  if (/视频|剪辑|分镜|口播|直播|成片|配音|数字人|影音/.test(text)) return 'dept-video'
  if (/视觉|海报|主视觉|设计|摄影|图片|生图|画面|详情页|细节图|版式|构图/.test(text)) return 'dept-visual'
  if (/商务|渠道|客户|合作|提案|分销|报价/.test(text)) return 'dept-biz'
  if (/文案|内容|标题|写作|公众号|小红书|朋友圈|文本|编辑|脚本|稿件|创作/.test(text)) return 'dept-content'
  if (/产品|运营|策划|定位|卖点|洞察|数据|分析|复盘|研究|策略/.test(text)) return 'dept-product'

  const slug = (input.presetId ?? '').toLowerCase()
  if (!slug) return null
  if (/review|legal|audit|compliance/.test(slug)) return 'dept-legal'
  if (/video|film|clip/.test(slug)) return 'dept-video'
  if (/visual|image|poster|design|photo/.test(slug)) return 'dept-visual'
  if (/business|biz|channel|sales/.test(slug)) return 'dept-biz'
  if (/copy|writer|text|wechat|xiaohongshu|title|article|content/.test(slug)) return 'dept-content'
  if (/product|plan|ops|operation|strategy|insight|position/.test(slug)) return 'dept-product'
  return null
}

/** Keep unknown and command roles out of the operations department. */
export function workDepartmentOf(input: WorkDepartmentClassifierInput): string {
  return commandNodeForPreset(input.presetId) ?? classifyWorkDepartment(input) ?? 'unassigned'
}
