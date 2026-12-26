export class StudioKnowledgeRefsError extends Error {
  code: string
  rel?: string
  /** Underlying Host/client error code when one was observed (never invented). */
  causeCode?: string
  /** Underlying HTTP status when one was observed (never invented). */
  status?: number

  constructor(
    message: string,
    code: string,
    rel?: string,
    cause?: { readonly code?: string; readonly status?: number },
  ) {
    super(message)
    this.name = 'StudioKnowledgeRefsError'
    this.code = code
    if (rel !== undefined) this.rel = rel
    if (typeof cause?.code === 'string' && cause.code) this.causeCode = cause.code
    if (typeof cause?.status === 'number' && Number.isFinite(cause.status)) this.status = cause.status
  }
}

/** Keep the observed Host error code/status so callers can distinguish missing vs unreadable. */
export function knowledgeRefsErrorCause(error: unknown): { code?: string; status?: number } {
  if (!error || typeof error !== 'object') return {}
  const record = error as { code?: unknown; status?: unknown }
  const cause: { code?: string; status?: number } = {}
  if (typeof record.code === 'string' && record.code) cause.code = record.code
  if (typeof record.status === 'number' && Number.isFinite(record.status)) cause.status = record.status
  return cause
}
