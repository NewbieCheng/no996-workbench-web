/**
 * P3-13 证据核对：游标分页覆盖与本次尝试的 Skill/输出/附件回执校验。
 * 纯逻辑，附件访问由调用方注入；不调用模型、不读真实数据。
 */
import { CODEX_IMAGE_TOOL_NAME, parseCodexImageReceipt, type CodexImageReceipt } from '../../shared/codex-image-receipt.ts'
import { ResultHistoryError, failure, isRecord, positiveInt, sha256Hex, type AnyRecord, type AttachmentAccess, type AttachmentReader, type AttemptBinding, type EvidenceBundle, type EvidenceEvent, type EvidenceVerification, type HistoryPage, type HistoryPageReader, type HistoryRange, type HistoryReadResult, type ReadHistoryOptions, type VerifiedAttachment } from './result-history-model.ts'

export async function readHistoryPages(reader: HistoryPageReader, options: ReadHistoryOptions = {}): Promise<HistoryReadResult> {
  if (typeof reader !== 'function') throw new ResultHistoryError('INVALID_INPUT', '历史分页读取器必须是函数')
  const pageSize = positiveInt(options.pageSize, 200, 'pageSize'), maxPages = positiveInt(options.maxPages, 20, 'maxPages')
  const bySeq = new Map<number, EvidenceEvent>(), reasons: string[] = [], gaps: HistoryRange[] = [], seenCursors = new Set<string>()
  let pages = 0, cursor: string | null = null, hasMore = false, truncated = false, range: HistoryRange | null = null, lastTo: number | null = null
  const addReason = (reason: string): void => { if (!reasons.includes(reason)) reasons.push(reason) }
  const addGap = (gap: HistoryRange): void => { if (gap.fromSeq <= gap.toSeq && !gaps.some((g) => g.fromSeq === gap.fromSeq && g.toSeq === gap.toSeq)) gaps.push(gap) }
  for (let index = 0; index < maxPages; index += 1) {
    let page: HistoryPage | null | undefined
    try { page = await reader({ cursor, limit: pageSize }) } catch { addReason('PAGE_READ_FAILED'); break }
    if (!page || !Array.isArray(page.records)) { addReason('PAGE_UNAVAILABLE'); break }
    pages += 1
    const valid = page.records.filter((e): e is EvidenceEvent => isRecord(e) && typeof e.seq === 'number' && Number.isFinite(e.seq))
    for (const event of valid) if (!bySeq.has(event.seq)) bySeq.set(event.seq, event)
    const seqs = valid.map((e) => e.seq)
    const pageRange: HistoryRange | null = page.range && Number.isFinite(page.range.fromSeq) && Number.isFinite(page.range.toSeq) && page.range.fromSeq <= page.range.toSeq
      ? { fromSeq: page.range.fromSeq, toSeq: page.range.toSeq }
      : seqs.length ? { fromSeq: Math.min(...seqs), toSeq: Math.max(...seqs) } : null
    if (pageRange) {
      range = range ? { fromSeq: Math.min(range.fromSeq, pageRange.fromSeq), toSeq: Math.max(range.toSeq, pageRange.toSeq) } : pageRange
      lastTo = lastTo === null ? pageRange.toSeq : Math.max(lastTo, pageRange.toSeq)
    }
    if (Array.isArray(page.gaps) && page.gaps.length) { addReason('HISTORY_GAP'); for (const gap of page.gaps) addReason(`GAP:${String(gap).slice(0, 120)}`) }
    hasMore = page.hasMore === true
    if (!hasMore) break
    if (index + 1 >= maxPages) { truncated = true; addReason('PAGE_BUDGET_EXCEEDED'); break }
    const next = typeof page.nextCursor === 'string' && page.nextCursor ? page.nextCursor : null
    if (!next) { truncated = true; addReason('CURSOR_MISSING'); break }
    if (next === cursor || seenCursors.has(next)) { truncated = true; addReason('CURSOR_REPEATED'); break }
    if (cursor !== null) seenCursors.add(cursor)
    cursor = next
  }
  const records = [...bySeq.values()].sort((a, b) => a.seq - b.seq)
  if (!range && records.length) range = { fromSeq: records[0].seq, toSeq: records[records.length - 1].seq }
  // A page range is only a claim; every sequence inside the declared span
  // must actually be present, including across backward/overlapping pages.
  if (range) {
    let expected = range.fromSeq
    for (const event of records) {
      if (event.seq < expected) continue
      if (event.seq > expected) addGap({ fromSeq: expected, toSeq: event.seq - 1 })
      expected = event.seq + 1
      if (expected > range.toSeq) break
    }
    if (expected <= range.toSeq) addGap({ fromSeq: expected, toSeq: range.toSeq })
    if (gaps.length > 0) addReason('HISTORY_GAP')
  }
  if (hasMore) addReason('HAS_MORE')
  const complete = reasons.length === 0 && !hasMore
  return { records, coverage: { status: complete ? 'complete' : 'incomplete', pending: !complete, pages, records: records.length, range, hasMore, truncated, gaps, reasons } }
}

function eventData(event: EvidenceEvent): AnyRecord { return isRecord(event.data) ? event.data : {} }
function messageOf(event: EvidenceEvent): AnyRecord | null { const data = eventData(event); return isRecord(data.message) ? data.message : null }
function textOf(content: unknown): string {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content.filter((p): p is AnyRecord => isRecord(p) && p.type === 'text' && typeof p.text === 'string').map((p) => p.text as string).join('')
}
function eventBelongs(event: EvidenceEvent, attempt: AttemptBinding): boolean {
  const data = eventData(event), message = messageOf(event)
  const turn = typeof data.turn === 'number' ? data.turn : message && typeof message.turn === 'number' ? message.turn : undefined
  if (turn !== undefined && turn !== attempt.turn) return false
  const pairs: readonly [string, unknown][] = [['taskId', attempt.taskId], ['memberId', attempt.memberId], ['rootSessionId', attempt.rootSessionId], ['attemptId', attempt.attemptId], ['spaceId', attempt.spaceId]]
  for (const [key, expected] of pairs) { const actual = data[key] ?? message?.[key]; if (typeof actual === 'string' && actual !== expected) return false }
  return true
}
function toolResultCallId(event: EvidenceEvent): string | null {
  const data = eventData(event)
  const value = data.callId ?? data.toolCallId ?? (isRecord(data.message) ? data.message.toolCallId : undefined)
  return typeof value === 'string' && value ? value : null
}
function normalizeAttachmentId(value: string): string { const trimmed = value.trim().toLowerCase(); return trimmed.startsWith('sha256:') ? trimmed : `sha256:${trimmed}` }
interface CollectedImageReceipt { readonly receipt?: CodexImageReceipt; readonly callSeq: number; readonly resultSeq: number; readonly toolCallId: string }
function collectImageReceipts(events: readonly EvidenceEvent[], beforeSeq: number): CollectedImageReceipt[] {
  const calls = events.filter((e) => e.type === 'tool/call' && eventData(e).name === CODEX_IMAGE_TOOL_NAME && e.seq < beforeSeq)
  const results = events.filter((e) => e.type === 'tool/result' && e.seq < beforeSeq), collected: CollectedImageReceipt[] = []
  for (const call of calls) {
    const callId = typeof eventData(call).callId === 'string' ? eventData(call).callId as string : ''
    if (!callId) continue
    const result = results.find((e) => e.seq > call.seq && toolResultCallId(e) === callId)
    if (!result) continue
    const data = eventData(result), name = data.name ?? data.toolName, base = { callSeq: call.seq, resultSeq: result.seq, toolCallId: callId }
    if (typeof name === 'string' && name !== CODEX_IMAGE_TOOL_NAME) continue
    if (isRecord(data.message) && data.message.isError === true) continue
    let payload: unknown = data.result ?? data.output
    if (payload === undefined) {
      const text = textOf(isRecord(data.message) ? data.message.content : undefined)
      if (!text) { collected.push(base); continue }
      try { payload = JSON.parse(text) } catch { collected.push(base); continue }
    } else if (typeof payload === 'string') {
      try { payload = JSON.parse(payload) } catch { collected.push(base); continue }
    }
    const parsed = parseCodexImageReceipt(payload)
    if (parsed.ok) collected.push({ ...base, receipt: parsed.receipt }); else collected.push(base)
  }
  return collected
}
function validAttempt(attempt: unknown): attempt is AttemptBinding {
  if (!isRecord(attempt)) return false
  return typeof attempt.attemptId === 'string' && attempt.attemptId.length > 0 && typeof attempt.spaceId === 'string' && attempt.spaceId.length > 0 &&
    typeof attempt.rootSessionId === 'string' && attempt.rootSessionId.length > 0 && typeof attempt.taskId === 'string' && attempt.taskId.length > 0 &&
    typeof attempt.memberId === 'string' && attempt.memberId.length > 0 && typeof attempt.turn === 'number' && Number.isInteger(attempt.turn) && attempt.turn >= 0 &&
    typeof attempt.answerSeq === 'number' && Number.isInteger(attempt.answerSeq) && attempt.answerSeq >= 0 &&
    typeof attempt.baseRevision === 'number' && Number.isInteger(attempt.baseRevision) && attempt.baseRevision >= 0 &&
    isRecord(attempt.target) && typeof attempt.target.pageId === 'string' && typeof attempt.target.documentId === 'string' &&
    isRecord(attempt.skill) && typeof attempt.skill.name === 'string' && typeof attempt.skill.version === 'string' && typeof attempt.skill.contentHash === 'string' &&
    isRecord(attempt.output) && (attempt.output.kind === 'text'
      || (attempt.output.kind === 'image' && Array.isArray(attempt.output.requiredAttachmentIds)
        && attempt.output.requiredAttachmentIds.every((id) => typeof id === 'string')))
}

/** 只认本次 attempt/turn/answerSeq 的模型回答、回答前最后一次真实 Skill 调用及成功结果、可访问非模拟图片回执。 */
export async function verifyAttemptEvidence(attempt: AttemptBinding, evidence: EvidenceBundle, options: { readonly attachments?: AttachmentReader } = {}): Promise<EvidenceVerification> {
  if (!validAttempt(attempt)) return failure('INVALID_INPUT', '尝试绑定缺少标识、目标、轮次、输出序号或 Skill 固定版本')
  if (!isRecord(evidence) || !isRecord(evidence.binding) || !Array.isArray(evidence.events)) return failure('INVALID_INPUT', '证据必须包含绑定与事件列表')
  const coverage = evidence.coverage
  if (coverage && (coverage.status !== 'complete' || coverage.pending || coverage.hasMore || coverage.truncated)) {
    return failure('HISTORY_INCOMPLETE', '历史覆盖不完整，成果保持待核对，不能记为已核验', { pending: true, reasons: coverage.reasons })
  }
  const binding = evidence.binding
  if (binding.attemptId !== attempt.attemptId || binding.rootSessionId !== attempt.rootSessionId || binding.taskId !== attempt.taskId ||
      binding.memberId !== attempt.memberId || binding.turn !== attempt.turn || binding.answerSeq !== attempt.answerSeq ||
      (binding.spaceId !== undefined && binding.spaceId !== attempt.spaceId)) {
    return failure('EVIDENCE_BINDING_MISMATCH', '证据绑定的尝试、任务、成员、轮次或输出序号与本次尝试不一致')
  }
  const events = evidence.events.filter((e): e is EvidenceEvent => isRecord(e) && typeof e.seq === 'number' && Number.isFinite(e.seq))
    .filter((e) => eventBelongs(e, attempt)).slice().sort((a, b) => a.seq - b.seq)

  const answer = events.find((e) => e.type === 'assistant/message' && e.seq === attempt.answerSeq)
  if (!answer) return failure('ANSWER_NOT_FOUND', '未找到本次尝试指定输出序号的回答，不采用其他回答')
  const message = messageOf(answer)
  if (!message || !isRecord(message.source) || message.source.kind !== 'model') return failure('ANSWER_SOURCE_MISMATCH', '指定序号的事件不是模型回答')
  const answerText = textOf(message.content).trim()
  if (!answerText) return failure('RESULT_EMPTY', '本次回答正文为空')

  const skillCalls = events.filter((e) => e.type === 'tool/call' && e.seq < attempt.answerSeq && eventData(e).name === 'skill')
  const call = skillCalls.at(-1)
  if (!call) return failure('SKILL_NOT_INVOKED', '本次尝试在回答前没有实际调用 Skill')
  let args: unknown = eventData(call).arguments
  if (typeof args === 'string') { try { args = JSON.parse(args) } catch { args = null } }
  if (!isRecord(args) || typeof args.name !== 'string' || !args.name.trim()) return failure('SKILL_INVOCATION_INVALID', 'Skill 调用参数缺少名称')
  const callId = typeof eventData(call).callId === 'string' ? eventData(call).callId as string : ''
  if (!callId) return failure('SKILL_INVOCATION_INVALID', 'Skill 调用缺少 callId，无法匹配结果')
  const result = events.find((e) => e.type === 'tool/result' && e.seq > call.seq && e.seq < attempt.answerSeq && toolResultCallId(e) === callId)
  if (!result) return failure('SKILL_NOT_INVOKED', '本次 Skill 调用没有匹配的成功结果')
  const resultData = eventData(result), resultName = resultData.name ?? resultData.toolName
  if (typeof resultName === 'string' && resultName !== 'skill') return failure('SKILL_RESULT_MISMATCH', 'Skill 调用结果来自其他工具')
  if (isRecord(resultData.message) && resultData.message.isError === true) return failure('SKILL_INVOCATION_FAILED', 'Skill 调用返回失败')
  if (args.name !== attempt.skill.name) return failure('SKILL_RESULT_MISMATCH', '回答前最后一次 Skill 调用不是任务要求的 Skill')
  const actual = evidence.actualSkill
  if (!actual || typeof actual.name !== 'string' || typeof actual.version !== 'string' || typeof actual.content !== 'string' || !actual.content.trim()) {
    return failure('SKILL_VERSION_MISMATCH', '缺少实际加载的 Skill 说明正文')
  }
  const actualHash = sha256Hex(actual.content)
  if (actual.contentHash !== undefined && actual.contentHash !== actualHash) return failure('SKILL_VERSION_MISMATCH', '实际加载的 Skill 摘要与内容不一致')
  if (actual.name !== attempt.skill.name || actual.version !== attempt.skill.version || actualHash !== attempt.skill.contentHash) {
    return failure('SKILL_VERSION_MISMATCH', '实际加载的 Skill 名称、版本或摘要与本次任务固定版本不一致')
  }
  if (!textOf(isRecord(resultData.message) ? resultData.message.content : undefined).includes(actual.content)) {
    return failure('SKILL_RESULT_MISMATCH', 'Skill 调用结果不包含实际加载的说明正文')
  }

  const attachments: VerifiedAttachment[] = []
  if (attempt.output.kind === 'image') {
    const required = [...new Set(attempt.output.requiredAttachmentIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0).map(normalizeAttachmentId))]
    if (required.length === 0) return failure('ATTACHMENT_MISSING', '图片成果缺少要求的附件清单')
    const collected = collectImageReceipts(events, attempt.answerSeq)
    for (const attachmentId of required) {
      const matches = collected.filter((item) => item.receipt && normalizeAttachmentId(item.receipt.attachmentId) === attachmentId)
      if (matches.length === 0) {
        if (collected.some((item) => !item.receipt)) return failure('ATTACHMENT_RECEIPT_INVALID', '生图回执无效，未核验附件')
        return failure('ATTACHMENT_MISSING', `缺少附件 ${attachmentId} 的匹配回执，文字方案不算图片`)
      }
      const hit = matches[matches.length - 1], receipt = hit.receipt as CodexImageReceipt
      if (receipt.simulated === true) return failure('ATTACHMENT_SIMULATED', '模拟生图回执不能作为真实成果附件')
      let access: AttachmentAccess | null | undefined = null
      try { access = options.attachments && typeof options.attachments.get === 'function' ? await options.attachments.get(receipt.attachmentId) : null } catch { access = null }
      if (!access || access.accessible !== true) return failure('ATTACHMENT_INACCESSIBLE', `附件 ${attachmentId} 当前不可按权限打开`)
      if (access.bytes !== receipt.bytes) return failure('ATTACHMENT_RECEIPT_MISMATCH', `附件 ${attachmentId} 字节数与回执不一致`)
      const mediaType = typeof access.mediaType === 'string' ? access.mediaType : receipt.mediaType
      if (!mediaType.startsWith('image/') || mediaType !== receipt.mediaType) return failure('ATTACHMENT_RECEIPT_MISMATCH', `附件 ${attachmentId} 类型与回执不一致`)
      attachments.push({
        attachmentId: receipt.attachmentId, bytes: receipt.bytes, mediaType: receipt.mediaType, size: receipt.size, requestedModel: receipt.requestedModel,
        ...(receipt.reportedModel ? { reportedModel: receipt.reportedModel } : {}), toolCallId: hit.toolCallId, callSeq: hit.callSeq, resultSeq: hit.resultSeq,
      })
    }
  }
  return {
    ok: true, code: 'EVIDENCE_VERIFIED', attemptId: attempt.attemptId, answerSeq: attempt.answerSeq, turn: attempt.turn,
    answerText, answerDigest: sha256Hex(answerText), skill: { ...attempt.skill },
    invocation: { mode: 'tool', sourceKind: 'tool/result', toolCallId: callId, callSeq: call.seq, resultSeq: result.seq }, attachments,
  }
}
