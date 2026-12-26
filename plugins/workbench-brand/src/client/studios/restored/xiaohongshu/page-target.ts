/**
 * Xiaohongshu per-page targeting orchestration, decoupled from React.
 *
 * Every verified page keeps its own source session. Both flows open that exact
 * session before any handoff/attachment and never send or modify the page.
 */
import type { StudioActions, StudioContext, StudioDraftFileResult } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import {
  buildVisualTargetDraftText,
  visualRegionLocation,
  type NormalizedRegionRect,
} from '../visual-chat/target-draft.ts'
import {
  isVerifiedXhsPageImage,
  type XhsExtendedState,
  type XhsImagePage,
} from './pages.ts'

export interface XhsRegionTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export interface XhsPageTargetDeps {
  readonly getState: () => XhsExtendedState
  readonly actions?: StudioActions
  readonly context?: StudioContext
}

function resolveTargetPage(
  state: XhsExtendedState,
  pageRef: number | string,
): { readonly page: XhsImagePage; readonly index: number } | null {
  const pages = Array.isArray(state.pages) ? state.pages : []
  let index = -1
  if (typeof pageRef === 'string') {
    index = pages.findIndex((page) => page.id === pageRef)
  } else if (Number.isInteger(pageRef) && pageRef >= 0 && pageRef < pages.length) {
    index = pageRef
  }
  const page = index >= 0 ? pages[index] : undefined
  if (!page || !isVerifiedXhsPageImage(page) || !page.sessionId) return null
  return { page, index }
}

/** Explicit user rectangle: open this page's source conversation and carry only its location note. */
export async function handoffXhsPageRegion(
  deps: XhsPageTargetDeps,
  pageRef: number | string,
  attachmentId: string,
  region: NormalizedRegionRect,
  versionLabel: string,
): Promise<XhsRegionTargetOutcome> {
  const current = deps.getState()
  const resolved = resolveTargetPage(current, pageRef)
  if (!resolved || !attachmentId || resolved.page.attachmentId !== attachmentId) {
    return { ok: false, message: '本页图片或会话绑定已变化，未转交选区说明；请重新框选。' }
  }
  const page = resolved.page
  const actions = deps.actions
  if (typeof actions?.bringToConversation !== 'function' || typeof actions.openSession !== 'function') {
    return { ok: false, message: '当前宿主不能打开本页原对话，选区说明未转交；可复制本页文案。' }
  }
  let opened = false
  try {
    opened = actions.openSession(page.sessionId, `小红书快捷创作 · ${versionLabel}`)
  } catch {
    opened = false
  }
  if (!opened) {
    return { ok: false, message: '未能打开本页原对话，选区说明未转交；原稿和图片保持不变。' }
  }
  const workTitle = current.title.trim() || current.topic.trim() || '未命名作品'
  const location = visualRegionLocation(region)
  const draftText = buildVisualTargetDraftText({
    pageLabel: '小红书快捷创作',
    title: workTitle,
    versionLabel,
    region,
  })
  const placed = await handoffDraft(actions, {
    pageId: 'xiaohongshu',
    methodId: 'xiaohongshu-region-target',
    title: workTitle,
    draftText,
    context: deps.context,
    items: [{ id: `${page.attachmentId}:region`, text: `${versionLabel}：${location}` }],
    selectedItemIds: [page.attachmentId],
    targetItemId: page.attachmentId,
    targetSessionId: page.sessionId,
    mode: 'rewrite',
  })
  if (!placed) {
    notify(actions, '未能把选区说明带到本页原对话，原稿和图片保持不变。', 'warning')
    return { ok: false, message: '未能把选区说明带到本页原对话，原稿和图片保持不变。' }
  }
  notify(actions, '已把本页选区位置带到原对话，尚未发送；请补充修改要求。', 'ok')
  return { ok: true, message: '已把选区位置和修改要求带到本页原对话，尚未发送；请补充要求后自行发送。' }
}

/** Explicit user click on a local crop: open this page's session, then ask the host to stage one image attachment. */
export async function attachXhsPageCrop(
  deps: XhsPageTargetDeps,
  pageRef: number | string,
  attachmentId: string,
  blob: Blob,
  fileName: string,
): Promise<StudioDraftFileResult> {
  const resolved = resolveTargetPage(deps.getState(), pageRef)
  if (!resolved || !attachmentId || resolved.page.attachmentId !== attachmentId) {
    return { ok: false, message: '本页图片或会话绑定已变化，未附加旧局部图；请重新框选。' }
  }
  const page = resolved.page
  const actions = deps.actions
  if (typeof actions?.openSession !== 'function') {
    return { ok: false, message: '当前宿主不能打开本页原对话，局部图未加入附件；仍可复制或下载。' }
  }
  if (typeof actions.attachDraftFile !== 'function') {
    return { ok: false, message: '当前宿主未提供原生图片附件入口；仍可复制或下载局部图。' }
  }
  let opened = false
  try {
    opened = actions.openSession(page.sessionId, '小红书快捷创作 · 本页原会话')
  } catch {
    opened = false
  }
  if (!opened) {
    return { ok: false, message: '未能打开本页原对话，局部图未加入附件；请稍后重试。' }
  }
  try {
    const result = await actions.attachDraftFile({ blob, fileName, expectedSessionId: page.sessionId })
    notify(actions, result.ok
      ? '局部图已加入本页原对话输入框附件，尚未发送。'
      : '局部图未加入附件；原稿、图片和选区保持不变。', result.ok ? 'ok' : 'warning')
    return result
  } catch {
    return { ok: false, message: '原生图片附件未能加入，尚未发送；局部图未被修改。' }
  }
}
