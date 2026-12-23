/**
 * Pure configuration and projection helpers for the Studio delivery ledger.
 * The creative page history remains the owner of delivered text; these
 * helpers only derive lightweight notification metadata and evidence checks.
 */
import { createHash } from 'node:crypto'
import { STUDIO_SKILLS } from '../../../../shared/studio-skill-manifest.ts'
import { studioDeliveryPageLabel } from '../../../../shared/studio-delivery.ts'

export const MAX_DELIVERIES = 500
export const MAX_PENDING = 30
export const CHILD_PAGE_MAX = 400
export const RECONCILE_INTERVAL_MS = 1800 // read-only coalescing while a client polls
export const MAX_CONTENT = 48000

export const ok = (data) => ({ status: 200, body: { ok: true, data } })
export const fail = (status, code, message) => ({
  status,
  body: { ok: false, error: { code, message, action: 'review' } },
})

export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function modelOf(projection) {
  const selection = projection?.values?.modelSelection
  const used = selection?.lastUsed ?? selection?.next ?? null
  return used?.provider && used?.model ? { provider: String(used.provider), model: String(used.model) } : null
}

export function listOf(value) {
  return Array.isArray(value) ? value : []
}

export function cleanEvidence(actualSkill, manifest, binding) {
  if (!isRecord(actualSkill) || typeof actualSkill.content !== 'string' || !actualSkill.content) return null
  const contentHash = sha256(actualSkill.content)
  // The delivered skill must be the pinned manifest, not a mismatched version.
  const current = STUDIO_SKILLS.find((item) => item.name === manifest.name)
  if (!current || current.version !== manifest.version || current.contentHash !== contentHash) return null
  return { ...actualSkill, name: manifest.name, version: current.version, contentHash, binding }
}

export function deliveryIdFor(root, task, ownerId, answerSeq) {
  return `dlv-${sha256(`${root.id}|${task.id}|${ownerId}|${answerSeq}`).slice(0, 32)}`
}

export function deliveryTitleFor(task, binding) {
  return (typeof task.subject === 'string' && task.subject.trim()
    ? task.subject.trim() : binding.action.label).slice(0, 120)
}

export function deliverySummary(content) {
  return content.replace(/\s+/g, ' ').trim().slice(0, 180)
}

/**
 * Structured pages consume JSON fields when present; other actions keep the
 * full validated text as a readable candidate. Unstructured text is never a
 * reason to reject a real candidate, nor does it fabricate parsed fields.
 */
export function buildDeliveryItems(content) {
  let items = [content]
  try {
    const parsed = JSON.parse(content)
    if (Array.isArray(parsed)) {
      const list = parsed.filter((item) => typeof item === 'string' && item.trim())
      if (list.length) items = list
    } else if (isRecord(parsed)) {
      const list = Object.values(parsed).flatMap((value) =>
        Array.isArray(value) ? value : typeof value === 'string' ? [value] : [])
        .filter((item) => typeof item === 'string' && item.trim())
      if (list.length) items = list
    }
  } catch { /* readable text is valid for freeform specialists; no fake parsed data */ }
  return items
}

export function publicDelivery(meta, historyId, createdAt) {
  return {
    id: meta.id,
    pageId: meta.pageId,
    pageLabel: studioDeliveryPageLabel(meta.pageId),
    title: meta.title,
    summary: meta.summary,
    createdAt,
    status: meta.status === 'viewed' ? 'viewed' : 'unread',
    ...(meta.adoptedAt ? { adoptedAt: meta.adoptedAt } : {}),
    rootSessionId: meta.rootSessionId,
    memberId: meta.memberId,
    memberName: meta.memberName,
    taskId: meta.taskId,
    ...(typeof meta.taskRevision === 'number' ? { taskRevision: meta.taskRevision } : {}),
    actionId: meta.actionId,
    skillName: meta.skillName,
    skillVersion: meta.skillVersion,
    contentHash: meta.contentHash,
    seq: meta.seq,
    ...(typeof meta.turn === 'number' ? { turn: meta.turn } : {}),
    historyId,
  }
}
