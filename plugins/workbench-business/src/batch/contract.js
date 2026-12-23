/**
 * Pure configuration, request validation and planning helpers for one Studio
 * batch. Nothing here reads the filesystem, the official Host ctx or a live
 * service; the runtime modules orchestrate these values.
 */
import { createHash } from 'node:crypto'
import { STUDIO_CONTRACT_VERSION } from '../../../../shared/studio-actions.ts'
import {
  STUDIO_BATCH_MAX_ROWS,
  STUDIO_BATCH_VERSION,
  studioBatchPromptReferences,
} from '../../../../shared/studio-batch.ts'

export const API = '/local/v1/stage3/batch'
export const PREVIEW_PATH = `${API}/preview`
export const CONFIRM_PATH = `${API}/confirm`
export const STATUS_PATH = `${API}/status`
export const ADOPT_PATH = `${API}/adopt`
export const RECEIPT_LIMIT = 100
export const CHILD_PAGE_MAX = 250

export const STUDIO_BATCH_ROUTES = Object.freeze([PREVIEW_PATH, CONFIRM_PATH, STATUS_PATH, ADOPT_PATH])

export const ok = (data, status = 200) => ({ status, body: { ok: true, data } })
export const fail = (status, code, message, extra = {}) => ({
  status,
  body: { ok: false, error: { code, message, action: 'review', ...extra } },
})

export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item === undefined ? null : item)).join(',')}]`
  if (isRecord(value)) {
    return `{${Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

export function digestJson(value) {
  return sha256(canonicalJson(value))
}

export function validateLeadSessionId(value) {
  if (value === undefined || value === null) return { ok: true, value: undefined }
  if (typeof value !== 'string' || !value.trim() || value.length > 256 || /[\u0000-\u001f\u007f]/.test(value)) {
    return { ok: false, message: 'leadSessionId 必须是有效的会话标识' }
  }
  return { ok: true, value: value.trim() }
}

export function validateMutationId(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 160 || /[\u0000-\u001f\u007f]/.test(value)) {
    return { ok: false, message: 'clientMutationId 必须是 1–160 位非空字符串' }
  }
  return { ok: true, value: value.trim() }
}

export function validateDigest(value) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}

export function planDigest(normalization, leadSessionId) {
  if (!normalization.valid || !normalization.normalized) return null
  return digestJson({
    kind: 'no996-studio-batch-plan',
    version: STUDIO_BATCH_VERSION,
    contractVersion: STUDIO_CONTRACT_VERSION,
    leadSessionId: leadSessionId ?? null,
    rows: normalization.rows.map((row) => ({
      row: row.normalized,
      skill: row.skill,
      presetId: row.resolvedPresetId,
    })),
  })
}

export function previewBody(body) {
  if (!isRecord(body)) return { error: '请求体必须是 JSON 对象。' }
  const allowed = new Set(['rows', 'leadSessionId'])
  if (Object.keys(body).some((key) => !allowed.has(key))) return { error: '预览请求包含未知字段。' }
  const lead = validateLeadSessionId(body.leadSessionId)
  if (!lead.ok) return { error: lead.message }
  return { rows: body.rows, leadSessionId: lead.value }
}

export function confirmBody(body) {
  if (!isRecord(body)) return { error: '请求体必须是 JSON 对象。' }
  const allowed = new Set(['rows', 'leadSessionId', 'clientMutationId', 'planDigest'])
  if (Object.keys(body).some((key) => !allowed.has(key))) return { error: '确认请求包含未知字段。' }
  const lead = validateLeadSessionId(body.leadSessionId)
  if (!lead.ok) return { error: lead.message }
  const mutation = validateMutationId(body.clientMutationId)
  if (!mutation.ok) return { error: mutation.message }
  if (!validateDigest(body.planDigest)) return { error: 'planDigest 必须是预览返回的 64 位小写 SHA-256。' }
  return {
    rows: body.rows,
    leadSessionId: lead.value,
    clientMutationId: mutation.value,
    planDigest: body.planDigest,
  }
}

export function parseStatusBody(rawBody) {
  if (!isRecord(rawBody) || Object.keys(rawBody).length !== 1 || !Object.hasOwn(rawBody, 'clientMutationId')) {
    return { error: '状态请求必须只包含 clientMutationId。' }
  }
  const mutation = validateMutationId(rawBody.clientMutationId)
  if (!mutation.ok) return { error: mutation.message }
  return { clientMutationId: mutation.value }
}

export function parseAdoptBody(rawBody) {
  if (!isRecord(rawBody)) return { error: '请求体必须是 JSON 对象。' }
  const allowed = new Set(['clientMutationId', 'rowId'])
  if (Object.keys(rawBody).some((key) => !allowed.has(key))) return { error: '采用请求包含未知字段。' }
  const mutation = validateMutationId(rawBody.clientMutationId)
  if (!mutation.ok) return { error: mutation.message }
  if (typeof rawBody.rowId !== 'string' || !rawBody.rowId.trim() || rawBody.rowId.length > 80 ||
      /[\u0000-\u001f\u007f]/.test(rawBody.rowId)) {
    return { error: 'rowId 无效。' }
  }
  return { clientMutationId: mutation.value, rowId: rawBody.rowId.trim() }
}

export function publicPlanPreview(normalization, live, leadSessionId) {
  return {
    valid: live.valid,
    contractVersion: STUDIO_CONTRACT_VERSION,
    planDigest: planDigest(normalization, leadSessionId),
    rows: live.rows.map((row) => ({
      rowId: row.rowId,
      actionId: row.actionId,
      label: row.label,
      valid: row.valid,
      issues: row.issues,
      ...(row.skill ? { skill: row.skill } : {}),
      ...(row.capability ? { capability: row.capability } : {}),
      ...(row.resolvedPresetId ? { resolvedPresetId: row.resolvedPresetId } : {}),
      ...(row.requiredTools ? { requiredTools: row.requiredTools } : {}),
    })),
    issues: live.issues,
    lead: live.lead,
    capacity: live.lead.capacity,
    limits: { maxRows: STUDIO_BATCH_MAX_ROWS },
  }
}

export function inputDigestOf(row) {
  const normalized = row.normalized
  return digestJson({
    actionId: normalized.actionId,
    input: normalized.input,
    instruction: normalized.instruction ?? null,
    references: studioBatchPromptReferences(normalized.references),
    dependsOn: normalized.dependsOn,
  })
}

export function newReceiptRow(row) {
  return {
    rowId: row.rowId,
    actionId: row.actionId,
    pageId: row.normalized.pageId,
    label: row.label ?? row.actionId,
    skill: { ...row.skill },
    presetId: row.resolvedPresetId,
    dependsOn: [...row.normalized.dependsOn],
    projectId: row.normalized.target.projectId ?? null,
    ...(row.normalized.target.deliverableRef
      ? { deliverableRef: row.normalized.target.deliverableRef }
      : {}),
    taskId: null,
    memberId: null,
    memberName: null,
    input: { ...row.normalized.input },
    inputDigest: inputDigestOf(row),
  }
}

export function publicReceipt(receipt) {
  const copy = structuredClone(receipt)
  if (Array.isArray(copy.rows)) for (const row of copy.rows) delete row.input
  return copy
}
