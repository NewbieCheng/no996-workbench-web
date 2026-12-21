/**
 * Pure instruction compiler for the explicit “按当前架构派工” action.
 *
 * This module only turns user-confirmed form fields into plain text for the
 * existing `initializeTeam` request field `instruction`. It never sends a
 * request, never creates a session target and never exposes local paths or
 * secret-like tokens. The recipient is always the current team lead (root);
 * role/template/page context is background only and never selects a recipient.
 */
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../shared/team-architectures.ts'
import { TEAM_IMAGE_PRESET, TEAM_REVIEW_PRESET } from '../../../../../shared/team-presets.ts'
import { matchTaskRoutingRules } from '../../../../../shared/task-routing-rules.ts'
import { PAGE_TABS, normalizeBusinessPageId } from './boardEntries.ts'

export const DISPATCH_LIMITS = Object.freeze({
  instruction: 4000,
  deliverables: 12,
  acceptance: 16,
  references: 12,
  itemLength: 240,
  contextLength: 200,
  referenceLabel: 120,
  referenceDetail: 600,
})

export type TeamDispatchQuickKind = 'text' | 'image' | 'video'

export interface TeamDispatchReference {
  /** Display label only. Never a local path, URL with credentials or token. */
  readonly label: string
  /** Optional short authorized excerpt/summary. */
  readonly detail?: string
  /** Must be explicitly true; absent/false references are never included. */
  readonly authorized?: boolean
  /** Needs member isolation; the shared team instruction cannot carry it. */
  readonly isolated?: boolean
}

export interface TeamDispatchContext {
  readonly project?: string
  /** Canonical Studio page id (for example `position` or `posters`). */
  readonly pageId?: string
  readonly pageLabel?: string
  /** The chosen business action on that page (for example `生成 3 条标题`). */
  readonly action?: string
  readonly templateId?: string
  readonly templateName?: string
  /** Role context is background only; it never changes the recipient. */
  readonly roleId?: string
  readonly roleName?: string
  /** References the host already verified for this round. */
  readonly references?: readonly TeamDispatchReference[]
}

export interface TeamDispatchInput extends TeamDispatchContext {
  /** Plain-language work instruction written by the user (required). */
  readonly instruction: string
  readonly architecture: TeamArchitecture
  /** Only meaningful for the `quick` architecture; always sent to the compiler. */
  readonly quickKind?: TeamDispatchQuickKind
  /** Required deliverables; empty means derive the checklist from the architecture. */
  readonly deliverables?: readonly string[]
  /** Acceptance checklist; empty means derive the checklist from the architecture. */
  readonly acceptance?: readonly string[]
}

export interface CompiledTeamDispatch {
  /** The only value that may be passed as `instruction` to `initializeTeam`. */
  readonly text: string
  readonly recipient: '团队主管'
  readonly architecture: TeamArchitecture
  readonly architectureName: string
  readonly usedDefaultDeliverables: boolean
  readonly usedDefaultAcceptance: boolean
  readonly includedReferences: number
}

export class TeamDispatchValidationError extends Error {
  readonly issues: readonly string[]
  constructor(issues: readonly string[]) {
    super(issues[0] || '派工内容不完整')
    this.name = 'TeamDispatchValidationError'
    this.issues = [...issues]
  }
}

const SECRET_REPLACEMENT = '[已省略敏感信息]'
const PATH_REPLACEMENT = '[已省略本地路径]'

const SECRET_PATTERNS: readonly RegExp[] = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  /\b(?:sk|pk|rk|ak)-[A-Za-z0-9_-]{12,}\b/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{16,}\b/g,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
  /\bAIza[0-9A-Za-z_-]{20,}\b/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\b(?:api[_-]?key|apikey|access[_-]?token|refresh[_-]?token|auth[_-]?token|client[_-]?secret|secret[_-]?key|password|passwd|authorization)\s*[:=：]\s*["']?[^\s"'，。；;,]{4,}/gi,
  /(?:密码|密钥|口令|令牌)\s*[:=：]\s*[^\s，。；;,]{4,}/g,
]

const LOCAL_PATH_PATTERNS: readonly RegExp[] = [
  /\bhttps?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?[^\s"'`<>，。；;、）)】]*/gi,
  /\bfile:\/\/[^\s"'`<>，。；;、）)】]*/gi,
  /\b[A-Za-z]:[\\/][^\s"'`<>|，。；;、）)】]*/g,
  /\\\\[A-Za-z0-9_.-]+\\[^\s"'`<>|，。；;、）)】]*/g,
  /(?<![\w:/])\/(?:Users|home|root|private|var|etc|opt|mnt|Volumes|tmp|srv|workspace)\/[^\s"'`<>|，。；;、）)】]*/g,
  /(?<![\w])~\/[^\s"'`<>|，。；;、）)】]*/g,
  /(?<![\w])(?:\.local|\.env(?:\.[A-Za-z0-9_-]+)?|\.credentials\.ya?ml|\.dsh)(?:[\\/][^\s"'`<>|，。；;、）)】]*)?/gi,
]

/** Sanitize free text to plain text and bound its length. */
function sanitizeText(raw: unknown, max: number, multiline: boolean): string {
  if (typeof raw !== 'string') return ''
  let text = raw.replace(/\r\n?/g, '\n').replace(/\t/g, '  ')
  text = text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
  for (const pattern of SECRET_PATTERNS) text = text.replace(pattern, SECRET_REPLACEMENT)
  for (const pattern of LOCAL_PATH_PATTERNS) text = text.replace(pattern, PATH_REPLACEMENT)
  if (!multiline) text = text.replace(/\s+/g, ' ')
  text = text.split('\n').map(line => line.replace(/[ \u00a0]+$/g, '')).join('\n')
  text = text.replace(/\n{3,}/g, '\n\n').trim()
  if (text.length > max) {
    const cut = Math.max(0, max - 1)
    text = `${text.slice(0, cut).trimEnd()}…`
  }
  return text
}

function cleanList(raw: unknown, maxItemLength: number): string[] {
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const clean = sanitizeText(item, maxItemLength + 1, false)
    if (!clean || seen.has(clean)) continue
    seen.add(clean)
    out.push(clean)
  }
  return out
}

function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function describeTemplate(input: TeamDispatchInput): string {
  const name = sanitizeText(input.templateName, DISPATCH_LIMITS.contextLength, false)
  const id = sanitizeText(input.templateId, 80, false)
  if (name && id && name !== id) return `${name}（${id}）`
  return name || id
}

function describeRole(input: TeamDispatchInput): string {
  const name = sanitizeText(input.roleName, DISPATCH_LIMITS.contextLength, false)
  const id = sanitizeText(input.roleId, 80, false)
  if (name && id && name !== id) return `${name}（${id}）`
  return name || id
}

function describePage(input: TeamDispatchInput): { label: string; canonicalId: string } {
  const rawId = sanitizeText(input.pageId, 80, false)
  const canonicalId = rawId ? normalizeBusinessPageId(rawId) : ''
  const explicitLabel = sanitizeText(input.pageLabel, DISPATCH_LIMITS.contextLength, false)
  const label = explicitLabel || (canonicalId ? PAGE_TABS[canonicalId] ?? canonicalId : '')
  return { label, canonicalId }
}

function defaultDeliverables(architecture: TeamArchitecture, quickKind: TeamDispatchQuickKind): string[] {
  const steps = TEAM_ARCHITECTURES[architecture].steps
  return steps.map(step => {
    if (architecture === 'quick') {
      return quickKind === 'image'
        ? `${step.name}：按工作指令生成并提交实际图片附件，附素材使用说明与生成结果`
        : `${step.name}：按工作指令完成文本成果并直接交付最终内容`
    }
    return `${step.name}：完成「${step.duty}」，提交可核验的成果并说明依据`
  })
}

function defaultAcceptance(architecture: TeamArchitecture, quickKind: TeamDispatchQuickKind): string[] {
  const steps = TEAM_ARCHITECTURES[architecture].steps
  const items = [
    '逐项对照工作指令中的任务对象、数量、格式、受众与禁忌核对，不以过程描述代替实际成果。',
    '只使用已确认的事实与本轮授权资料；缺失的素材、数据或证据列为待补项，不编造。',
    '按架构分工与依赖顺序交接；上游成果未交付或未通过时，下游不得标记完成。',
    '无法完成或部分完成时，在对应共享任务中写明具体原因与已完成部分，不伪造交付。',
  ]
  if (steps.some(step => step.preset === TEAM_REVIEW_PRESET)) {
    items.push('独立审核须逐项列出通过项与返工项；未通过验收的项目不得计为完成。')
  }
  const needsImages = (architecture === 'quick' && quickKind === 'image') || steps.some(step => step.preset === TEAM_IMAGE_PRESET)
  if (needsImages) {
    items.push('图片成果须核对实际生成的图片回执与附件；附件缺失或不可读时不视为完成。')
  }
  return items
}

function buildCompiled(input: TeamDispatchInput, strict: boolean): CompiledTeamDispatch {
  const architecture = input.architecture
  const arch = TEAM_ARCHITECTURES[architecture]
  const quickKind: TeamDispatchQuickKind = input.quickKind === 'image' ? 'image' : 'text'
  const instruction = sanitizeText(input.instruction, DISPATCH_LIMITS.instruction, true)
  const project = sanitizeText(input.project, DISPATCH_LIMITS.contextLength, false)
  const action = sanitizeText(input.action, DISPATCH_LIMITS.contextLength, false)
  const page = describePage(input)
  const template = describeTemplate(input)
  const role = describeRole(input)

  const rawDeliverables = cleanList(input.deliverables, DISPATCH_LIMITS.itemLength)
  const rawAcceptance = cleanList(input.acceptance, DISPATCH_LIMITS.itemLength)
  const deliverables = rawDeliverables.length
    ? rawDeliverables.slice(0, DISPATCH_LIMITS.deliverables)
    : defaultDeliverables(architecture, quickKind)
  const acceptance = rawAcceptance.length
    ? rawAcceptance.slice(0, DISPATCH_LIMITS.acceptance)
    : defaultAcceptance(architecture, quickKind)

  const references = (Array.isArray(input.references) ? input.references : [])
    .filter(reference => reference && reference.authorized === true && reference.isolated !== true)
    .map(reference => ({
      label: collapse(sanitizeText(reference.label, DISPATCH_LIMITS.referenceLabel, false)),
      detail: sanitizeText(reference.detail, DISPATCH_LIMITS.referenceDetail, true),
    }))
    .filter(reference => reference.label.length > 0)
    .slice(0, DISPATCH_LIMITS.references)

  const stepLines = arch.steps.map((step, index) => {
    const prerequisites = step.after.map(id => arch.steps.find(item => item.id === id)?.name ?? id)
    return `  ${index + 1}. ${step.name}（${step.id}）：${step.duty}${prerequisites.length ? `（前置：${prerequisites.join('、')}）` : '（可先行）'}`
  })

  const lines: string[] = [
    '【按当前架构派工】',
    '收件人：团队主管（当前主管会话）',
    '说明：以下为本次用户确认的派工指令；受理不代表任务已完成，请以共享任务与真实成果核对。',
    '',
    '一、当前架构',
    `- 架构：${arch.name}（${architecture}）`,
    `- 协作目标：${arch.description}`,
    '- 分工与顺序：',
    ...stepLines,
  ]
  if (architecture === 'quick') {
    lines.push(`- 快速任务类型：${quickKind === 'image' ? '图片创作' : '文本创作'}`)
  }
  lines.push(
    '',
    '二、项目与动作背景',
    `- 项目：${project || '未指定'}`,
    `- 页面：${page.label || '未指定'}`,
  )
  if (page.canonicalId && page.label !== page.canonicalId) {
    lines.push(`- 页面标识：${page.canonicalId}`)
  }
  lines.push(`- 动作：${action || '未指定（以工作指令为准）'}`)
  if (template) lines.push(`- 模板参考：${template}（仅作背景，不改变收件人）`)
  if (role) lines.push(`- 岗位参考：${role}（仅作背景参考，不改变收件人；收件人始终是团队主管）`)
  const matchedRules = matchTaskRoutingRules([instruction, action, page.label].filter(Boolean).join(' '))
  lines.push(
    '',
    '三、工作指令',
    instruction || (strict ? '' : '（尚未填写工作指令）'),
  )
  if (matchedRules.length) {
    lines.push(
      '',
      '三点五、建议命中的预设与 Skill 路由（优先调用，禁止绕过）',
      ...matchedRules.map((rule) => {
        const tools = rule.requiredTools.length ? `；必需工具：${rule.requiredTools.join('、')}` : ''
        const skills = rule.skills.length ? `；参考 Skill：${rule.skills.join('、')}` : ''
        const stop = rule.stopRule ? `；止损：${rule.stopRule}` : ''
        return `- ${rule.label} → 预设 \`${rule.presetId}\`${tools}${skills}${stop}`
      }),
    )
  }
  lines.push(
    '',
    '四、交付物',
    ...deliverables.map((item, index) => `${index + 1}. ${item}`),
    '',
    '五、验收清单',
    ...acceptance.map(item => `- [ ] ${item}`),
    '',
    '六、授权参考资料',
  )
  if (references.length) {
    lines.push(...references.map((reference, index) => `${index + 1}. 「${reference.label}」${reference.detail ? `：${reference.detail}` : ''}`))
  } else {
    lines.push('- 本轮未附带参考资料；缺少素材或数据时请列为待补项，不要猜测或编造。')
  }

  return {
    text: lines.join('\n').trim(),
    recipient: '团队主管',
    architecture,
    architectureName: arch.name,
    usedDefaultDeliverables: rawDeliverables.length === 0,
    usedDefaultAcceptance: rawAcceptance.length === 0,
    includedReferences: references.length,
  }
}

/** Validate the user-confirmed form; an empty array means it is safe to compile and dispatch. */
export function validateTeamDispatchInput(input: TeamDispatchInput): string[] {
  const errors: string[] = []
  if (!input || typeof input !== 'object') return ['缺少派工内容。']
  if (!Object.prototype.hasOwnProperty.call(TEAM_ARCHITECTURES, input.architecture)) {
    errors.push('当前架构无效，请重新选择架构。')
  }
  const instruction = sanitizeText(input.instruction, Number.MAX_SAFE_INTEGER, true)
  if (!instruction) errors.push('请填写工作指令。')
  else if (instruction.length > DISPATCH_LIMITS.instruction) {
    errors.push(`工作指令请控制在 ${DISPATCH_LIMITS.instruction} 个字符以内。`)
  }

  const deliverables = cleanList(input.deliverables, DISPATCH_LIMITS.itemLength)
  if (deliverables.length > DISPATCH_LIMITS.deliverables) {
    errors.push(`交付物最多填写 ${DISPATCH_LIMITS.deliverables} 项。`)
  }
  if (deliverables.some(item => item.length > DISPATCH_LIMITS.itemLength)) {
    errors.push(`交付物每项请控制在 ${DISPATCH_LIMITS.itemLength} 个字符以内。`)
  }
  const acceptance = cleanList(input.acceptance, DISPATCH_LIMITS.itemLength)
  if (acceptance.length > DISPATCH_LIMITS.acceptance) {
    errors.push(`验收标准最多填写 ${DISPATCH_LIMITS.acceptance} 项。`)
  }
  if (acceptance.some(item => item.length > DISPATCH_LIMITS.itemLength)) {
    errors.push(`验收标准每项请控制在 ${DISPATCH_LIMITS.itemLength} 个字符以内。`)
  }

  const references = Array.isArray(input.references) ? input.references : []
  if (references.length > DISPATCH_LIMITS.references) {
    errors.push(`参考资料最多选择 ${DISPATCH_LIMITS.references} 项。`)
  }
  for (const reference of references) {
    if (!reference || typeof reference !== 'object') continue
    const label = collapse(sanitizeText(reference.label, DISPATCH_LIMITS.referenceLabel, false)) || '未命名资料'
    if (reference.authorized !== true) {
      errors.push(`参考资料「${label}」尚未授权，不能附带。`)
    }
    // A reference that needs isolation cannot be placed in the one shared
    // instruction every member receives while the backend has no isolation
    // channel, so that combination is blocked instead of leaked or dropped silently.
    if (reference.isolated === true) {
      errors.push(`参考资料「${label}」需要隔离，不能随全体成员共用的团队指令发出；请取消选择或改由主管单独安排。`)
    }
  }
  return errors
}

/**
 * Compile the confirmed dispatch into the single plain-text `instruction`
 * value. Throws `TeamDispatchValidationError` when the input is incomplete.
 */
export function compileTeamDispatch(input: TeamDispatchInput): CompiledTeamDispatch {
  const issues = validateTeamDispatchInput(input)
  if (issues.length) throw new TeamDispatchValidationError(issues)
  return buildCompiled(input, true)
}

/** Convenience wrapper returning only the plain-text instruction. */
export function compileTeamDispatchInstruction(input: TeamDispatchInput): string {
  return compileTeamDispatch(input).text
}

/**
 * Lenient preview for the confirmation dialog: same compiler, placeholder text
 * while the instruction is still empty and no validation error is thrown.
 */
export function previewTeamDispatch(input: TeamDispatchInput): CompiledTeamDispatch {
  const safe: TeamDispatchInput = input && typeof input === 'object' && Object.prototype.hasOwnProperty.call(TEAM_ARCHITECTURES, input.architecture)
    ? input
    : { ...input, architecture: 'parallel' }
  return buildCompiled(safe, false)
}
