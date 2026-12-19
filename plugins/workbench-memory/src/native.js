/**
 * Pure helpers for the official DSH turn hooks. Kept free of Cordis/DSH
 * imports so the host bundle and isolated unit tests can share the same
 * message/attachment projections.
 */
export const MEMORY_CONTEXT_NAME = 'no996.memory.recall'
export const MEMORY_CONTEXT_OPEN = '<workbench_memory_context>'

export function textOfContent(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

export function textOfMessage(message) {
  return textOfContent(message && message.content)
}

export function attachmentRefs(content) {
  if (!Array.isArray(content)) return []
  const refs = []
  for (const block of content) {
    if (!block || (block.type !== 'image' && block.type !== 'file')) continue
    const attachment = block.attachment
    if (!attachment || typeof attachment !== 'object') continue
    const attachmentId = attachment.attachmentId ?? attachment.id
    if (typeof attachmentId !== 'string' || attachmentId.length === 0) continue
    refs.push({
      attachmentId,
      name: typeof attachment.name === 'string' ? attachment.name : null,
      mediaType: attachment.mediaType ?? attachment.mimeType ?? null,
      bytes: Number.isFinite(attachment.bytes) ? attachment.bytes : null,
    })
  }
  return refs
}

export function isSubagentSession(session) {
  const header = session && session.header
  if (!header) return false
  return Boolean(
    header.origin ||
      header.parentSession ||
      header.isSeeded ||
      (Number(header.delegationDepth) || 0) > 0,
  )
}

export function runtimeContextSection(message, name = MEMORY_CONTEXT_NAME) {
  const source = message && message.source
  if (!source || source.kind !== 'runtime-context') return null
  const sections = Array.isArray(source.sections) ? source.sections : []
  const hit = sections.find((section) => section && section.name === name)
  if (!hit || typeof hit.text !== 'string' || !hit.text) return null
  return hit.text
}

export function toolResultProjection(event, calls) {
  if (!event || event.type !== 'tool/result' || !event.data) return null
  const message = event.data.message || {}
  const callId = message.toolCallId ?? (message.source && message.source.callId) ?? null
  const call = callId ? calls.get(String(callId)) : null
  return {
    toolName: call?.name ?? 'unknown',
    callId: callId ? String(callId) : null,
    isError: message.isError === true || Boolean(event.data.error),
    errorText:
      (typeof event.data.error === 'string' ? event.data.error : event.data.error?.reason) ??
      (typeof event.data.error?.message === 'string' ? event.data.error.message : null),
    contentText: textOfMessage(message),
    attachments: attachmentRefs(message.content),
    meta: event.data.meta ?? null,
  }
}

export function turnEndKind(reason) {
  return reason && typeof reason.kind === 'string' ? reason.kind : 'unknown'
}
