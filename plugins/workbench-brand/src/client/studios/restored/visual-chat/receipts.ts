/**
 * Pure evidence extraction and attachment verification for the three visual
 * pages' real image results.
 *
 * This module never renders chat, sends prompts, reads credentials, or talks
 * to a model. It only reads durable official DSH session events:
 * - a `tool/call` must name `codex_image_generate`;
 * - the matching `tool/result` (by toolCallId) may be an error or contain a
 *   rendered `image` content block carrying the durable attachment reference;
 * - receipts are parsed with the repository's `shared/codex-image-receipt.ts`;
 * - attachment bytes are checked against the reference, the declared size,
 *   the image magic bytes and the content-addressed sha256 attachment id.
 *
 * Simulated receipts (`simulated: true`) are rejected: they exist only for
 * offline tests and must never appear as a finished visual result.
 */
import {
  CODEX_IMAGE_TOOL_NAME,
  classifyCodexImageError,
  parseCodexImageReceipt,
  type CodexImageErrorKind,
  type CodexImageReceipt,
} from '../../../../../../../shared/codex-image-receipt.ts'

export const VISUAL_IMAGE_MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const
export const MAX_VERIFIED_IMAGE_BYTES = 48 * 1024 * 1024
const ATTACHMENT_ID_RE = /^sha256:[0-9a-f]{64}$/
const MAX_NAME_LENGTH = 256

export interface ImageAttachmentRefLite {
  readonly attachmentId: string
  readonly mediaType: string
  readonly bytes: number
  readonly width: number
  readonly height: number
  readonly name?: string
}

export interface VerifiedImageReturn {
  readonly attachment: ImageAttachmentRefLite
  readonly receipt: CodexImageReceipt
  readonly toolCallId: string
  readonly turn?: number
  readonly seq?: number
}

export type VisualImageIssueKind = CodexImageErrorKind | 'unverified' | 'attachment_unreadable'

export interface VisualImageIssue {
  readonly kind: VisualImageIssueKind
  readonly message: string
  readonly toolCallId?: string
  readonly turn?: number
  readonly seq?: number
}

export interface ExtractedImageEvidence {
  readonly images: readonly VerifiedImageReturn[]
  readonly failures: readonly VisualImageIssue[]
  /** Complete image references attached to real user messages in this session. */
  readonly referenceImages: readonly ImageAttachmentRefLite[]
  /** Highest event seq observed in the fed records (for turn-end bookkeeping). */
  readonly latestSeq?: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

function innerEvent(record: unknown): Record<string, unknown> | null {
  if (!isRecord(record)) return null
  const event = isRecord(record.event) ? record.event : record
  return typeof event.type === 'string' ? event : null
}

function mediaTypeOf(value: unknown): string | null {
  const mediaType = typeof value === 'string' ? value.toLowerCase() : ''
  return (VISUAL_IMAGE_MEDIA_TYPES as readonly string[]).includes(mediaType) ? mediaType : null
}

/**
 * Accept only a complete official image reference. Display fields stay as
 * supplied; the durable identity is always `sha256:<64 lowercase hex>`.
 */
export function validateImageAttachmentRef(raw: unknown): ImageAttachmentRefLite | null {
  if (!isRecord(raw)) return null
  const attachmentId = nonEmptyString(raw.attachmentId)
  const mediaType = mediaTypeOf(raw.mediaType)
  if (!attachmentId || !ATTACHMENT_ID_RE.test(attachmentId) || !mediaType) return null
  if (!isPositiveInteger(raw.bytes) || raw.bytes > MAX_VERIFIED_IMAGE_BYTES) return null
  if (!isPositiveInteger(raw.width) || !isPositiveInteger(raw.height)) return null
  if (raw.name !== undefined && (typeof raw.name !== 'string' || raw.name.length > MAX_NAME_LENGTH)) return null
  return {
    attachmentId,
    mediaType,
    bytes: raw.bytes,
    width: raw.width,
    height: raw.height,
    ...(typeof raw.name === 'string' && raw.name.length > 0 ? { name: raw.name } : {}),
  }
}

function sameAttachmentRef(a: ImageAttachmentRefLite, b: ImageAttachmentRefLite): boolean {
  return a.attachmentId === b.attachmentId
    && a.mediaType === b.mediaType
    && a.bytes === b.bytes
    && a.width === b.width
    && a.height === b.height
    && (a.name === undefined || b.name === undefined || a.name === b.name)
}

function messageContent(data: Record<string, unknown>): readonly unknown[] {
  const message = isRecord(data.message) ? data.message : data
  return Array.isArray(message.content) ? message.content : []
}

function joinTextParts(content: readonly unknown[]): string {
  const lines: string[] = []
  for (const block of content) {
    if (isRecord(block) && block.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
      lines.push(block.text.trim())
    }
  }
  return lines.join('\n')
}

interface ToolCallInfo {
  readonly name: string
  readonly turn?: number
  readonly seq?: number
}

/**
 * Extract only real, verified `codex_image_generate` image returns from the
 * durable event records of one official session.
 */
export function extractImageEvidence(records: readonly unknown[]): ExtractedImageEvidence {
  const calls = new Map<string, ToolCallInfo>()
  const images: VerifiedImageReturn[] = []
  const failures: VisualImageIssue[] = []
  const referenceImages: ImageAttachmentRefLite[] = []
  const seenReferenceIds = new Set<string>()
  let latestSeq: number | undefined

  // Tool results can only be attributed deterministically when their call is
  // present in the observed history. Calls/results are joined by toolCallId.
  for (const record of records) {
    const event = innerEvent(record)
    if (!event) continue
    const seq = typeof event.seq === 'number' && Number.isFinite(event.seq) ? event.seq : undefined
    if (seq !== undefined && (latestSeq === undefined || seq > latestSeq)) latestSeq = seq
    const data = isRecord(event.data) ? event.data : {}

    if (event.type === 'tool/call') {
      const callId = nonEmptyString(data.callId)
      const name = nonEmptyString(data.name)
      if (callId && name) {
        calls.set(callId, {
          name,
          ...(typeof data.turn === 'number' && Number.isFinite(data.turn) ? { turn: data.turn } : {}),
          ...(seq !== undefined ? { seq } : {}),
        })
      }
      continue
    }

    if (event.type === 'user/message') {
      for (const block of messageContent(data)) {
        if (!isRecord(block) || block.type !== 'image') continue
        const attachment = validateImageAttachmentRef(block.attachment)
        if (!attachment || seenReferenceIds.has(attachment.attachmentId)) continue
        seenReferenceIds.add(attachment.attachmentId)
        referenceImages.push(attachment)
      }
      continue
    }

    if (event.type !== 'tool/result') continue
    const message = isRecord(data.message) ? data.message : {}
    const toolCallId = nonEmptyString(message.toolCallId)
    if (!toolCallId) continue
    const call = calls.get(toolCallId)
    if (!call || call.name !== CODEX_IMAGE_TOOL_NAME) continue

    const content = messageContent(data)
    const base = {
      toolCallId,
      ...(typeof data.turn === 'number' && Number.isFinite(data.turn)
        ? { turn: data.turn }
        : call.turn !== undefined ? { turn: call.turn } : {}),
      ...(seq !== undefined ? { seq } : {}),
    }

    if (message.isError === true || data.isError === true) {
      const reason = [joinTextParts(content), ...(Array.isArray(data.error) ? [] : [])].filter(Boolean).join('\n')
        || (typeof data.error === 'string' ? data.error : '')
        || 'codex_image_generate 调用失败。'
      const info = classifyCodexImageError(reason)
      failures.push({ kind: info.kind === 'unknown' ? 'unknown' : info.kind, message: info.message, ...base })
      continue
    }

    if (data.simulated === true) {
      failures.push({ kind: 'unverified', message: '检测到模拟回执（simulated），已忽略，不会作为成品显示。', ...base })
      continue
    }

    let accepted = 0
    for (const block of content) {
      if (!isRecord(block) || block.type !== 'image') continue
      const attachment = validateImageAttachmentRef(block.attachment)
      if (!attachment) {
        failures.push({ kind: 'unverified', message: '官方工具返回的图片附件引用不完整，未展示。', ...base })
        continue
      }
      const parsed = parseCodexImageReceipt({ image: attachment, requestedModel: 'unknown' })
      if (!parsed.ok) {
        failures.push({ kind: 'unverified', message: parsed.message || '生图回执校验失败，未展示。', ...base })
        continue
      }
      if (parsed.receipt.simulated === true) {
        failures.push({ kind: 'unverified', message: '检测到模拟回执（simulated），已忽略，不会作为成品显示。', ...base })
        continue
      }
      if (parsed.receipt.attachmentId !== attachment.attachmentId) {
        failures.push({ kind: 'unverified', message: '回执附件标识与图片引用不一致，未展示。', ...base })
        continue
      }
      // The shared parser only requires bytes > 0; a displayable image also
      // needs concrete dimensions so the page never guesses a layout.
      images.push({ attachment, receipt: parsed.receipt, ...base })
      accepted += 1
    }

    if (accepted === 0 && !content.some((block) => isRecord(block) && block.type === 'image')) {
      failures.push({
        kind: 'unverified',
        message: 'codex_image_generate 已返回，但没有可核验的图片附件；已忽略该结果。',
        ...base,
      })
    }
  }

  return {
    images,
    failures,
    referenceImages,
    ...(latestSeq !== undefined ? { latestSeq } : {}),
  }
}

/** Latest verified return by durable event sequence, or null for an empty list. */
export function latestVerifiedImage(images: readonly VerifiedImageReturn[]): VerifiedImageReturn | null {
  if (images.length === 0) return null
  let latest = images[images.length - 1]!
  for (const image of images) {
    if ((image.seq ?? -1) > (latest.seq ?? -1)) latest = image
  }
  return latest
}

/** Media type from real file magic bytes; never trusts a filename or URL. */
export function sniffImageMediaType(bytes: Uint8Array): string | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png'
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'image/gif'
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp'
  return null
}

export function base64ToBytes(base64: unknown): Uint8Array | null {
  if (typeof base64 !== 'string' || base64.length === 0) return null
  try {
    const decoder = typeof globalThis.atob === 'function'
      ? globalThis.atob(base64)
      : null
    if (decoder === null) return null
    const bytes = new Uint8Array(decoder.length)
    for (let i = 0; i < decoder.length; i += 1) bytes[i] = decoder.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

export async function sha256Hex(bytes: Uint8Array): Promise<string | null> {
  const subtle = (globalThis.crypto as Crypto | undefined)?.subtle
  if (!subtle || typeof subtle.digest !== 'function') return null
  try {
    const copy = new Uint8Array(bytes.byteLength)
    copy.set(bytes)
    const digest = await subtle.digest('SHA-256', copy.buffer)
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  } catch {
    return null
  }
}

export type AttachmentLoadResult =
  | { readonly ok: true; readonly bytes: Uint8Array; readonly digestVerified: boolean }
  | { readonly ok: false; readonly code: string; readonly message: string }

/**
 * Verify the official `session/attachment` response against the receipt-backed
 * reference before any bytes may be shown or downloaded.
 */
export function verifyAttachmentResponse(
  ref: ImageAttachmentRefLite,
  response: unknown,
  digestHex?: string | null,
): AttachmentLoadResult {
  if (!isRecord(response)) {
    return { ok: false, code: 'INVALID_RESPONSE', message: '附件读取响应无效，未展示。' }
  }
  const returnedRef = validateImageAttachmentRef(response.attachment)
  if (!returnedRef || !sameAttachmentRef(ref, returnedRef)) {
    return { ok: false, code: 'ATTACHMENT_MISMATCH', message: '附件响应的引用与回执不一致，未展示。' }
  }
  const bytes = base64ToBytes(response.data)
  if (!bytes) return { ok: false, code: 'INVALID_BASE64', message: '附件内容不是有效的图片字节，未展示。' }
  if (bytes.byteLength !== ref.bytes) {
    return { ok: false, code: 'BYTES_MISMATCH', message: '附件字节数与回执不一致，未展示。' }
  }
  if (sniffImageMediaType(bytes) !== ref.mediaType) {
    return { ok: false, code: 'MEDIA_MISMATCH', message: '附件内容与声明的图片类型不一致，未展示。' }
  }
  if (typeof digestHex === 'string' && digestHex.length === 64) {
    const expected = ref.attachmentId.slice('sha256:'.length)
    if (digestHex.toLowerCase() !== expected) {
      return { ok: false, code: 'DIGEST_MISMATCH', message: '附件内容的 SHA-256 与回执标识不一致，未展示。' }
    }
    return { ok: true, bytes, digestVerified: true }
  }
  return { ok: true, bytes, digestVerified: false }
}

export function extensionForMediaType(mediaType: string): string {
  switch (mediaType) {
    case 'image/png': return 'png'
    case 'image/jpeg': return 'jpg'
    case 'image/webp': return 'webp'
    case 'image/gif': return 'gif'
    default: return 'img'
  }
}

export function downloadFileName(pageId: string, version: number, mediaType: string): string {
  const safePage = pageId.replace(/[^a-z0-9-]/gi, '-')
  return `no996-${safePage}-v${Math.max(1, Math.floor(version))}.${extensionForMediaType(mediaType)}`
}

export function formatImageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '未知大小'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
