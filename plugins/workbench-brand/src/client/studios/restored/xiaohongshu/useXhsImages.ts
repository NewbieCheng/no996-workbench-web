/**
 * Xiaohongshu page-image lifecycle: per-page verified attachment loading,
 * single-page retry/generate, sequential all-page generation and local PNG
 * download. Only verified official attachments become preview URLs.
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
import type { XhsExtendedState, XhsImagePage } from './pages.ts'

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
  readonly state: XhsExtendedState
  readonly stateRef: { current: XhsExtendedState }
  readonly aliveRef: { current: boolean }
  readonly updatePage: (index: number, patch: Partial<XhsImagePage>) => void
  readonly buildInput: (
    task: 'image',
    targetText?: string,
    imagePage?: XhsImagePageRef,
  ) => StudioExecutionInput
}

export function useXhsImages(options: UseXhsImagesOptions) {
  const { context, actions, state, stateRef, aliveRef, updatePage, buildInput } = options
  const [pageUrls, setPageUrls] = useState<Readonly<Record<string, string>>>({})
  const urlsRef = useRef<Record<string, string>>({})
  const imageAbortRef = useRef<AbortController | null>(null)
  const channel: VisualImageChannel = useMemo(() => createOfficialVisualImageChannel(), [])

  useEffect(() => {
    return () => {
      for (const url of Object.values(urlsRef.current)) {
        try { URL.revokeObjectURL(url) } catch { /* already released */ }
      }
      urlsRef.current = {}
    }
  }, [])

  const loadPageUrl = useCallback(async (page: XhsImagePage): Promise<void> => {
    if (!page.attachmentId || !page.sessionId || urlsRef.current[page.attachmentId]) return
    const loaded = await channel.loadAttachment(page.sessionId, {
      attachmentId: page.attachmentId,
      mediaType: page.mediaType || 'image/png',
      bytes: page.bytes,
      width: page.width,
      height: page.height,
    })
    if (!loaded.ok || !aliveRef.current) return
    try {
      const url = URL.createObjectURL(new Blob([attachmentBlobPart(loaded.bytes)], { type: page.mediaType || 'image/png' }))
      urlsRef.current = { ...urlsRef.current, [page.attachmentId]: url }
      setPageUrls({ ...urlsRef.current })
    } catch { /* preview unavailable; record stays downloadable after reload */ }
  }, [aliveRef, channel])

  const failPageImage = (index: number, message: string): boolean => {
    updatePage(index, { status: 'failed', error: message.slice(0, 300) })
    return false
  }

  /** Generate (or regenerate) exactly one page image; other pages are untouched. */
  const runPageImage = async (index: number): Promise<boolean> => {
    const adapter = context?.execution
    const page = stateRef.current.pages[index]
    if (!page) return false
    if (!adapter) return failPageImage(index, '当前宿主未提供 AI 执行入口，图片未生成。')
    const fresh = adapter.status()
    if (fresh.state !== 'ready') return failPageImage(index, fresh.reason || '当前空间尚未配置可用模型。')
    const binding = xhsBinding('image')
    if (!binding.ready) {
      return failPageImage(index, '生图动作尚未注册到共享注册表（xiaohongshu:image），图片未生成；文字稿已保留，待注册接入后可重试本页。')
    }
    const controller = new AbortController()
    imageAbortRef.current = controller
    updatePage(index, { status: 'running', error: '' })
    try {
      const outcome = await submitStudioAction(adapter, buildInput('image', '', {
        index,
        page,
        totalPages: stateRef.current.pages.length || state.pages.length,
      }), {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 240_000,
      })
      if (!aliveRef.current) return false
      if (controller.signal.aborted) return failPageImage(index, '已取消本页生成。')
      if (outcome.status !== 'completed') {
        return failPageImage(index, outcome.error || outcome.message || '生图任务未完成。')
      }
      const sessionId = outcome.sessionId
      if (!sessionId) return failPageImage(index, '生图会话未返回，无法核验图片附件。')
      const events = await channel.readEvents(sessionId)
      if (!aliveRef.current || controller.signal.aborted) return failPageImage(index, '已取消本页生成。')
      const evidence = extractImageEvidence(events.records)
      const image = latestVerifiedImage(evidence.images)
      if (!image) {
        const failures = [...evidence.failures].sort((a, b) => (b.seq ?? -1) - (a.seq ?? -1))
        return failPageImage(index, failures[0]?.message || 'codex_image_generate 未返回可核验的图片附件。')
      }
      const loaded = await channel.loadAttachment(sessionId, image.attachment)
      if (!aliveRef.current) return false
      if (!loaded.ok) return failPageImage(index, loaded.message)
      const previousId = stateRef.current.pages[index]?.attachmentId
      let objectUrl = ''
      try {
        objectUrl = URL.createObjectURL(new Blob([attachmentBlobPart(loaded.bytes)], { type: image.attachment.mediaType }))
      } catch {
        return failPageImage(index, '浏览器无法预览已核验的图片，未标记完成。')
      }
      urlsRef.current = { ...urlsRef.current, [image.attachment.attachmentId]: objectUrl }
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
      updatePage(index, {
        status: 'done',
        error: '',
        dirty: false,
        attachmentId: image.attachment.attachmentId,
        sessionId,
        mediaType: image.attachment.mediaType,
        bytes: image.attachment.bytes,
        width: image.attachment.width,
        height: image.attachment.height,
      })
      return true
    } catch (error) {
      if (!aliveRef.current) return false
      if (controller.signal.aborted) return failPageImage(index, '已取消本页生成。')
      const raw = error instanceof Error ? error.message : '生图调用失败'
      const message = /ACTION_UNKNOWN|未知创作动作|未注册/.test(raw)
        ? '生图动作尚未注册到共享注册表（xiaohongshu:image），图片未生成；文字稿已保留，待注册接入后可重试本页。'
        : raw
      return failPageImage(index, message)
    } finally {
      if (imageAbortRef.current === controller) imageAbortRef.current = null
    }
  }

  const runAllPageImages = async (total: number): Promise<{ readonly done: number; readonly failed: number }> => {
    let done = 0
    let failed = 0
    for (let index = 0; index < total; index += 1) {
      if (!aliveRef.current || imageAbortRef.current?.signal.aborted) break
      const ok = await runPageImage(index)
      if (ok) done += 1
      else failed += 1
    }
    return { done, failed }
  }

  const downloadCurrentPage = (activePage: number): void => {
    const page = state.pages[activePage]
    const url = page?.attachmentId ? pageUrls[page.attachmentId] : ''
    if (!page || page.status !== 'done' || !url) {
      notify(actions, '本页没有可核验的图片可下载；请先生成本页图片。', 'warning')
      return
    }
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `xiaohongshu-page-${activePage + 1}.${extensionForMediaType(page.mediaType)}`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    notify(actions, `已开始下载第 ${activePage + 1} 页图片。`, 'ok')
  }

  return {
    pageUrls,
    imageAbortRef,
    loadPageUrl,
    runPageImage,
    runAllPageImages,
    downloadCurrentPage,
  }
}
