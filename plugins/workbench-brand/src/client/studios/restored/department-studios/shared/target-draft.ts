/**
 * Pure「指哪改」draft for a verified department-studio result.
 *
 * Carries only a bounded excerpt and selection scope as a rewrite hint.
 * It never changes the request/draft, verified result, local review state,
 * history, skill, or session, and never triggers generation or sending.
 */
import type { DepartmentPanelKind } from './types.ts'

export const DEPARTMENT_RESULT_TARGET_EXCERPT_MAX = 600

export type DepartmentResultTargetMode = 'selection' | 'whole'

export interface DepartmentResultTarget {
  readonly excerpt: string
  readonly mode: DepartmentResultTargetMode
}

export interface DepartmentResultTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export type DepartmentResultTargetHandler = (
  target: DepartmentResultTarget,
) => Promise<DepartmentResultTargetOutcome>

export interface DepartmentResultTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export function isDepartmentPanelKind(value: unknown): value is DepartmentPanelKind {
  return value === 'legal-review' || value === 'business-brief'
}

export function departmentResultPageLabel(kind: DepartmentPanelKind): string {
  return kind === 'legal-review' ? '合规审核' : kind === 'business-brief' ? '商务提案' : '部门工作台'
}

export function departmentResultSectionLabel(kind: DepartmentPanelKind): string {
  return kind === 'legal-review' ? 'AI 复核结果' : kind === 'business-brief' ? '提案结果' : '工作结果'
}

export function departmentResultTargetTitle(kind: DepartmentPanelKind): string {
  return `${departmentResultPageLabel(kind)} · ${departmentResultSectionLabel(kind)}`
}

/** Normalize the full verified reply without truncating it. */
export function normalizeDepartmentResultValue(raw: unknown): string {
  return typeof raw === 'string'
    ? raw
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    : ''
}

export function normalizeDepartmentResultExcerpt(raw: unknown): DepartmentResultTargetExcerpt {
  const cleaned = normalizeDepartmentResultValue(raw)
  const chars = [...cleaned]
  if (chars.length <= DEPARTMENT_RESULT_TARGET_EXCERPT_MAX) {
    return { text: cleaned, truncated: false }
  }
  return {
    text: `${chars.slice(0, DEPARTMENT_RESULT_TARGET_EXCERPT_MAX).join('')}…`,
    truncated: true,
  }
}

/** Read only a valid forward DOM range inside the unmodified result text. */
export function readDepartmentResultRange(value: string, start: number, end: number): string {
  if (typeof value !== 'string') return ''
  if (!Number.isInteger(start) || !Number.isInteger(end)) return ''
  if (start < 0 || end <= start || end > value.length) return ''
  return value.slice(start, end).trim()
}

export function buildDepartmentResultTargetDraftText(
  kind: DepartmentPanelKind,
  target: DepartmentResultTarget,
): string {
  const scope = target.mode === 'selection' ? '选段' : '整条'
  const normalized = normalizeDepartmentResultExcerpt(target.excerpt)
  const boundary = kind === 'legal-review'
    ? '只修改这段复核回复中的文字；不改原稿、本地审核状态、填写草稿、历史记录或技能，也不自动重新审核、重新发送或改写其他内容。'
    : '只修改这段提案结果中的文字；不改填写草稿、历史记录或技能，也不自动重新生成、重新发送或补写其他内容。'
  return [
    `〔指哪改｜${departmentResultPageLabel(kind)} · ${departmentResultSectionLabel(kind)}｜${scope}〕`,
    `说明：${boundary}`,
    `原文${normalized.truncated ? '（节选）' : ''}：${normalized.text || '（无正文）'}`,
    '请只修改这里：',
  ].join('\n')
}
