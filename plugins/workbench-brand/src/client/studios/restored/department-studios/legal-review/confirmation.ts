import type { Form } from './model.ts'
import type { Issue } from './rules.ts'
import {
  selectBulkCandidates,
  toBulkReplacements,
  type BulkReplacement,
  type Version,
} from './revision-model.ts'

export type ConfirmIntent =
  | 'import-overwrite'
  | 'clear-draft'
  | 'apply-sample'
  | 'rebuild-drafts'
  | 'bulk-replace'
  | 'delete-sentence'
  | 'abandon-edit'

export const CONFIRM_MESSAGES = {
  'import-overwrite': '用文件内容替换正文？',
  'clear-draft': '清空标题和正文？',
  'apply-sample': '替换当前输入的内容？',
  'rebuild-drafts': '文案或审核信息已改变。重新审核将重建各平台的修订稿，是否继续？',
  'delete-sentence': '从修订稿删除这句话？原稿仍会保留。',
  'abandon-edit': '放弃未保存的编辑？',
} as const

export function bulkReplaceMessage(count: number): string {
  return `将 ${count} 处建议写入当前平台修订稿，未提供建议的句子保留。继续吗？`
}

export type DraftTarget = { scope: 'draft'; active: number | null; signature: string }
export type RevisionTarget = { scope: 'revision'; active: number; signature: string }
export type RebuildTarget = { scope: 'rebuild'; signature: string }
export type ConfirmTarget = DraftTarget | RevisionTarget | RebuildTarget

export type PendingConfirmation =
  | { intent: 'import-overwrite'; message: string; target: DraftTarget; text: string }
  | { intent: 'clear-draft'; message: string; target: DraftTarget }
  | { intent: 'apply-sample'; message: string; target: DraftTarget; sampleIndex: number }
  | { intent: 'rebuild-drafts'; message: string; target: RebuildTarget }
  | {
      intent: 'bulk-replace'
      message: string
      target: RevisionTarget
      replacements: readonly BulkReplacement[]
    }
  | { intent: 'delete-sentence'; message: string; target: RevisionTarget; start: number; end: number }
  | { intent: 'abandon-edit'; message: string; target: RevisionTarget; manual: string }

export type ConfirmSnapshot = {
  form: Form
  active: number | null
  versions: Record<number, Version>
  context: string
  manual?: string | null
}

export type PendingRequest<T = void> = {
  confirmation: PendingConfirmation
  run: () => T
  context?: () => Partial<ConfirmSnapshot>
}

function formSnapshot(form: Form) {
  return {
    title: form.title,
    body: form.body,
    notes: form.notes,
    category: form.category,
    legal: form.legal,
    format: form.format,
    purpose: form.purpose,
    product: form.product,
    manualHealth: form.manualHealth,
    adCheck: form.adCheck,
    platformCheck: form.platformCheck,
    selected: [...form.selected],
  }
}

/** 表单级草稿签名：切换平台、产品、范围或任何文案字段都会令旧确认失效。 */
export function draftSignature(form: Form): string {
  return JSON.stringify(formSnapshot(form))
}

function draftTarget(form: Form, active: number | null): DraftTarget {
  return { scope: 'draft', active, signature: draftSignature(form) }
}

function sortedRecord(record: Record<string, string>): [string, string][] {
  return Object.keys(record)
    .sort()
    .map((key) => [key, record[key]])
}

function versionSnapshot(version: Version) {
  return {
    text: version.text,
    undo: [...version.undo],
    checked: version.checked,
    edits: sortedRecord(version.edits),
  }
}

export function revisionSignature(version: Version): string {
  return JSON.stringify(versionSnapshot(version))
}

/** 旧版重建修订稿判定使用的表单签名：不包含 selected。 */
export function contextSignature(form: Form): string {
  return JSON.stringify({ ...form, selected: undefined })
}

export function rebuildSignature(snapshot: ConfirmSnapshot): string {
  const versions = Object.keys(snapshot.versions)
    .map(Number)
    .sort((a, b) => a - b)
    .map((index) => [index, versionSnapshot(snapshot.versions[index])])
  const form = formSnapshot(snapshot.form)
  return JSON.stringify({ form, active: snapshot.active, versions, context: snapshot.context })
}

function revisionTarget(active: number, version: Version): RevisionTarget {
  return { scope: 'revision', active, signature: revisionSignature(version) }
}

export function createImportOverwriteConfirmation(
  form: Form,
  text: string,
  active: number | null = null,
): PendingConfirmation | null {
  if (!form.body) return null
  return {
    intent: 'import-overwrite',
    message: CONFIRM_MESSAGES['import-overwrite'],
    target: draftTarget(form, active),
    text,
  }
}

export function createClearDraftConfirmation(form: Form, active: number | null = null): PendingConfirmation | null {
  if (!(form.title || form.body)) return null
  return {
    intent: 'clear-draft',
    message: CONFIRM_MESSAGES['clear-draft'],
    target: draftTarget(form, active),
  }
}

export function createApplySampleConfirmation(
  form: Form,
  sampleIndex: number,
  active: number | null = null,
): PendingConfirmation | null {
  if (!(form.title || form.body || form.notes)) return null
  return {
    intent: 'apply-sample',
    message: CONFIRM_MESSAGES['apply-sample'],
    target: draftTarget(form, active),
    sampleIndex,
  }
}

export function createRebuildConfirmation(snapshot: ConfirmSnapshot): PendingConfirmation {
  return {
    intent: 'rebuild-drafts',
    message: CONFIRM_MESSAGES['rebuild-drafts'],
    target: { scope: 'rebuild', signature: rebuildSignature(snapshot) },
  }
}

export function createBulkReplaceConfirmation(
  active: number,
  version: Version,
  allHits: readonly Issue[],
  group: string,
  edits: Record<string, string>,
): PendingConfirmation | null {
  const candidates = selectBulkCandidates(allHits, group, edits)
  if (!candidates.length) return null
  return {
    intent: 'bulk-replace',
    message: bulkReplaceMessage(candidates.length),
    target: revisionTarget(active, version),
    replacements: toBulkReplacements(candidates),
  }
}

export function createDeleteSentenceConfirmation(
  active: number,
  version: Version,
  issue: Issue,
): PendingConfirmation {
  return {
    intent: 'delete-sentence',
    message: CONFIRM_MESSAGES['delete-sentence'],
    target: revisionTarget(active, version),
    start: issue.start,
    end: issue.end,
  }
}

export function createAbandonEditConfirmation(
  active: number,
  version: Version,
  manual: string,
): PendingConfirmation | null {
  if (manual === version.text) return null
  return {
    intent: 'abandon-edit',
    message: CONFIRM_MESSAGES['abandon-edit'],
    target: revisionTarget(active, version),
    manual,
  }
}

export function isPendingCurrent(pending: PendingConfirmation, snapshot: ConfirmSnapshot): boolean {
  const target = pending.target
  if (target.scope === 'draft') {
    return snapshot.active === target.active && draftSignature(snapshot.form) === target.signature
  }
  if (target.scope === 'rebuild') {
    return rebuildSignature(snapshot) === target.signature
  }
  if (snapshot.active === null || snapshot.active !== target.active) return false
  const version = snapshot.versions[snapshot.active]
  if (!version || revisionSignature(version) !== target.signature) return false
  if (pending.intent === 'abandon-edit') return snapshot.manual === pending.manual
  return true
}

/**
 * 控制器确认入口：先重新校验目标，通过后只执行一次动作。
 * 取消由控制器直接丢弃 pending，不调用本函数，因此零写入。
 */
export function resolveConfirmation<T>(
  request: PendingRequest<T> | null,
  snapshot: ConfirmSnapshot,
): { executed: boolean; result?: T } {
  if (!request) return { executed: false }
  const current = request.context ? { ...snapshot, ...request.context() } : snapshot
  if (!isPendingCurrent(request.confirmation, current)) return { executed: false }
  return { executed: true, result: request.run() }
}
