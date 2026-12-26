/**
 * React controller for the four visual pages' real image results.
 *
 * Session identity is the only browser-stored value (sessionStorage pointer
 * scoped by space/project/page); images, versions and references are always
 * re-read from the exact official session's durable events and reverified.
 * Every async continuation is generation/session guarded so a stale round,
 * another session or a concurrent switch can never overwrite the page.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { StudioActions, StudioContext } from '../../types.ts'
import {
  createOfficialVisualImageChannel,
  type VisualImageChannel,
} from './official-channel.ts'
import {
  extractImageEvidence,
  latestVerifiedImage,
  type ImageAttachmentRefLite,
  type VerifiedImageReturn,
  type VisualImageIssue,
} from './receipts.ts'

export type VisualPageKind = 'product-images' | 'posters' | 'poster-remake' | 'detail-page'
export type NoticeTone = 'info' | 'success' | 'warning' | 'error'

/**
 * Only 海报复刻 requires a user-owned reference image and its rights
 * confirmation. 模板海报 is a template/text-plan workflow, never a remake:
 * it must not be blocked by the reference-image gate or hide verified images
 * waiting for a reference attachment.
 */
export function visualPageRequiresReferenceRights(pageId: VisualPageKind): boolean {
  return pageId === 'poster-remake'
}

export interface SessionNotice {
  readonly tone: NoticeTone
  readonly message: string
}

export interface DisplayImage extends VerifiedImageReturn {
  readonly id: string
  readonly objectUrl: string
}

export interface OfficialImageSessionOptions {
  readonly pageId: VisualPageKind
  readonly title: string
  readonly context?: StudioContext
  readonly actions?: StudioActions
  /** Test injection only; production uses the official same-origin RPC channel. */
  readonly channel?: VisualImageChannel
  readonly pollMs?: number
}

export interface OfficialImageSessionController {
  readonly entryAvailable: boolean
  readonly gateRequired: boolean
  readonly sessionId: string | null
  readonly creating: boolean
  readonly restoring: boolean
  readonly running: boolean
  readonly images: readonly DisplayImage[]
  readonly references: readonly DisplayImage[]
  readonly issue: VisualImageIssue | null
  readonly runNote: SessionNotice | null
  readonly notice: SessionNotice | null
  readonly eventsError: string | null
  readonly truncated: boolean
  readonly confirmRights: boolean
  readonly gateMet: boolean
  readonly heldCount: number
  readonly startOrOpen: () => void
  /** Open the exact tracked session and report whether the host confirmed it. */
  readonly openDock: () => boolean
  readonly refresh: () => void
  readonly cancelRun: () => void
  readonly setConfirmRights: (value: boolean) => void
}

const DEFAULT_POLL_MS = 2000

function storageKeyFor(pageId: string, context?: StudioContext): string {
  const space = context?.spaceId ? encodeURIComponent(context.spaceId) : 'default'
  const project = context?.projectId ? encodeURIComponent(context.projectId) : 'default'
  return `no996.visual.official-session.v1:${space}:${project}:${pageId}`
}

function readSavedSession(key: string): string | null {
  try {
    const value = typeof window === 'undefined' ? null : window.sessionStorage.getItem(key)
    return typeof value === 'string' && value.trim() ? value.trim() : null
  } catch {
    return null
  }
}

function writeSavedSession(key: string, sessionId: string): void {
  try {
    if (typeof window !== 'undefined') window.sessionStorage.setItem(key, sessionId)
  } catch { /* storage unavailable: the page still works for this mount */ }
}

function clearSavedSession(key: string): void {
  try {
    if (typeof window !== 'undefined') window.sessionStorage.removeItem(key)
  } catch { /* ignore */ }
}

function textOfError(error: unknown): string {
  if (error instanceof Error) return error.message
  return typeof error === 'string' ? error : '未知错误'
}

function isMissingSessionError(message: string): boolean {
  return /not[-_ ]?found|不存在|未找到|已删除|已归档|404|session.*(?:gone|lost|missing)/i.test(message)
}

function sameIssue(a: VisualImageIssue | null, b: VisualImageIssue | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return a.kind === b.kind && a.message === b.message && a.seq === b.seq && a.toolCallId === b.toolCallId
}

function makeObjectUrl(bytes: Uint8Array, mediaType: string): string | null {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof Blob === 'undefined') return null
  try {
    const copy = new Uint8Array(bytes.byteLength)
    copy.set(bytes)
    return URL.createObjectURL(new Blob([copy.buffer], { type: mediaType }))
  } catch {
    return null
  }
}

export function useOfficialImageSession(options: OfficialImageSessionOptions): OfficialImageSessionController {
  const { pageId, title, context, actions, channel: injectedChannel, pollMs = DEFAULT_POLL_MS } = options
  const gateRequired = visualPageRequiresReferenceRights(pageId)
  const entryAvailable = typeof actions?.openSession === 'function'
  const storageKey = storageKeyFor(pageId, context)
  const channel = useMemo<VisualImageChannel>(
    () => injectedChannel ?? createOfficialVisualImageChannel(),
    [injectedChannel],
  )

  const [sessionId, setSessionIdState] = useState<string | null>(null)
  const sessionIdRef = useRef<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const restoringRef = useRef(false)
  const [running, setRunning] = useState(false)
  const runningRef = useRef(false)
  const [images, setImagesState] = useState<readonly DisplayImage[]>([])
  const imagesRef = useRef<readonly DisplayImage[]>([])
  const [references, setReferencesState] = useState<readonly DisplayImage[]>([])
  const referencesRef = useRef<readonly DisplayImage[]>([])
  const [issue, setIssueState] = useState<VisualImageIssue | null>(null)
  const issueRef = useRef<VisualImageIssue | null>(null)
  const [runNote, setRunNote] = useState<SessionNotice | null>(null)
  const [notice, setNotice] = useState<SessionNotice | null>(null)
  const [eventsError, setEventsError] = useState<string | null>(null)
  const [truncated, setTruncated] = useState(false)
  const [confirmRights, setConfirmRightsState] = useState(false)
  const confirmRightsRef = useRef(false)
  const [refreshTick, setRefreshTick] = useState(0)
  const scopeKeyRef = useRef(storageKey)
  scopeKeyRef.current = storageKey

  const mountedRef = useRef(true)
  const generationRef = useRef(0)
  const seenImagesRef = useRef<Set<string>>(new Set())
  const seenReferencesRef = useRef<Set<string>>(new Set())
  const failedAttachmentIdsRef = useRef<Set<string>>(new Set())
  const objectUrlsRef = useRef<Set<string>>(new Set())
  const runWatchRef = useRef<{ running: boolean; seqAtStart: number }>({ running: false, seqAtStart: -1 })
  const actionsRef = useRef(actions)
  actionsRef.current = actions

  const setImages = useCallback((next: readonly DisplayImage[]) => {
    imagesRef.current = next
    setImagesState(next)
  }, [])
  const setReferences = useCallback((next: readonly DisplayImage[]) => {
    referencesRef.current = next
    setReferencesState(next)
  }, [])
  const setIssue = useCallback((next: VisualImageIssue | null) => {
    if (sameIssue(issueRef.current, next)) return
    issueRef.current = next
    setIssueState(next)
  }, [])
  const setConfirmRights = useCallback((value: boolean) => {
    confirmRightsRef.current = value
    setConfirmRightsState(value)
  }, [])

  /**
   * Clear every state derived from the tracked session/scope, including the
   * rights confirmation. Called on a scope switch and before binding a new
   * session so images/references/authorization can never leak across scopes.
   */
  const resetSessionDerived = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      try { URL.revokeObjectURL(url) } catch { /* ignore */ }
    }
    objectUrlsRef.current.clear()
    seenImagesRef.current.clear()
    seenReferencesRef.current.clear()
    failedAttachmentIdsRef.current.clear()
    setImages([])
    setReferences([])
    setIssue(null)
    setRunNote(null)
    setNotice(null)
    setEventsError(null)
    setTruncated(false)
    confirmRightsRef.current = false
    setConfirmRightsState(false)
    runningRef.current = false
    setRunning(false)
    restoringRef.current = false
    setRestoring(false)
    runWatchRef.current = { running: false, seqAtStart: -1 }
  }, [setImages, setReferences, setIssue])

  // Unmount: release every local preview URL. Durable data stays in the
  // official session and is re-read after a reload.
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      generationRef.current += 1
      for (const url of objectUrlsRef.current) {
        try { URL.revokeObjectURL(url) } catch { /* already revoked */ }
      }
      objectUrlsRef.current.clear()
    }
  }, [])

  // Restore the exact tracked official session recorded for this scope.
  useEffect(() => {
    generationRef.current += 1
    // A new space/project/page must never inherit another scope's verified
    // images, references, notices or rights confirmation.
    resetSessionDerived()
    setCreating(false)
    const saved = readSavedSession(storageKey)
    if (saved) {
      sessionIdRef.current = saved
      restoringRef.current = true
      setRestoring(true)
      setSessionIdState(saved)
    } else {
      sessionIdRef.current = null
      restoringRef.current = false
      setRestoring(false)
      setSessionIdState(null)
    }
    return () => {
      generationRef.current += 1
    }
  }, [storageKey, resetSessionDerived])

  const openDock = useCallback((): boolean => {
    const id = sessionIdRef.current
    if (!id) {
      setNotice({ tone: 'warning', message: '还没有可打开的官方会话；请先点击「开始官方对话」。' })
      return false
    }
    const open = actionsRef.current?.openSession
    if (typeof open !== 'function') {
      setNotice({ tone: 'warning', message: '当前宿主未提供打开官方对话分屏的入口，无法显示官方 AI 对话；本页不会自绘聊天或直连模型。' })
      return false
    }
    let opened = false
    try {
      opened = open(id, title)
    } catch {
      opened = false
    }
    if (!opened) {
      setNotice({ tone: 'warning', message: '未能打开官方对话分屏：当前宿主没有接管该会话的分屏入口，请稍后重试。' })
      return false
    }
    setNotice(null)
    return true
  }, [title])

  const startOrOpen = useCallback(() => {
    if (sessionIdRef.current) {
      openDock()
      return
    }
    if (gateRequired && !confirmRightsRef.current) {
      setNotice({ tone: 'warning', message: '海报复刻需要先确认你拥有参考图的使用与复刻授权，请勾选授权确认后再开始官方对话。' })
      return
    }
    const open = actionsRef.current?.openSession
    if (typeof open !== 'function') {
      setNotice({ tone: 'warning', message: '当前宿主未提供打开官方对话分屏的入口，无法接入官方 AI 对话；本页不会自连模型、自绘聊天或伪造图片。' })
      return
    }
    if (imagesRef.current.length > 0) {
      const confirmed = typeof window === 'undefined' || typeof window.confirm !== 'function'
        ? true
        : window.confirm('当前官方会话已不可用。开始新会话会把本页当前已核验的图片从视图移除（原图仍保留在官方会话历史中）。继续？')
      if (!confirmed) return
    }
    const scopeKey = storageKey
    const generation = generationRef.current
    setCreating(true)
    setNotice(null)
    void (async () => {
      try {
        const created = await channel.createSession()
        // The scope may have changed while the session was being created;
        // never bind the new session into another space/project/page.
        if (!mountedRef.current || generationRef.current !== generation || scopeKeyRef.current !== scopeKey) return
        resetSessionDerived()
        const id = created.sessionId
        sessionIdRef.current = id
        restoringRef.current = false
        setRestoring(false)
        setSessionIdState(id)
        writeSavedSession(scopeKey, id)
        let opened = false
        try {
          opened = open(id, title)
        } catch {
          opened = false
        }
        if (!opened) {
          setNotice({
            tone: 'warning',
            message: '官方会话已创建并绑定，但当前宿主未能打开官方对话分屏；请点击「重新打开官方对话」重试。',
          })
        }
      } catch (error) {
        if (!mountedRef.current || generationRef.current !== generation || scopeKeyRef.current !== scopeKey) return
        setNotice({ tone: 'error', message: `无法开始官方生图会话：${textOfError(error)}` })
      } finally {
        if (mountedRef.current && generationRef.current === generation && scopeKeyRef.current === scopeKey) {
          setCreating(false)
        }
      }
    })()
  }, [channel, gateRequired, openDock, resetSessionDerived, storageKey, title])

  // Track exactly one official session: read state, then durable events, then
  // reverify new attachments. Polling is read-only and never sends a prompt.
  useEffect(() => {
    if (!sessionId) return undefined
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let inFlight = false
    const gen = generationRef.current
    const alive = () => !cancelled && mountedRef.current && generationRef.current === gen && sessionIdRef.current === sessionId

    const loseSession = (message: string) => {
      clearSavedSession(storageKey)
      sessionIdRef.current = null
      restoringRef.current = false
      setRestoring(false)
      setSessionIdState(null)
      runningRef.current = false
      setRunning(false)
      runWatchRef.current = { running: false, seqAtStart: -1 }
      setEventsError(null)
      setIssue(null)
      setNotice({
        tone: 'info',
        message: imagesRef.current.length > 0
          ? `${message} 已核验的图片仍保留在当前页并可下载；重新开始会开启新的官方对话。`
          : `${message} 请重新开始官方对话。`,
      })
    }

    const tick = async (): Promise<void> => {
      if (cancelled) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        timer = setTimeout(() => { void tick() }, pollMs)
        return
      }
      if (inFlight) return
      inFlight = true
      try {
        const state = await channel.readState(sessionId)
        if (!alive()) return
        const events = await channel.readEvents(sessionId)
        if (!alive()) return
        if (restoringRef.current) {
          restoringRef.current = false
          setRestoring(false)
        }
        setEventsError(null)
        setTruncated(events.truncated)

        const evidence = extractImageEvidence(events.records)
        let latestAttachmentIssue: VisualImageIssue | null = null

        for (const item of evidence.images) {
          const attachmentId = item.attachment.attachmentId
          if (seenImagesRef.current.has(attachmentId)) continue
          seenImagesRef.current.add(attachmentId)
          const loaded = await channel.loadAttachment(sessionId, item.attachment)
          if (!alive()) return
          if (!loaded.ok) {
            failedAttachmentIdsRef.current.add(attachmentId)
            const failure: VisualImageIssue = {
              kind: 'attachment_unreadable',
              message: `${loaded.message}（附件 ${attachmentId.slice(0, 19)}…）`,
              toolCallId: item.toolCallId,
              ...(item.seq !== undefined ? { seq: item.seq } : {}),
            }
            if (!latestAttachmentIssue || (item.seq ?? -1) >= (latestAttachmentIssue.seq ?? -1)) {
              latestAttachmentIssue = failure
            }
            continue
          }
          const objectUrl = makeObjectUrl(loaded.bytes, item.attachment.mediaType)
          if (!objectUrl) {
            failedAttachmentIdsRef.current.add(attachmentId)
            const failure: VisualImageIssue = {
              kind: 'attachment_unreadable',
              message: '浏览器无法为已核验的图片字节创建本地预览，未展示。',
              toolCallId: item.toolCallId,
              ...(item.seq !== undefined ? { seq: item.seq } : {}),
            }
            if (!latestAttachmentIssue || (item.seq ?? -1) >= (latestAttachmentIssue.seq ?? -1)) {
              latestAttachmentIssue = failure
            }
            continue
          }
          objectUrlsRef.current.add(objectUrl)
          if (!imagesRef.current.some((existing) => existing.id === attachmentId)) {
            setImages([...imagesRef.current, { ...item, id: attachmentId, objectUrl }])
          }
        }

        if (gateRequired) {
          for (const ref of evidence.referenceImages) {
            if (seenReferencesRef.current.has(ref.attachmentId)) continue
            seenReferencesRef.current.add(ref.attachmentId)
            const loaded = await channel.loadAttachment(sessionId, ref)
            if (!alive()) return
            if (!loaded.ok) {
              failedAttachmentIdsRef.current.add(ref.attachmentId)
              latestAttachmentIssue = latestAttachmentIssue ?? {
                kind: 'attachment_unreadable',
                message: `参考图附件读取失败：${loaded.message}`,
              }
              continue
            }
            const objectUrl = makeObjectUrl(loaded.bytes, ref.mediaType)
            if (!objectUrl) {
              failedAttachmentIdsRef.current.add(ref.attachmentId)
              continue
            }
            objectUrlsRef.current.add(objectUrl)
            if (!referencesRef.current.some((existing) => existing.id === ref.attachmentId)) {
              setReferences([...referencesRef.current, {
                id: ref.attachmentId,
                attachment: ref,
                receipt: {
                  attachmentId: ref.attachmentId,
                  bytes: ref.bytes,
                  mediaType: ref.mediaType,
                  size: `${ref.width}x${ref.height}`,
                  requestedModel: 'user-attachment',
                },
                toolCallId: 'user-reference',
                objectUrl,
              }])
            }
          }
        }

        // Newest evidence wins: a failure newer than (or equal to) the newest
        // verified return is reported and never replaces the previous image.
        const failures: VisualImageIssue[] = [
          ...evidence.failures,
          ...(latestAttachmentIssue ? [latestAttachmentIssue] : []),
        ]
        let newestFailure: VisualImageIssue | null = null
        for (const failure of failures) {
          if (!newestFailure || (failure.seq ?? -1) >= (newestFailure.seq ?? -1)) newestFailure = failure
        }
        const newestImage = latestVerifiedImage(evidence.images)
        const newestImageSeq = newestImage?.seq ?? -1
        const effectiveIssue = newestFailure && (newestFailure.seq ?? -1) >= newestImageSeq
          ? newestFailure
          : null
        setIssue(effectiveIssue)

        // Run-state bookkeeping (explicit running state only; no invented %).
        const wasRunning = runningRef.current
        runningRef.current = state.running
        setRunning(state.running)
        if (state.running && !runWatchRef.current.running) {
          runWatchRef.current = { running: true, seqAtStart: evidence.latestSeq ?? -1 }
          setRunNote(null)
        } else if (!state.running && runWatchRef.current.running) {
          const watch = runWatchRef.current
          runWatchRef.current = { running: false, seqAtStart: watch.seqAtStart }
          const hasNewVerified = evidence.images.some((image) => (image.seq ?? -1) > watch.seqAtStart)
          const hasNewFailure = failures.some((failure) => (failure.seq ?? -1) > watch.seqAtStart)
          if (!hasNewVerified && !hasNewFailure && wasRunning) {
            setRunNote({ tone: 'info', message: '官方本轮已结束，没有新的可核验图片返回；已有成品保持不变。' })
          }
        }
      } catch (error) {
        if (!alive()) return
        const message = textOfError(error)
        if (isMissingSessionError(message)) {
          loseSession(`跟踪的官方会话已不可用：${message}`)
          return
        }
        setEventsError(`暂时无法读取官方会话状态/事件：${message}（将自动重试）`)
      } finally {
        inFlight = false
        if (!cancelled) timer = setTimeout(() => { void tick() }, pollMs)
      }
    }

    void tick()
    return () => {
      cancelled = true
      if (timer !== null) clearTimeout(timer)
    }
  }, [channel, gateRequired, pollMs, refreshTick, sessionId, setImages, setIssue, setReferences, storageKey])

  const refresh = useCallback(() => {
    for (const id of failedAttachmentIdsRef.current) {
      seenImagesRef.current.delete(id)
      seenReferencesRef.current.delete(id)
    }
    failedAttachmentIdsRef.current.clear()
    setRefreshTick((value) => value + 1)
  }, [])

  const cancelRun = useCallback(() => {
    const id = sessionIdRef.current
    if (!id) return
    if (!runningRef.current) {
      setNotice({ tone: 'info', message: '官方会话当前不在运行中，无需取消。' })
      return
    }
    void (async () => {
      try {
        await channel.cancel(id)
        if (!mountedRef.current || sessionIdRef.current !== id) return
        setNotice({ tone: 'info', message: '已请求取消当前官方会话回合，以官方会话的实际状态为准。' })
      } catch (error) {
        if (!mountedRef.current) return
        setNotice({ tone: 'error', message: `取消本轮失败：${textOfError(error)}` })
      }
    })()
  }, [channel])

  const gateMet = !gateRequired || (confirmRights && references.length > 0)
  const heldCount = gateRequired && !gateMet ? images.length : 0

  return {
    entryAvailable,
    gateRequired,
    sessionId,
    creating,
    restoring,
    running,
    images,
    references,
    issue,
    runNote,
    notice,
    eventsError,
    truncated,
    confirmRights,
    gateMet,
    heldCount,
    startOrOpen,
    openDock,
    refresh,
    cancelRun,
    setConfirmRights,
  }
}
