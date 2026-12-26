/**
 * Xiaohongshu page-image lifecycle: per-page verified attachment loading,
 * single-page retry/generate, sequential all-page generation and local image
 * download. Only pages whose verified official receipt carries a complete
 * `sha256:` attachment reference, and whose official attachment response
 * matches bytes/media/digest, become preview URLs or completed pages. Page
 * identity is the persisted stable page ID; image identity is the verified
 * attachmentId. Completion/failure state is persisted immediately so a
 * refresh/remount never loses finished images or hides per-page failures.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { StudioContext, StudioExecutionInput, StudioPageProps } from '../../types.ts'
import { notify } from '../shared/restored.tsx'
import {
  createOfficialVisualImageChannel,
  type VisualImageChannel,
} from '../visual-chat/official-channel.ts'
import {
  extractImageEvidence,
  extensionForMediaType,
  latestVerifiedImage,
} from '../visual-chat/receipts.ts'
import { submitStudioAction } from '../../studio-action.ts'
import { xhsBinding } from './execution.ts'
import {
  isVerifiedXhsPageImage,
  verifiedXhsImagePatch,
  type XhsExtendedState,
  type XhsImagePage,
} from './pages.ts'

/** Copy verified attachment bytes into a plain ArrayBuffer-backed BlobPart. */
function attachmentBlobPart(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy.buffer
}

export interface XhsImagePageRef {
  readonly index: number
  readonly page: XhsImagePage
  readonly totalPages?: number
}

export interface UseXhsImagesOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly getState: () => XhsExtendedState
  readonly aliveRef: { readonly current: boolean }
  /** Apply a page patch keyed by stable page ID and return the next state. */
  readonly commitPage: (pageId: string, patch: Partial<XhsImagePage>) => XhsExtendedState
  /** Persist the draft immediately after a page's image state changes. */
  readonly persistDraft: (next: XhsExtendedState) => Promise<boolean>
  readonly buildInput: (
    task: 'image',
    targetText?: string,
    imagePage?: XhsImagePageRef,
  ) => StudioExecutionInput
}

export function useXhsImages(options: UseXhsImagesOptions) {
  const { context, actions, getState, aliveRef, commitPage, persistDraft, buildInput } = options
  const [pageUrls, setPageUrls] = useState<Readonly<Record<string, string>>>({})
  const urlsRef = useRef<Record<string, string>>({})
  const [loadErrors, setLoadErrors] = useState<Readonly<Record<string, string>>>({})
  const loadErrorsRef = useRef<Record<string, string>>({})
  const imageAbortRef = useRef<AbortController | null>(null)
  const runEpochRef = useRef(0)
  const persistFailuresRef = useRef(0)
  const channel: VisualImageChannel = useMemo(() => createOfficialVisualImageChannel(), [])

  /** Cancel in-flight page image work and invalidate its eventual page patches. */
  const invalidateRuns = useCallback((): void => {
    runEpochRef.current += 1
    imageAbortRef.current?.abort()
  }, [])

  const recordLoadError = useCallback((attachmentId: string, message: string): void => {
    const next = { ...loadErrorsRef.current }
    if (message) next[attachmentId] = message
    else delete next[attachmentId]
    loadErrorsRef.current = next
    setLoadErrors(next)
  }, [])

  useEffect(() => {
    return () => {
      for (const url of Object.values(urlsRef.current)) {
        try { URL.revokeObjectURL(url) } catch { /* already released */ }
      }
      urlsRef.current = {}
    }
  }, [])

  const loadPageUrl = useCallback(async (page: XhsImagePage): Promise<boolean> => {
    if (!isVerifiedXhsPageImage(page)) return false
    if (urlsRef.current[page.attachmentId]) return true
    const loaded = await channel.loadAttachment(page.sessionId, {
      attachmentId: page.attachmentId,
      mediaType: page.mediaType,
      bytes: page.bytes,
      width: page.width,
      height: page.height,
    })
    if (!aliveRef.current) return false
    if (!loaded.ok) {
      recordLoadError(page.attachmentId, loaded.message || '读取官方图片附件失败，未展示。')
      return false
    }
    if (!loaded.digestVerified) {
      recordLoadError(page.attachmentId, '图片附件内容哈希未通过核验，未展示。')
      return false
    }
    try {
      const url = URL.createObjectURL(new Blob([attachmentBlobPart(loaded.bytes)], { type: page.mediaType }))
      urlsRef.current = { ...urlsRef.current, [page.attachmentId]: url }
      recordLoadError(page.attachmentId, '')
      setPageUrls({ ...urlsRef.current })
      return true
    } catch {
      recordLoadError(page.attachmentId, '浏览器无法为已核验图片创建本地预览。')
      return false
    }
  }, [aliveRef, channel, recordLoadError])

  const retryLoadPageUrl = useCallback(async (pageId: string): Promise<boolean> => {
    const page = getState().pages.find((item) => item.id === pageId)
    if (!page) return false
    return loadPageUrl(page)
  }, [getState, loadPageUrl])

  const failPageImage = async (pageId: string, message: string): Promise<boolean> => {
    const current = getState()
    if (!current.pages.some((page) => page.id === pageId)) return false
    const next = commitPage(pageId, {
      status: 'failed',
      error: message.slice(0, 300),
      dirty: false,
      attachmentId: '',
      sessionId: '',
      mediaType: '',
      bytes: 0,
      width: 0,
      height: 0,
    })
    if (next && next !== current) {
      const saved = await persistDraft(next)
      if (!saved) {
        persistFailuresRef.current += 1
        notify(actions, '本页失败状态未能保存到草稿；请稍后重试保存。', 'warning')
      }
    }
    return false
  }

  /** Generate (or regenerate) exactly one page image by stable page ID; other pages untouched. */
  const runPageImage = async (pageId: string): Promise<boolean> => {
    const epoch = runEpochRef.current
    const cancelled = (): boolean => epoch !== runEpochRef.current
    const fail = (message: string): Promise<boolean> => (
      cancelled() ? Promise.resolve(false) : failPageImage(pageId, message)
    )
    const adapter = context?.execution
    const current = getState()
    const index = current.pages.findIndex((page) => page.id === pageId)
    const page = index >= 0 ? current.pages[index] : undefined
    if (!page) return false
    if (!adapter) return fail('当前宿主未提供 AI 执行入口，图片未生成。')
    const fresh = adapter.status()
    if (fresh.state !== 'ready') return fail(fresh.reason || '当前空间尚未配置可用模型。')
    const binding = xhsBinding('image')
    if (!binding.ready) {
      return fail('生图动作尚未注册到共享注册表（xiaohongshu:image），图片未生成；文字稿已保留，待注册接入后可重试本页。')
    }
    const controller = new AbortController()
    imageAbortRef.current = controller
    const baselineCaption = page.caption
    const started = commitPage(pageId, { status: 'running', error: '' })
    if (started === current) return false
    try {
      const outcome = await submitStudioAction(adapter, buildInput('image', '', {
        index,
        page,
        totalPages: current.pages.length,
      }), {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 240_000,
      })
      if (!aliveRef.current) return false
      if (cancelled()) return false
      if (controller.signal.aborted) return fail('已取消本页生成。')
      if (outcome.status !== 'completed') {
        return fail(outcome.error || outcome.message || '生图任务未完成。')
      }
      const sessionId = outcome.sessionId
      if (!sessionId) return fail('生图会话未返回，无法核验图片附件。')
      const events = await channel.readEvents(sessionId)
      if (!aliveRef.current) return false
      if (cancelled()) return false
      if (controller.signal.aborted) return fail('已取消本页生成。')
      const evidence = extractImageEvidence(events.records)
      const image = latestVerifiedImage(evidence.images)
      if (!image) {
        const failures = [...evidence.failures].sort((a, b) => (b.seq ?? -1) - (a.seq ?? -1))
        return fail(failures[0]?.message || 'codex_image_generate 未返回可核验的图片附件。')
      }
      const loaded = await channel.loadAttachment(sessionId, image.attachment)
      if (!aliveRef.current) return false
      if (cancelled()) return false
      if (!loaded.ok) return fail(loaded.message)
      if (!loaded.digestVerified) return fail('图片附件内容哈希未通过核验，未标记完成。')
      const latestPage = getState().pages.find((item) => item.id === pageId)
      if (!latestPage) return false
      const previousId = latestPage.attachmentId
      let objectUrl = ''
      try {
        objectUrl = URL.createObjectURL(new Blob([attachmentBlobPart(loaded.bytes)], { type: image.attachment.mediaType }))
      } catch {
        return fail('浏览器无法预览已核验的图片，未标记完成。')
      }
      urlsRef.current = { ...urlsRef.current, [image.attachment.attachmentId]: objectUrl }
      recordLoadError(image.attachment.attachmentId, '')
      setPageUrls({ ...urlsRef.current })
      if (previousId && previousId !== image.attachment.attachmentId) {
        const oldUrl = urlsRef.current[previousId]
        if (oldUrl) {
          try { URL.revokeObjectURL(oldUrl) } catch { /* ignore */ }
          const rest = { ...urlsRef.current }
          delete rest[previousId]
          urlsRef.current = rest
          setPageUrls(rest)
        }
      }
      const patch = verifiedXhsImagePatch(latestPage, {
        attachmentId: image.attachment.attachmentId,
        sessionId,
        mediaType: image.attachment.mediaType,
        bytes: image.attachment.bytes,
        width: image.attachment.width,
        height: image.attachment.height,
      }, baselineCaption)
      if (!patch) return fail('图片附件引用不完整，未标记完成。')
      if (cancelled()) return false
      const next = commitPage(pageId, patch)
      if (next !== getState()) return false
      const saved = await persistDraft(next)
      if (!aliveRef.current) return true
      if (!saved) {
        persistFailuresRef.current += 1
        notify(actions, '本页图片已核验并回填，但草稿保存失败；请勿刷新，稍后重试保存。', 'error')
      }
      return true
    } catch (error) {
      if (!aliveRef.current) return false
      if (cancelled()) return false
      if (controller.signal.aborted) return fail('已取消本页生成。')
      const raw = error instanceof Error ? error.message : '生图调用失败'
      const message = /ACTION_UNKNOWN|未知创作动作|未注册/.test(raw)
        ? '生图动作尚未注册到共享注册表（xiaohongshu:image），图片未生成；文字稿已保留，待注册接入后可重试本页。'
        : raw
      return fail(message)
    } finally {
      if (imageAbortRef.current === controller) imageAbortRef.current = null
    }
  }

  const runAllPageImages = async (total?: number): Promise<{
    readonly done: number
    readonly failed: number
    readonly cancelled: boolean
    readonly persistFailed: number
  }> => {
    const epoch = runEpochRef.current
    const persistFailuresAtStart = persistFailuresRef.current
    const pages = getState().pages
    const ids = pages.slice(0, total ?? pages.length).map((page) => page.id)
    let done = 0
    let failed = 0
    let wasCancelled = false
    for (const pageId of ids) {
      if (!aliveRef.current || epoch !== runEpochRef.current || imageAbortRef.current?.signal.aborted) {
        wasCancelled = epoch !== runEpochRef.current
        break
      }
      if (!getState().pages.some((page) => page.id === pageId)) {
        failed += 1
        continue
      }
      const ok = await runPageImage(pageId)
      if (epoch !== runEpochRef.current) {
        wasCancelled = true
        break
      }
      if (ok) done += 1
      else failed += 1
    }
    return {
      done,
      failed,
      cancelled: wasCancelled,
      persistFailed: persistFailuresRef.current - persistFailuresAtStart,
    }
  }

  const downloadCurrentPage = async (pageId: string): Promise<void> => {
    const current = getState()
    const index = current.pages.findIndex((page) => page.id === pageId)
    const page = index >= 0 ? current.pages[index] : undefined
    if (!page || !isVerifiedXhsPageImage(page)) {
      notify(actions, '本页没有可核验的图片可下载；请先生成本页图片。', 'warning')
      return
    }
    let url = urlsRef.current[page.attachmentId]
    if (!url) {
      const loaded = await loadPageUrl(page)
      if (!aliveRef.current) return
      url = loaded ? (urlsRef.current[page.attachmentId] ?? '') : ''
      if (!url) {
        notify(actions, '本页图片附件已核验，但本地预览读取失败；未下载，请重试读取。', 'warning')
        return
      }
    }
    if (typeof document === 'undefined') {
      notify(actions, '当前环境不能创建下载；草稿与已核验图片保留。', 'error')
      return
    }
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `xiaohongshu-page-${index + 1}.${extensionForMediaType(page.mediaType)}`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    notify(actions, `已开始下载第 ${index + 1} 页已核验图片。`, 'ok')
  }

  return {
    pageUrls,
    loadErrors,
    imageAbortRef,
    runEpochRef,
    invalidateRuns,
    loadPageUrl,
    retryLoadPageUrl,
    runPageImage,
    runAllPageImages,
    downloadCurrentPage,
  }
}
