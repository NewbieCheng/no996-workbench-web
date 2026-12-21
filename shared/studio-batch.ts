/**
 * Client/Host shared contract for branch B: a batch is a set of atomic studio
 * actions, validated against the same action/Skill/route catalog as branch A.
 * This module contains no prompts, model calls, host state or scheduling.
 */
import { studioAction, resolveStudioAction, STUDIO_CONTRACT_VERSION, type StudioAIAction } from './studio-actions.ts'
import { STUDIO_SKILLS } from './studio-skill-manifest.ts'
import { studioInput } from './studio-action-validation.ts'

export const STUDIO_BATCH_VERSION = 1 as const
export const STUDIO_BATCH_MAX_ROWS = 8
export const STUDIO_BATCH_MAX_REFERENCES = 6
export const STUDIO_BATCH_INSTRUCTION_MAX = 2000
export const STUDIO_BATCH_REFERENCE_CONTENT_MAX = 6000
export const STUDIO_BATCH_ROW_ID_MAX = 80

export type StudioBatchReferenceKind = 'product' | 'persona' | 'materials'

export interface StudioBatchReferenceInput {
  readonly kind: StudioBatchReferenceKind
  readonly id: string
  readonly label: string
  readonly version?: string
  readonly hint?: string
  /** Only allowed together with a verified sourceRel + contentHash. */
  readonly content?: string
  readonly contentHash?: string
  readonly sourceRel?: string
}

export interface StudioBatchNormalizedReference {
  readonly kind: StudioBatchReferenceKind
  readonly id: string
  readonly label: string
  readonly version?: string
  readonly hint?: string
  readonly content?: string
  readonly contentHash?: string
  readonly sourceRel?: string
}

export interface StudioBatchRowTarget {
  readonly pageId?: string
  readonly projectId?: string | null
  readonly deliverableRef?: string
}

export interface StudioBatchRowInput {
  readonly rowId: string
  readonly actionId: string
  readonly instruction?: string
  readonly input?: Record<string, string>
  readonly references?: readonly StudioBatchReferenceInput[]
  readonly dependsOn?: readonly string[]
  readonly target?: StudioBatchRowTarget
}

export interface StudioBatchNormalizedRow {
  readonly rowId: string
  readonly actionId: string
  readonly pageId: string
  readonly instruction?: string
  readonly input: Readonly<Record<string, string>>
  readonly references: readonly StudioBatchNormalizedReference[]
  readonly dependsOn: readonly string[]
  readonly target: {
    readonly pageId: string
    readonly projectId: string | null
    readonly deliverableRef?: string
  }
}

export interface StudioBatchIssue {
  readonly rowId?: string
  readonly code: string
  readonly message: string
}

export interface StudioBatchRowCheck {
  readonly rowId: string
  readonly actionId: string
  readonly label?: string
  readonly valid: boolean
  readonly issues: readonly StudioBatchIssue[]
  readonly skill?: { readonly name: string; readonly version: string; readonly contentHash: string }
  readonly capability?: string
  readonly resolvedPresetId?: string
  readonly requiredTools?: readonly string[]
  readonly normalized?: StudioBatchNormalizedRow
}

export interface StudioBatchNormalization {
  readonly valid: boolean
  readonly rows: readonly StudioBatchRowCheck[]
  readonly issues: readonly StudioBatchIssue[]
  readonly normalized?: readonly StudioBatchNormalizedRow[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function controlFree(value: string): boolean {
  return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)
}

function boundedText(value: unknown, max: number, label: string): string {
  if (typeof value !== 'string') throw Error(`${label}必须是字符串`)
  const text = value.trim()
  if (!text || text.length > max || !controlFree(text)) throw Error(`${label}为空、过长或包含控制字符`)
  return text
}

function optionalText(value: unknown, max: number, label: string): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') throw Error(`${label}必须是字符串`)
  const text = value.trim()
  if (!text) return undefined
  if (text.length > max || !controlFree(text)) throw Error(`${label}过长或包含控制字符`)
  return text
}

function normalizeReference(
  raw: unknown,
  action: StudioAIAction,
  rowId: string,
  index: number,
  issues: StudioBatchIssue[],
): StudioBatchNormalizedReference | null {
  const prefix = `第 ${index + 1} 条引用`
  const invalid = (code: string, message: string): null => {
    issues.push({ rowId, code, message: `${prefix}：${message}` })
    return null
  }
  if (!isRecord(raw)) return invalid('REFERENCE_INVALID', '必须是对象')
  const allowed = new Set(['kind', 'id', 'label', 'version', 'hint', 'content', 'contentHash', 'sourceRel'])
  if (Object.keys(raw).some((key) => !allowed.has(key))) return invalid('REFERENCE_INVALID', '包含未知字段')
  if (typeof raw.kind !== 'string' || !['product', 'persona', 'materials'].includes(raw.kind)) {
    return invalid('REFERENCE_KIND', '引用类别无效')
  }
  const kind = raw.kind as StudioBatchReferenceKind
  if (!action.references.includes(kind)) {
    return invalid('REFERENCE_KIND', `该动作不接受「${kind}」引用`)
  }
  let id: string
  let label: string
  let version: string | undefined
  let hint: string | undefined
  try {
    id = boundedText(raw.id, 160, '引用标识')
    label = boundedText(raw.label, 200, '引用名称')
    version = optionalText(raw.version, 120, '引用版本')
    hint = optionalText(raw.hint, 500, '引用提示')
  } catch (error) {
    return invalid('REFERENCE_INVALID', error instanceof Error ? error.message : '引用字段无效')
  }
  const hasSourceMaterial =
    raw.sourceRel !== undefined || raw.contentHash !== undefined || raw.content !== undefined
  if (hasSourceMaterial) {
    if (
      typeof raw.sourceRel !== 'string' ||
      typeof raw.contentHash !== 'string' ||
      typeof raw.content !== 'string'
    ) {
      return invalid('REFERENCE_UNVERIFIED', '资料引用必须同时包含已核对的来源路径、哈希与正文')
    }
    const sourceRel = raw.sourceRel.trim()
    const contentHash = raw.contentHash.trim().toLowerCase()
    const content = raw.content.replace(/\r\n?/g, '\n').trim()
    if (
      !sourceRel ||
      sourceRel.length > 500 ||
      sourceRel.startsWith('/') ||
      /[\\\u0000-\u001f\u007f]/.test(sourceRel) ||
      sourceRel.split('/').some((segment) => segment === '..' || segment === '') ||
      !/^[a-f0-9]{64}$/.test(contentHash) ||
      !content ||
      content.length > STUDIO_BATCH_REFERENCE_CONTENT_MAX ||
      id !== `knowledge:${sourceRel}`
    ) {
      return invalid('REFERENCE_UNVERIFIED', '资料引用的来源、哈希或正文不符合已核验格式')
    }
    return { kind, id, label, ...(version ? { version } : {}), ...(hint ? { hint } : {}), content, contentHash, sourceRel }
  }
  if (kind === 'materials') {
    return invalid('REFERENCE_UNVERIFIED', '素材引用必须是知识库中已核对正文与哈希的资料')
  }
  return { kind, id, label, ...(version ? { version } : {}), ...(hint ? { hint } : {}) }
}

const TARGET_KEYS = new Set(['pageId', 'projectId', 'deliverableRef'])

function normalizeTarget(
  raw: unknown,
  action: StudioAIAction,
  rowId: string,
  issues: StudioBatchIssue[],
): StudioBatchNormalizedRow['target'] {
  if (raw === undefined || raw === null) return { pageId: action.pageId, projectId: null }
  if (!isRecord(raw) || Object.keys(raw).some((key) => !TARGET_KEYS.has(key))) {
    issues.push({ rowId, code: 'TARGET_INVALID', message: '目标必须是包含 pageId、projectId 或 deliverableRef 的对象' })
    return { pageId: action.pageId, projectId: null }
  }
  let pageId = action.pageId
  if (raw.pageId !== undefined) {
    if (typeof raw.pageId !== 'string' || raw.pageId !== action.pageId) {
      issues.push({ rowId, code: 'TARGET_INVALID', message: '目标页面必须与该动作所在页面一致' })
    }
  }
  let projectId: string | null = null
  if (raw.projectId !== undefined && raw.projectId !== null) {
    if (typeof raw.projectId !== 'string' || raw.projectId.trim().length > 160 || !controlFree(raw.projectId)) {
      issues.push({ rowId, code: 'TARGET_INVALID', message: '项目标识无效' })
    } else {
      projectId = raw.projectId.trim() || null
    }
  }
  let deliverableRef: string | undefined
  if (raw.deliverableRef !== undefined) {
    try {
      deliverableRef = optionalText(raw.deliverableRef, 200, '交付引用')
    } catch (error) {
      issues.push({ rowId, code: 'TARGET_INVALID', message: error instanceof Error ? error.message : '交付引用无效' })
    }
  }
  return { pageId, projectId, ...(deliverableRef ? { deliverableRef } : {}) }
}

/**
 * Normalize and validate the pure request contract. No sessions, models, files
 * or network are touched. Live Skill registry / Team capacity checks belong to
 * the Host service and run separately on this normalized plan.
 */
export function studioBatchNormalize(rawRows: unknown): StudioBatchNormalization {
  const topIssues: StudioBatchIssue[] = []
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return {
      valid: false,
      rows: [],
      issues: [{ code: 'BATCH_EMPTY', message: '批量计划至少需要一项创作任务' }],
    }
  }
  if (rawRows.length > STUDIO_BATCH_MAX_ROWS) {
    return {
      valid: false,
      rows: [],
      issues: [{ code: 'BATCH_TOO_LARGE', message: `一批最多 ${STUDIO_BATCH_MAX_ROWS} 项任务，请拆批` }],
    }
  }

  const rows: StudioBatchRowCheck[] = []
  const declaredIds = new Set<string>()
  const parsedDepends = new Map<string, string[]>()

  for (let index = 0; index < rawRows.length; index += 1) {
    const raw = rawRows[index]
    const issues: StudioBatchIssue[] = []
    const fallbackRowId = `row-${index + 1}`
    if (!isRecord(raw)) {
      rows.push({ rowId: fallbackRowId, actionId: '', valid: false, issues: [{ rowId: fallbackRowId, code: 'ROW_INVALID', message: '每一行必须是对象' }] })
      continue
    }
    const allowedRowKeys = new Set(['rowId', 'actionId', 'instruction', 'input', 'references', 'dependsOn', 'target'])
    if (Object.keys(raw).some((key) => !allowedRowKeys.has(key))) {
      issues.push({ rowId: fallbackRowId, code: 'ROW_INVALID', message: '任务行包含未知字段（不能指定预设、Skill 正文或宿主参数）' })
    }
    let rowId = fallbackRowId
    if (
      typeof raw.rowId !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/.test(raw.rowId)
    ) {
      issues.push({ rowId: fallbackRowId, code: 'ROW_ID_INVALID', message: 'rowId 必须是 1–80 位字母、数字、点、下划线、冒号或连字符' })
    } else {
      rowId = raw.rowId
      if (declaredIds.has(rowId)) {
        issues.push({ rowId, code: 'ROW_ID_DUPLICATE', message: 'rowId 不能重复' })
      } else {
        declaredIds.add(rowId)
      }
    }
    const actionId = typeof raw.actionId === 'string' ? raw.actionId.trim() : ''
    if (!actionId || actionId.length > 160 || !controlFree(actionId)) {
      issues.push({ rowId, code: 'ACTION_REQUIRED', message: '缺少有效的动作标识' })
    }
    let binding: ReturnType<typeof resolveStudioAction> | undefined
    if (actionId) {
      try {
        const candidate = studioAction(actionId)
        if (candidate.kind === 'blocked') {
          issues.push({ rowId, code: 'ACTION_BLOCKED', message: `「${candidate.label}」当前不可执行：${candidate.reason}` })
        } else if (candidate.kind !== 'skill-ai') {
          issues.push({ rowId, code: 'ACTION_NOT_AI', message: `「${candidate.label}」是${candidate.kind === 'local' ? '本地' : '交接'}动作，不能进入批量 AI 计划` })
        } else {
          binding = resolveStudioAction(actionId, STUDIO_SKILLS)
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : ''
        const code = /^(SKILL_[A-Z_]+|ACTION_[A-Z_]+)/.exec(detail)?.[1] ?? 'ACTION_UNKNOWN'
        issues.push({ rowId, code, message: detail || '动作未在唯一目录中注册' })
      }
    }

    let input: Record<string, string> | undefined
    let references: StudioBatchNormalizedReference[] | undefined
    let instruction: string | undefined
    let dependsOn: string[] = []
    let target: StudioBatchNormalizedRow['target'] | undefined
    if (binding) {
      try {
        input = studioInput(binding.action, raw.input ?? {})
      } catch (error) {
        issues.push({ rowId, code: 'INPUT_INVALID', message: error instanceof Error ? error.message : '动作输入无效' })
      }
      if (raw.references !== undefined && !Array.isArray(raw.references)) {
        issues.push({ rowId, code: 'REFERENCE_INVALID', message: 'references 必须是数组' })
      } else {
        const rawRefs = Array.isArray(raw.references) ? raw.references : []
        if (rawRefs.length > STUDIO_BATCH_MAX_REFERENCES) {
          issues.push({ rowId, code: 'REFERENCE_TOO_MANY', message: `每条任务最多引用 ${STUDIO_BATCH_MAX_REFERENCES} 份资料` })
        }
        const refs: StudioBatchNormalizedReference[] = []
        const seenRefs = new Set<string>()
        for (let refIndex = 0; refIndex < rawRefs.length && refIndex < STUDIO_BATCH_MAX_REFERENCES; refIndex += 1) {
          const ref = normalizeReference(rawRefs[refIndex], binding.action, rowId, refIndex, issues)
          if (!ref) continue
          const key = `${ref.kind}\u0000${ref.id}\u0000${ref.version ?? ''}\u0000${ref.contentHash ?? ''}`
          if (seenRefs.has(key)) {
            issues.push({ rowId, code: 'REFERENCE_DUPLICATE', message: `第 ${refIndex + 1} 条引用重复` })
            continue
          }
          seenRefs.add(key)
          refs.push(ref)
        }
        references = refs
      }
      if (raw.instruction !== undefined && raw.instruction !== null) {
        if (typeof raw.instruction !== 'string') {
          issues.push({ rowId, code: 'INSTRUCTION_INVALID', message: '补充要求必须是文本' })
        } else {
          const normalizedInstruction = raw.instruction.replace(/\r\n?/g, '\n').trim()
          if (normalizedInstruction.length > STUDIO_BATCH_INSTRUCTION_MAX || !controlFree(normalizedInstruction)) {
            issues.push({ rowId, code: 'INSTRUCTION_INVALID', message: `补充要求最多 ${STUDIO_BATCH_INSTRUCTION_MAX} 字且不能包含控制字符` })
          } else if (normalizedInstruction) {
            instruction = normalizedInstruction
          }
        }
      }
      if (raw.dependsOn !== undefined) {
        if (!Array.isArray(raw.dependsOn)) {
          issues.push({ rowId, code: 'DEPENDENCY_INVALID', message: 'dependsOn 必须是行标识数组' })
        } else {
          const seen = new Set<string>()
          for (const dep of raw.dependsOn) {
            if (typeof dep !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/.test(dep)) {
              issues.push({ rowId, code: 'DEPENDENCY_INVALID', message: '依赖项必须是有效的 rowId' })
              continue
            }
            if (dep === rowId) {
              issues.push({ rowId, code: 'DEPENDENCY_SELF', message: '任务不能依赖自身' })
              continue
            }
            if (seen.has(dep)) {
              issues.push({ rowId, code: 'DEPENDENCY_INVALID', message: `重复依赖 ${dep}` })
              continue
            }
            seen.add(dep)
            dependsOn.push(dep)
          }
          parsedDepends.set(rowId, dependsOn)
        }
      }
      target = normalizeTarget(raw.target, binding.action, rowId, issues)
    }

    const rowValid = issues.length === 0 && Boolean(binding && input && references && target)
    const normalized: StudioBatchNormalizedRow | undefined =
      rowValid && binding && input && references && target
        ? {
            rowId,
            actionId,
            pageId: binding.action.pageId,
            ...(instruction ? { instruction } : {}),
            input,
            references,
            dependsOn,
            target,
          }
        : undefined
    rows.push({
      rowId,
      actionId,
      ...(binding ? { label: binding.action.label } : {}),
      valid: rowValid,
      issues,
      ...(binding
        ? {
            skill: { name: binding.skill.name, version: binding.skill.version, contentHash: binding.skill.contentHash },
            capability: binding.action.capability,
            resolvedPresetId: binding.route.presetId,
            requiredTools: [...binding.route.requiredTools],
          }
        : {}),
      ...(normalized ? { normalized } : {}),
    })
  }

  // Dependencies are checked after all declared rowIds are known.
  for (const row of rows) {
    if (!parsedDepends.has(row.rowId)) continue
    const deps = parsedDepends.get(row.rowId)!
    for (const dep of deps) {
      if (!declaredIds.has(dep)) {
        rows[rows.indexOf(row)] = {
          ...row,
          valid: false,
          normalized: undefined,
          issues: [...row.issues, { rowId: row.rowId, code: 'DEPENDENCY_UNKNOWN', message: `依赖的任务 ${dep} 不存在` }],
        }
      }
    }
  }
  // Kahn cycle detection, preserving deterministic row order.
  const indegree = new Map<string, number>()
  const children = new Map<string, string[]>()
  for (const id of declaredIds) {
    indegree.set(id, 0)
    children.set(id, [])
  }
  for (const [id, deps] of parsedDepends) {
    if (!indegree.has(id)) continue
    const uniqueDeps = deps.filter((dep) => declaredIds.has(dep))
    indegree.set(id, uniqueDeps.length)
    for (const dep of uniqueDeps) children.get(dep)!.push(id)
  }
  const queue = [...declaredIds].filter((id) => indegree.get(id) === 0)
  let visited = 0
  while (queue.length) {
    const id = queue.shift()!
    visited += 1
    for (const next of children.get(id) ?? []) {
      const remaining = (indegree.get(next) ?? 1) - 1
      indegree.set(next, remaining)
      if (remaining === 0) queue.push(next)
    }
  }
  if (visited !== declaredIds.size) {
    const cyclic = rows.filter((row) => (indegree.get(row.rowId) ?? 0) > 0)
    topIssues.push({ code: 'DEPENDENCY_CYCLE', message: '任务依赖必须是无环图，请移除循环依赖' })
    for (const row of cyclic) {
      const idx = rows.indexOf(row)
      rows[idx] = {
        ...row,
        valid: false,
        normalized: undefined,
        issues: [...row.issues, { rowId: row.rowId, code: 'DEPENDENCY_CYCLE', message: '该任务处于循环依赖中' }],
      }
    }
  }

  const allIssues = [...topIssues, ...rows.flatMap((row) => row.issues)]
  const valid = allIssues.length === 0 && rows.every((row) => row.valid && row.normalized)
  return {
    valid,
    rows: rows.map((row) => ({ ...row, valid: row.valid && row.issues.length === 0 })),
    issues: allIssues,
    ...(valid ? { normalized: rows.map((row) => row.normalized!) } : {}),
  }
}

/** Stable topological order used only when creating official tasks. */
export function studioBatchTopoOrder(rows: readonly StudioBatchNormalizedRow[]): string[] {
  const byId = new Map(rows.map((row) => [row.rowId, row]))
  const visited = new Set<string>()
  const visiting = new Set<string>()
  const out: string[] = []
  const visit = (id: string): void => {
    if (visited.has(id)) return
    if (visiting.has(id)) throw Error('DEPENDENCY_CYCLE：任务依赖存在循环')
    visiting.add(id)
    for (const dep of byId.get(id)?.dependsOn ?? []) visit(dep)
    visiting.delete(id)
    visited.add(id)
    out.push(id)
  }
  for (const row of rows) visit(row.rowId)
  return out
}

export interface StudioBatchPlanRow extends StudioBatchRowCheck {
  readonly resolvedPresetId?: string
  readonly references?: readonly StudioBatchNormalizedReference[]
}

export interface StudioBatchPreview {
  readonly valid: boolean
  readonly contractVersion: string
  readonly planDigest: string | null
  readonly rows: readonly StudioBatchPlanRow[]
  readonly issues: readonly StudioBatchIssue[]
}

/** Convert verified references to the compact payload carried in a Skill input. */
export function studioBatchPromptReferences(
  references: readonly StudioBatchNormalizedReference[],
): Record<string, unknown>[] {
  return references.map((ref) => {
    const content = ref.content?.replace(/\r\n?/g, '\n')
    const base: Record<string, unknown> = {
      kind: ref.kind,
      id: ref.id,
      label: ref.label,
      ...(ref.version ? { version: ref.version } : {}),
    }
    if (content && ref.contentHash && ref.sourceRel) {
      return {
        ...base,
        contentHash: ref.contentHash,
        sourceRel: ref.sourceRel,
        content,
        truncated: content.length > STUDIO_BATCH_REFERENCE_CONTENT_MAX,
        originalLength: content.length,
      }
    }
    return base
  })
}

export { STUDIO_CONTRACT_VERSION }
