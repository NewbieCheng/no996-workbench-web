/**
 * P4-19 对应轮次回执、附件回读核验。
 */

import { CODEX_IMAGE_TOOL_NAME, parseCodexImageReceipt } from './codex-image-receipt.ts'
import { type Result, type ImageProPageId, pass, fail, isRecord, IMAGE_MEDIA_RE } from './image-generation-contract.ts'

// ── 3. 对应轮次回执与附件回读核验 ───────────────────────────────────────────

export interface ImageToolCall {
  readonly id: string; readonly name: string; readonly turnId?: string; readonly arguments?: Readonly<Record<string, unknown>>
}
export interface ImageToolResult {
  readonly toolCallId: string; readonly name?: string; readonly turnId?: string; readonly result: unknown; readonly isError?: boolean
}
export interface ImageRoundRecords {
  readonly turnId: string; readonly calls: readonly ImageToolCall[]; readonly results: readonly ImageToolResult[]
}
export interface ImageAttachmentReadback {
  readonly attachmentId: string; readonly mediaType: string; readonly bytes: number; readonly width: number; readonly height: number
  readonly readable: boolean; readonly spaceId: string; readonly projectId: string; readonly targetId: string
  readonly revision: number; readonly requestId?: string
}
export interface ImageRequestContext {
  readonly requestId: string; readonly spaceId: string; readonly projectId: string; readonly page: ImageProPageId
  readonly targetId: string; readonly index: number | null; readonly revision: number; readonly turnId: string
  readonly toolCallId: string; readonly size: string; readonly prompt: string
}
export interface VerifiedImage {
  readonly verificationId: string; readonly requestId: string; readonly turnId: string; readonly toolCallId: string
  readonly attachmentId: string; readonly mediaType: string; readonly bytes: number; readonly width: number; readonly height: number
  readonly size: string; readonly requestedModel: string; readonly reportedModel?: string
  readonly revision: number; readonly page: ImageProPageId; readonly projectId: string; readonly targetId: string
  readonly index: number | null; readonly simulated: false
}

/** 纯核验：本轮工具调用/结果 → 回执 → 回读附件；任何一项不符都拒绝，不自动采纳。 */
export function verifyImageReceiptForTarget(input: {
  readonly request: ImageRequestContext
  readonly round: ImageRoundRecords
  readonly attachment: ImageAttachmentReadback | null
}): Result<VerifiedImage> {
  const { request, round, attachment } = input
  if (!round || round.turnId !== request.turnId) {
    return fail('WRONG_ROUND', '回执不属于本次请求的轮次')
  }
  const calls = Array.isArray(round.calls) ? round.calls : []
  const matching = calls.filter((call) => {
    if (!call || call.name !== CODEX_IMAGE_TOOL_NAME) return false
    if (call.turnId !== undefined && call.turnId !== request.turnId) return false
    if (request.toolCallId) return call.id === request.toolCallId
    return call.arguments?.requestId === request.requestId
  })
  if (matching.length === 0) return fail('TOOL_CALL_MISMATCH', '本轮未找到本次请求的 codex_image_generate 调用')
  if (matching.length > 1) return fail('TOOL_CALL_AMBIGUOUS', '本轮存在多个候选工具调用，无法确认归属')
  const call = matching[0]
  if (call.arguments?.requestId !== undefined && call.arguments.requestId !== request.requestId) {
    return fail('WRONG_REQUEST', '工具调用参数中的 requestId 与当前请求不一致')
  }
  if (call.arguments?.targetId !== undefined && call.arguments.targetId !== request.targetId) {
    return fail('WRONG_TARGET', '工具调用参数中的目标与当前单张不一致')
  }
  const results = (Array.isArray(round.results) ? round.results : []).filter((result) => result?.toolCallId === call.id)
  if (results.length === 0) return fail('TOOL_RESULT_MISSING', '本轮缺少该工具调用的结果')
  if (results.length > 1) return fail('TOOL_RESULT_AMBIGUOUS', '该工具调用存在多个结果，无法确认')
  const record = results[0]
  if (record.turnId !== undefined && record.turnId !== request.turnId) return fail('WRONG_ROUND', '工具结果不属于本次请求的轮次')
  if (record.name !== undefined && record.name !== CODEX_IMAGE_TOOL_NAME) return fail('TOOL_NAME_MISMATCH', '工具结果名称不是 codex_image_generate')
  if (record.isError === true) return fail('TOOL_RESULT_ERROR', '工具调用返回错误，没有可用回执')
  let payload: unknown = record.result
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload) } catch { return fail('TEXT_ONLY_RESULT', '工具只返回文字，不是可核验的图片回执') }
  }
  if (!isRecord(payload)) return fail('TEXT_ONLY_RESULT', '工具未返回结构化图片回执')
  if (typeof payload.text === 'string' && !payload.image) return fail('TEXT_ONLY_RESULT', '工具只返回文字，不是可核验的图片回执')
  const parsed = parseCodexImageReceipt(payload)
  if (!parsed.ok) return fail(parsed.code, parsed.message)
  const receipt = parsed.receipt
  if (receipt.simulated === true) return fail('SIMULATED_RECEIPT', '模拟回执不是正式交付，不能预览或采纳')
  if (!attachment) return fail('ATTACHMENT_MISSING', '缺少附件回读，不能核对成品')
  if (attachment.readable !== true) return fail('ATTACHMENT_UNREADABLE', '附件不可读，不能登记为正式成品')
  if (attachment.spaceId !== request.spaceId) return fail('ATTACHMENT_WRONG_SPACE', '附件不属于当前空间')
  if (attachment.projectId !== request.projectId) return fail('ATTACHMENT_WRONG_PROJECT', '附件不属于当前作品')
  if (attachment.targetId !== request.targetId) return fail('ATTACHMENT_WRONG_TARGET', '附件不属于当前单张或分屏')
  if (attachment.revision !== request.revision) return fail('ATTACHMENT_WRONG_REVISION', '附件属于旧修订，需按当前修订重新确认')
  if (attachment.requestId !== undefined && attachment.requestId !== request.requestId) {
    return fail('ATTACHMENT_WRONG_REQUEST', '附件属于另一次请求')
  }
  if (attachment.attachmentId.toLowerCase() !== receipt.attachmentId) return fail('ATTACHMENT_ID_MISMATCH', '附件 ID 与回执不一致')
  if (!IMAGE_MEDIA_RE.test(attachment.mediaType) || attachment.mediaType.toLowerCase() !== receipt.mediaType.toLowerCase()) {
    return fail('ATTACHMENT_MEDIA_TYPE_MISMATCH', '附件媒体类型与回执不一致')
  }
  if (!Number.isSafeInteger(attachment.bytes) || attachment.bytes <= 0 || attachment.bytes !== receipt.bytes) {
    return fail('ATTACHMENT_BYTES_MISMATCH', '附件字节数与回执不一致')
  }
  const { width, height } = attachment
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    return fail('ATTACHMENT_SIZE_INVALID', '附件宽高无效')
  }
  const actualSize = `${width}x${height}`
  if (receipt.size !== 'unknown' && receipt.size !== actualSize) return fail('ATTACHMENT_SIZE_MISMATCH', '附件尺寸与回执不一致')
  if (actualSize !== request.size) return fail('RECEIPT_SIZE_MISMATCH', '实际图片尺寸与本次确认的尺寸不一致')
  return pass(Object.freeze({
    verificationId: `verified:${request.requestId}:${call.id}:${receipt.attachmentId}:r${request.revision}`,
    requestId: request.requestId, turnId: request.turnId, toolCallId: call.id,
    attachmentId: receipt.attachmentId, mediaType: attachment.mediaType.toLowerCase(), bytes: receipt.bytes,
    width, height, size: actualSize, requestedModel: receipt.requestedModel,
    ...(receipt.reportedModel ? { reportedModel: receipt.reportedModel } : {}),
    revision: request.revision, page: request.page, projectId: request.projectId, targetId: request.targetId,
    index: request.index, simulated: false,
  }))
}
