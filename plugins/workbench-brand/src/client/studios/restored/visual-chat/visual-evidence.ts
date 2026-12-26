/**
 * Durable, serializable references to verified visual images.
 *
 * The official session owns the bytes. Business history only stores the
 * verified attachment reference + receipt + source (session/turn/seq); it
 * never stores blob URLs, base64, local absolute paths or a rendered copy.
 * References (poster-remake) stay in a separate `quotes` list and never enter
 * the output list.
 */
import {
  parseCodexImageReceipt,
  type CodexImageReceipt,
} from '../../../../../../../shared/codex-image-receipt.ts'
import type { DemoGallery } from '../../../../../../../shared/demo-lingzhi.ts'
import {
  formatImageBytes,
  validateImageAttachmentRef,
  type ImageAttachmentRefLite,
  type VerifiedImageReturn,
} from './receipts.ts'

export type VisualEvidenceKind = 'output' | 'reference'
export type VisualPageKind = 'product-images' | 'posters' | 'poster-remake' | 'detail-page'

export interface VisualVerifiedEvidence {
  readonly kind: VisualEvidenceKind
  readonly attachment: ImageAttachmentRefLite
  readonly receipt: CodexImageReceipt
  readonly toolCallId: string
  readonly turn?: number
  readonly seq?: number
  readonly sessionId: string
  /** Human-readable title for history preview (never a raw id). */
  readonly title: string
  /** Human-readable provenance line for history preview. */
  readonly summary: string
}

export interface VisualEvidenceFields {
  /** Verified outputs, newest last. History/export only. */
  readonly results?: readonly VisualVerifiedEvidence[]
  /** Verified authorized references (poster-remake), read-only evidence. */
  readonly quotes?: readonly VisualVerifiedEvidence[]
  /** 用户提供文档的示例图库；与官方回执证据分字段保存，永不填入 results。 */
  readonly demo?: DemoGallery
}

export interface VisualEvidenceSnapshot {
  readonly sessionId: string | null
  readonly restoring: boolean
  readonly gateRequired: boolean
  readonly gateMet: boolean
  readonly confirmRights: boolean
  readonly outputs: readonly VerifiedImageReturn[]
  readonly references: readonly VerifiedImageReturn[]
}

export interface VisualEvidenceSource {
  readonly kind: 'manual'
  readonly sessionId?: string
  readonly turn?: number
  readonly seq?: number
}

export interface VisualExportScreen {
  readonly title?: string
  readonly role?: string
  readonly needsImage?: boolean
  readonly copy?: string
}

export interface VisualDraftExportInput {
  readonly pageId: VisualPageKind
  readonly pageLabel: string
  readonly plan: string
  readonly results: readonly VisualVerifiedEvidence[]
  readonly quotes: readonly VisualVerifiedEvidence[]
  readonly screens?: readonly VisualExportScreen[]
  readonly liveSessionId?: string | null
  readonly generatedAt?: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/** Strip local absolute paths before anything crosses into business history. */
export function sanitizeEvidenceReceipt(receipt: CodexImageReceipt): CodexImageReceipt {
  const copy: { -readonly [K in keyof CodexImageReceipt]: CodexImageReceipt[K] } = { ...receipt }
  delete copy.localPath
  return copy
}

function evidenceTitle(
  kind: VisualEvidenceKind,
  attachment: ImageAttachmentRefLite,
  turn?: number,
  seq?: number,
): string {
  const parts = [
    kind === 'reference' ? '授权参考图（只读依据）' : '已核验图片',
    `${attachment.width}×${attachment.height}`,
  ]
  if (turn !== undefined) parts.push(`第 ${turn} 回合`)
  if (seq !== undefined) parts.push(`事件 ${seq}`)
  return parts.join(' · ')
}

function evidenceSummary(attachment: ImageAttachmentRefLite, receipt: CodexImageReceipt): string {
  const model = receipt.requestedModel && receipt.requestedModel !== 'unknown'
    ? `模型 ${receipt.requestedModel}`
    : ''
  return [
    attachment.mediaType,
    formatImageBytes(attachment.bytes),
    `回执附件 ${attachment.attachmentId.slice(0, 19)}…`,
    model,
  ].filter(Boolean).join(' · ')
}

function evidenceOf(
  kind: VisualEvidenceKind,
  attachment: ImageAttachmentRefLite,
  receipt: CodexImageReceipt,
  toolCallId: string,
  sessionId: string,
  turn?: number,
  seq?: number,
): VisualVerifiedEvidence {
  return {
    kind,
    attachment,
    receipt,
    toolCallId,
    ...(turn !== undefined ? { turn } : {}),
    ...(seq !== undefined ? { seq } : {}),
    sessionId,
    title: evidenceTitle(kind, attachment, turn, seq),
    summary: evidenceSummary(attachment, receipt),
  }
}

/** Convert a live, already verified image into the serializable history shape. */
export function toVerifiedEvidence(
  image: VerifiedImageReturn,
  sessionId: string,
  kind: VisualEvidenceKind,
): VisualVerifiedEvidence | null {
  const id = sessionId.trim()
  if (!id) return null
  const attachment = validateImageAttachmentRef(image.attachment)
  if (!attachment) return null
  const receipt = sanitizeEvidenceReceipt(image.receipt)
  if (receipt.simulated === true) return null
  if (receipt.attachmentId !== attachment.attachmentId) return null
  const toolCallId = nonEmptyString(image.toolCallId)
  if (!toolCallId) return null
  return evidenceOf(kind, attachment, receipt, toolCallId, id, finiteNumber(image.turn), finiteNumber(image.seq))
}

/** Re-validate a stored reference; invalid or simulated evidence is dropped. */
export function normalizeVerifiedEvidence(raw: unknown): VisualVerifiedEvidence | null {
  if (!isRecord(raw)) return null
  const attachment = validateImageAttachmentRef(raw.attachment)
  if (!attachment) return null
  const rawReceipt = isRecord(raw.receipt) ? raw.receipt : {}
  const storedReceiptId = typeof rawReceipt.attachmentId === 'string'
    ? rawReceipt.attachmentId.trim().toLowerCase()
    : ''
  if (storedReceiptId && storedReceiptId !== attachment.attachmentId) return null
  const storedBytes = finiteNumber(rawReceipt.bytes)
  if (storedBytes !== undefined && storedBytes !== attachment.bytes) return null
  const storedMediaType = typeof rawReceipt.mediaType === 'string' ? rawReceipt.mediaType.toLowerCase() : ''
  if (storedMediaType && storedMediaType !== attachment.mediaType) return null
  const parsed = parseCodexImageReceipt({
    image: attachment,
    requestedModel: rawReceipt.requestedModel,
    reportedModel: rawReceipt.reportedModel,
    requestedSize: rawReceipt.requestedSize,
    quality: rawReceipt.quality,
    background: rawReceipt.background,
    size: rawReceipt.size,
    simulated: rawReceipt.simulated,
    ...(typeof rawReceipt.assetId === 'string' ? { original: { assetId: rawReceipt.assetId, width: attachment.width, height: attachment.height, mediaType: attachment.mediaType, bytes: attachment.bytes } } : {}),
  })
  if (!parsed.ok || parsed.receipt.simulated === true) return null
  if (parsed.receipt.attachmentId !== attachment.attachmentId) return null
  const sessionId = nonEmptyString(raw.sessionId)
  const toolCallId = nonEmptyString(raw.toolCallId)
  if (!sessionId || !toolCallId) return null
  const kind: VisualEvidenceKind = raw.kind === 'reference' ? 'reference' : 'output'
  return evidenceOf(
    kind,
    attachment,
    sanitizeEvidenceReceipt(parsed.receipt),
    toolCallId,
    sessionId,
    finiteNumber(raw.turn),
    finiteNumber(raw.seq),
  )
}

/** Normalize one list while forcing its kind (references can never become outputs). */
export function normalizeEvidenceList(
  raw: unknown,
  kind: VisualEvidenceKind,
): readonly VisualVerifiedEvidence[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const items: VisualVerifiedEvidence[] = []
  for (const entry of raw) {
    const normalized = normalizeVerifiedEvidence(entry)
    // Never relabel a reference as an output or vice versa.
    if (!normalized || normalized.kind !== kind) continue
    if (seen.has(normalized.attachment.attachmentId)) continue
    seen.add(normalized.attachment.attachmentId)
    items.push(normalized)
  }
  return items
}

function dedupeEvidence(items: readonly VisualVerifiedEvidence[]): readonly VisualVerifiedEvidence[] {
  const seen = new Set<string>()
  const unique: VisualVerifiedEvidence[] = []
  for (const item of items) {
    if (seen.has(item.attachment.attachmentId)) continue
    seen.add(item.attachment.attachmentId)
    unique.push(item)
  }
  return unique
}

function sameEvidence(
  left: readonly VisualVerifiedEvidence[] | undefined,
  right: readonly VisualVerifiedEvidence[] | undefined,
): boolean {
  const a = left ?? []
  const b = right ?? []
  if (a.length !== b.length) return false
  return a.every((item, index) => {
    const other = b[index]
    return other !== undefined
      && item.kind === other.kind
      && item.sessionId === other.sessionId
      && item.toolCallId === other.toolCallId
      && item.turn === other.turn
      && item.seq === other.seq
      && item.attachment.attachmentId === other.attachment.attachmentId
  })
}

/**
 * Keep the draft's evidence aligned with the live official session.
 *
 * - Unauthorized poster-remake (rights/reference missing): clear both lists.
 * - Unbound or restoring session: keep the last saved snapshot untouched.
 * - Bound and loaded: replace both lists with exactly this session's visible
 *   evidence so outputs from two sessions can never be mixed.
 */
export function syncVisualEvidence<T extends VisualEvidenceFields>(
  draft: T,
  snapshot: VisualEvidenceSnapshot,
): T {
  if (snapshot.gateRequired && !snapshot.gateMet) {
    if ((draft.results?.length ?? 0) === 0 && (draft.quotes?.length ?? 0) === 0) return draft
    return { ...draft, results: [], quotes: [] }
  }
  const sessionId = snapshot.sessionId?.trim()
  if (!sessionId || snapshot.restoring) return draft
  const results = dedupeEvidence(snapshot.outputs
    .map((image) => toVerifiedEvidence(image, sessionId, 'output'))
    .filter((item): item is VisualVerifiedEvidence => item !== null))
  const quotes = dedupeEvidence((snapshot.gateRequired && snapshot.confirmRights ? snapshot.references : [])
    .map((image) => toVerifiedEvidence(image, sessionId, 'reference'))
    .filter((item): item is VisualVerifiedEvidence => item !== null))
  if (sameEvidence(draft.results, results) && sameEvidence(draft.quotes, quotes)) return draft
  return { ...draft, results, quotes }
}

/** Latest verified evidence by durable event sequence, if any. */
export function latestVisualEvidence(fields: VisualEvidenceFields): VisualVerifiedEvidence | null {
  let latest: VisualVerifiedEvidence | null = null
  for (const item of [...(fields.results ?? []), ...(fields.quotes ?? [])]) {
    if (!latest || (item.seq ?? -1) > (latest.seq ?? -1)) latest = item
  }
  return latest
}

/** History source for a manual save: real session/turn/seq when evidence exists. */
export function visualEvidenceSource(
  fields: VisualEvidenceFields,
  liveSessionId: string | null | undefined,
): VisualEvidenceSource {
  const latest = latestVisualEvidence(fields)
  const sessionId = nonEmptyString(liveSessionId) ?? latest?.sessionId
  return {
    kind: 'manual',
    ...(sessionId ? { sessionId } : {}),
    ...(latest?.turn !== undefined ? { turn: latest.turn } : {}),
    ...(latest?.seq !== undefined ? { seq: latest.seq } : {}),
  }
}

function shortSessionId(sessionId: string): string {
  const value = sessionId.trim()
  return value.length > 8 ? `${value.slice(0, 8)}…` : value
}

function evidenceLines(item: VisualVerifiedEvidence, index: number): string[] {
  return [
    `${index + 1}. ${item.title}`,
    `   - ${item.summary}`,
    `   - 来源会话：${shortSessionId(item.sessionId)}${item.turn !== undefined ? ` · 第 ${item.turn} 回合` : ''}${item.seq !== undefined ? ` · 事件 ${item.seq}` : ''}`,
  ]
}

/**
 * Honest, text-only export of the current draft. It lists verified image
 * references (never unverified bytes or a stitched long image) and names every
 * planned detail-page screen as unbound when no screen↔image binding exists.
 */
export function buildVisualDraftExport(input: VisualDraftExportInput): string {
  const lines: string[] = []
  lines.push(`# ${input.pageLabel} · 当前稿导出`)
  lines.push('')
  lines.push('> 本导出只包含当前文字方案、已核验图片引用与授权参考图引用；不包含未核验图片、截图、蒙版或拼图。')
  lines.push('')
  lines.push('## 文字方案')
  lines.push(input.plan.trim() || '（未填写）')
  lines.push('')
  lines.push(`## 已核验图片（${input.results.length} 张）`)
  if (input.results.length === 0) {
    lines.push('（暂无已核验图片）')
  } else {
    input.results.forEach((item, index) => lines.push(...evidenceLines(item, index)))
  }
  lines.push('')
  if (input.pageId === 'poster-remake') {
    lines.push(`## 授权参考图（只读依据，不计入成品；${input.quotes.length} 张）`)
    if (input.quotes.length === 0) {
      lines.push('（暂无授权参考图）')
    } else {
      input.quotes.forEach((item, index) => lines.push(...evidenceLines(item, index)))
    }
    lines.push('')
  }
  if (input.pageId === 'detail-page') {
    lines.push('## 分屏与缺屏')
    const screens = input.screens ?? []
    if (screens.length === 0) {
      lines.push('（尚未设置分屏提纲；无法确认整页是否完整，不声称完整。）')
    } else {
      lines.push(`计划 ${screens.length} 屏；当前已核验画面 ${input.results.length} 张。`)
      lines.push('当前记录未建立“画面 ↔ 分屏”的绑定，因此不能确认每张画面对应哪一屏，也不能确认整页已齐。以下分屏均未绑定已核验画面：')
      lines.push('')
      screens.forEach((screen, index) => {
        const title = screen.title?.trim() || `第 ${index + 1} 屏`
        const role = screen.role?.trim() ? `（${screen.role.trim()}）` : ''
        lines.push(`${index + 1}. ${title}${role} — 未绑定已核验画面`)
      })
      if (input.results.length < screens.length) {
        lines.push('')
        lines.push(`至少缺少 ${screens.length - input.results.length} 屏对应画面；但未建立绑定，无法确认具体缺哪几屏。`)
      }
    }
    lines.push('')
  }
  lines.push('## 来源')
  lines.push(`- 页面：${input.pageId}`)
  if (input.liveSessionId) lines.push(`- 当前官方会话：${shortSessionId(input.liveSessionId)}`)
  lines.push(`- 导出时间：${new Date(input.generatedAt ?? Date.now()).toLocaleString()}`)
  lines.push('')
  lines.push('> 导出仅为当前稿的文字与引用清单；图片本身请使用“下载当前”逐张下载已核验图片。')
  return lines.join('\n')
}
