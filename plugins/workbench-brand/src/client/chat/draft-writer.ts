/**
 * Put a user-authored or targeted draft into the official native composer.
 *
 * Preferred path is the public session-scoped input transaction: it appends
 * after existing text, preserves native attachments and returns an explicit
 * applied/preserved/blocked result. The legacy shell fallback only fills a
 * completely empty plain draft. Nothing here submits, uploads or sends.
 */

export interface DraftWriterServices {
  readonly conversation?: {
    readonly input?: {
      readonly requestDraftInitialization?: (
        binding: unknown,
        options: { readonly prompt: string; readonly whenDraftExists: 'append' },
      ) => 'applied' | 'preserved' | 'blocked'
      readonly for?: (scope: unknown) => {
        readonly focus?: () => void
        readonly addAttachments?: (ids: readonly string[]) => boolean
      } | undefined
      readonly shell?: (sessionId: string) => {
        readonly setDraft?: (text: string) => void
        readonly state?: {
          readonly getSnapshot?: () => DraftStateLike | undefined
          readonly get?: () => DraftStateLike | undefined
        }
      } | undefined
    }
    /** Exported ConversationController draft-attachment methods; feature-detected at runtime. */
    readonly createDrafts?: (
      sessionId: string,
      files: readonly File[],
      uploadImages: boolean,
    ) => readonly unknown[]
    readonly releaseDraftAttachments?: (drafts: readonly unknown[]) => void
    readonly releaseDraftAttachment?: (id: string) => void
  }
  readonly sessions?: {
    readonly binding?: (sessionId: string) => unknown
    readonly scope?: (sessionId: string) => unknown
  }
}

export interface PublicDraftImage {
  readonly blob: Blob
  readonly fileName: string
}

export type PublicDraftImageResult =
  | { readonly ok: true; readonly mode: 'upload' | 'inline' }
  | {
    readonly ok: false
    readonly code: 'invalid-input' | 'unavailable' | 'session-unbound' | 'blocked' | 'failed'
    readonly message: string
  }

export type DraftImageTargetResult =
  | { readonly ok: true; readonly sessionId: string }
  | { readonly ok: false; readonly message: string }

/**
 * Pure routing guard for explicit attachment: only the currently open native
 * session target can receive it, and when the page knows its source session
 * those ids must be equal. Nothing is opened or created here.
 */
export function resolveDraftImageTarget(target: unknown, expectedSessionId?: string): DraftImageTargetResult {
  if (!target || typeof target !== 'object') {
    return { ok: false, message: '请先打开当前作品已绑定的原生对话，再把局部图加入输入框。' }
  }
  const record = target as { readonly kind?: unknown; readonly sessionId?: unknown }
  if (record.kind !== 'session' || typeof record.sessionId !== 'string' || !record.sessionId.trim()) {
    return { ok: false, message: '请先打开当前作品已绑定的原生对话，再把局部图加入输入框。' }
  }
  if (expectedSessionId !== undefined
    && (expectedSessionId.trim() === '' || record.sessionId !== expectedSessionId)) {
    return { ok: false, message: '当前打开的不是这张作品的原生对话，未附加图片；请先打开对应作品对话。' }
  }
  return { ok: true, sessionId: record.sessionId }
}

interface DraftAttachmentLike {
  readonly id?: unknown
  readonly kind?: unknown
}

interface SessionBindingLike {
  readonly session?: {
    readonly getSnapshot?: () => { readonly subagent?: unknown } | undefined
  }
}

/** Keep a display filename safe and bounded; it is never used as a path. */
export function sanitizeDraftAttachmentName(raw: unknown): string {
  const base = typeof raw === 'string' ? raw.split(/[\\/]/).pop() ?? '' : ''
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 80)
  return cleaned || 'draft-image.png'
}

function releaseDrafts(conversation: NonNullable<DraftWriterServices['conversation']>, drafts: readonly unknown[]): void {
  try {
    if (typeof conversation.releaseDraftAttachments === 'function') {
      conversation.releaseDraftAttachments(drafts)
      return
    }
    if (typeof conversation.releaseDraftAttachment === 'function') {
      for (const draft of drafts) {
        const id = (draft as DraftAttachmentLike | null)?.id
        if (typeof id === 'string' && id) {
          try { conversation.releaseDraftAttachment(id) } catch { /* best-effort cleanup */ }
        }
      }
    }
  } catch { /* cleanup must not turn a failed admission into an uncaught throw */ }
}

/**
 * Explicitly add one local image crop to the already retained official native
 * composer. This calls only draft admission/upload methods and never asks the
 * conversation to submit. If the composer refuses it, the newly created draft
 * is released (aborting any started upload and browser preview ownership).
 */
export function attachOfficialDraftImage(
  services: DraftWriterServices,
  sessionId: string,
  input: PublicDraftImage,
): PublicDraftImageResult {
  const conversation = services.conversation
  const sessions = services.sessions
  if (!conversation || !sessions || !sessionId.trim()) {
    return { ok: false, code: 'unavailable', message: '当前宿主未提供原生图片附件入口。' }
  }
  if (!input || typeof input.blob !== 'object' || input.blob === null
    || input.blob.type !== 'image/png' || !Number.isFinite(input.blob.size)
    || input.blob.size <= 0 || typeof input.blob.arrayBuffer !== 'function') {
    return { ok: false, code: 'invalid-input', message: '只有有效的本地 PNG 局部图可以加入附件。' }
  }
  if (typeof File !== 'function') {
    return { ok: false, code: 'unavailable', message: '当前环境不能创建原生图片附件。' }
  }
  try {
    const hasCreate = typeof conversation.createDrafts === 'function'
    const hasRelease = typeof conversation.releaseDraftAttachments === 'function'
      || typeof conversation.releaseDraftAttachment === 'function'
    const hasInput = typeof services.conversation?.input?.for === 'function'
    if (!hasCreate || !hasRelease || !hasInput) {
      return { ok: false, code: 'unavailable', message: '当前宿主没有可用的原生草稿附件接口；局部图仍可复制或下载。' }
    }
    const owner = services.sessions.scope?.(sessionId)
    const binding = services.sessions.binding?.(sessionId) as SessionBindingLike | undefined
    const inputFacade = owner
      ? services.conversation.input.for(owner)
      : undefined
    if (!owner || !binding || !inputFacade || typeof inputFacade.addAttachments !== 'function') {
      return { ok: false, code: 'session-unbound', message: '当前作品的原生对话尚未打开或绑定已失效，未附加图片；请先打开官方对话。' }
    }
    let ordinary = false
    try {
      ordinary = binding.session?.getSnapshot?.()?.subagent === null
    } catch {
      ordinary = false
    }
    let file: File
    try {
      file = new File([input.blob], sanitizeDraftAttachmentName(input.fileName), {
        type: 'image/png',
        lastModified: Date.now(),
      })
    } catch {
      return { ok: false, code: 'failed', message: '未能准备原生图片附件，局部图保持不变。' }
    }
    let drafts: readonly unknown[]
    try {
      drafts = conversation.createDrafts!(sessionId, [file], ordinary)
    } catch {
      return { ok: false, code: 'failed', message: '原生对话没有接受这次图片附件登记；尚未发送。' }
    }
    if (!Array.isArray(drafts) || drafts.length !== 1) {
      if (Array.isArray(drafts) && drafts.length > 0) releaseDrafts(conversation, drafts)
      return { ok: false, code: 'failed', message: '原生对话返回了无效的附件登记结果。' }
    }
    const only = drafts[0] as DraftAttachmentLike | null
    const id = only && typeof only.id === 'string' ? only.id.trim() : ''
    if (!id || (only?.kind !== 'image' && only?.kind !== undefined)) {
      releaseDrafts(conversation, drafts)
      return { ok: false, code: 'failed', message: '原生对话返回了无效的附件标识。' }
    }
    let admitted = false
    try {
      admitted = inputFacade.addAttachments!([id as never]) === true
    } catch {
      admitted = false
    }
    if (!admitted) {
      releaseDrafts(conversation, drafts)
      return { ok: false, code: 'blocked', message: '原生输入框当前正在提交或不可编辑，图片未加入附件；请稍后重试。' }
    }
    return { ok: true, mode: ordinary ? 'upload' : 'inline' }
  } catch {
    return { ok: false, code: 'failed', message: '未能把局部图加入原生输入框；尚未发送。' }
  }
}

interface DraftStateLike {
  readonly draft?: unknown
  readonly phase?: unknown
  readonly attachmentIds?: unknown
}

/**
 * Returns true only when a native draft transaction accepted the text (or the
 * verified empty-draft fallback wrote it). It never copies or sends by itself.
 */
export function writeOfficialDraft(
  services: DraftWriterServices,
  sessionId: string,
  text: string,
): boolean {
  if (!sessionId.trim() || !text.trim()) return false
  try {
    const input = services.conversation?.input
    if (input && typeof input.requestDraftInitialization === 'function') {
      const binding = typeof services.sessions?.binding === 'function'
        ? services.sessions.binding(sessionId)
        : undefined
      if (binding) {
        const result = input.requestDraftInitialization(binding, {
          prompt: text,
          whenDraftExists: 'append',
        })
        if (result === 'applied') {
          try {
            const scope = typeof services.sessions?.scope === 'function'
              ? services.sessions.scope(sessionId)
              : undefined
            if (scope && typeof input.for === 'function') input.for(scope)?.focus?.()
          } catch { /* the draft is still placed when focus restoration is unavailable */ }
          return true
        }
        if (result === 'preserved' || result === 'blocked') return false
      }
    }
    const shell = input?.shell?.(sessionId)
    if (!shell || typeof shell.setDraft !== 'function') return false
    const store = shell.state
    const state = typeof store?.getSnapshot === 'function'
      ? store.getSnapshot()
      : typeof store?.get === 'function'
        ? store.get()
        : undefined
    if (!state || typeof state.draft !== 'string') return false
    if (state.phase !== 'plain') return false
    if (state.draft.trim().length > 0) return false
    if (Array.isArray(state.attachmentIds) && state.attachmentIds.length > 0) return false
    shell.setDraft(text)
    return true
  } catch {
    return false
  }
}
