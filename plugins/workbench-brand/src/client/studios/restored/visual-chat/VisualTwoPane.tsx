/**
 * Presentational two-pane shell shared by 产品细节图 / 模板海报 / 海报复刻 / 电商详情页.
 *
 * Left: honest entry/status for the official AI conversation (the official
 * conversation itself opens in the Host's official split pane at the exact
 * tracked session; this page never draws bubbles, a composer or a sender).
 * Right: only verified official image attachments, versions, comparison and
 * download. No network, storage or model calls live in this file.
 */
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Copy, Download, ExternalLink, Maximize2, RefreshCw, ShieldAlert, Square } from 'lucide-react'
import type { StudioActions, StudioContext } from '../../types.ts'
import { Button, Checkbox, Pressable, Segmented } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { handoffDraft, notify, RestoredBody, RestoredHeader, RestoredRoot } from '../shared/restored.tsx'
import { isTallImage, visualTwoPaneCopy } from './config.ts'
import { downloadFileName, formatImageBytes } from './receipts.ts'
import type { DisplayImage, OfficialImageSessionController, VisualPageKind } from './useOfficialImageSession.ts'
import { VisualRegionPicker } from './VisualRegionPicker.tsx'
import { buildVisualTargetDraftText, visualRegionLocation, type NormalizedRegionRect } from './target-draft.ts'
import { copyLocalCropPng, cropVerifiedImage, downloadLocalCrop } from './image-crop.ts'
import { EmptyGallery } from './EmptyGallery.tsx'
import { ImageViewer, type ViewerState } from './VisualViewer.tsx'
import { NoticeLine } from './VisualNotice.tsx'

export interface VisualTwoPaneProps {
  readonly pageId: VisualPageKind
  readonly title: string
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly session: OfficialImageSessionController
  readonly onOpenLegacy: () => void
  readonly onOpenAssistant?: () => void
}

function versionLabel(pageId: VisualPageKind, index: number): string {
  if (pageId === 'detail-page') return `画面 ${index + 1}`
  if (pageId === 'poster-remake') return `结果 ${index + 1}`
  return `第 ${index + 1} 版`
}

function downloadVerifiedImage(image: DisplayImage, nameBase: string, version: number): boolean {
  if (typeof document === 'undefined') return false
  try {
    const anchor = document.createElement('a')
    anchor.href = image.objectUrl
    anchor.download = downloadFileName(nameBase, version, image.attachment.mediaType)
    anchor.rel = 'noopener'
    anchor.style.display = 'none'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    return true
  } catch {
    return false
  }
}

export function VisualTwoPane({
  pageId,
  title,
  context,
  actions,
  session,
  onOpenLegacy,
}: VisualTwoPaneProps) {
  const copy = visualTwoPaneCopy(pageId)
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null)
  const [selectedReferenceId, setSelectedReferenceId] = useState<string | null>(null)
  const [viewer, setViewer] = useState<ViewerState | null>(null)
  const [mobilePane, setMobilePane] = useState<'result' | 'chat'>('result')
  const [downloadNote, setDownloadNote] = useState('')
  const [targetNote, setTargetNote] = useState('')
  const [targeting, setTargeting] = useState(false)
  const [cropPreview, setCropPreview] = useState<{
    readonly url: string
    readonly blob: Blob
    readonly width: number
    readonly height: number
    readonly imageId: string
  } | null>(null)
  const [cropNote, setCropNote] = useState('')
  const [attaching, setAttaching] = useState(false)
  const [chatCollapsed, setChatCollapsed] = useState(false)
  const [chatWidth, setChatWidth] = useState(348)
  const [splitDragging, setSplitDragging] = useState(false)
  const splitDragRef = useRef<{ readonly startX: number; readonly startWidth: number } | null>(null)
  const cropUrlRef = useRef('')
  const cropRequestRef = useRef(0)
  const attachRequestRef = useRef(0)
  const mountedRef = useRef(true)

  const CHAT_MIN_WIDTH = 280
  const CHAT_MAX_WIDTH = 480
  const CHAT_DEFAULT_WIDTH = 348
  const clampChatWidth = (value: number): number => Math.min(CHAT_MAX_WIDTH, Math.max(CHAT_MIN_WIDTH, value))

  const onSplitPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || chatCollapsed) return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    splitDragRef.current = { startX: event.clientX, startWidth: chatWidth }
    setSplitDragging(true)
  }

  const onSplitPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const dragState = splitDragRef.current
    if (!dragState || !event.currentTarget.hasPointerCapture?.(event.pointerId)) return
    setChatWidth(clampChatWidth(dragState.startWidth + (event.clientX - dragState.startX)))
  }

  const finishSplitDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    }
    splitDragRef.current = null
    setSplitDragging(false)
  }

  const onSplitKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (chatCollapsed) return
    let next: number | null = null
    if (event.key === 'ArrowLeft') next = chatWidth - 16
    else if (event.key === 'ArrowRight') next = chatWidth + 16
    else if (event.key === 'Home') next = CHAT_MIN_WIDTH
    else if (event.key === 'End') next = CHAT_MAX_WIDTH
    if (next === null) return
    event.preventDefault()
    setChatWidth(clampChatWidth(next))
  }

  const visibleImages = session.gateMet ? session.images : []
  const latest = visibleImages.length > 0 ? visibleImages[visibleImages.length - 1]! : null
  const selectedReference = selectedReferenceId
    ? session.references.find((item) => item.id === selectedReferenceId) ?? null
    : null
  const viewingReference = selectedReference !== null
  const selectedResult = selectedResultId
    ? visibleImages.find((item) => item.id === selectedResultId) ?? latest
    : latest
  const stageImage = viewingReference ? selectedReference : selectedResult
  const stageImageIdRef = useRef(stageImage?.id)
  stageImageIdRef.current = stageImage?.id
  const selectedResultIndex = selectedResult ? visibleImages.findIndex((item) => item.id === selectedResult.id) : -1
  const referenceIndex = selectedReference ? session.references.findIndex((item) => item.id === selectedReference.id) : -1
  const stageTall = stageImage !== null
    && pageId === 'detail-page'
    && isTallImage(stageImage.attachment.width, stageImage.attachment.height)
  const stageLabel = viewingReference
    ? `参考图 ${Math.max(1, referenceIndex + 1)}`
    : selectedResult
      ? versionLabel(pageId, Math.max(0, selectedResultIndex))
      : copy.stageLabel
  const stageAlt = viewingReference
    ? `已核验的授权参考图（${stageImage?.attachment.width}×${stageImage?.attachment.height}）`
    : `已核验的${copy.title}成品（${stageImage?.attachment.width}×${stageImage?.attachment.height}）`

  const entryAvailable = session.entryAvailable
  const aiStatus: 'ready' | 'unavailable' = entryAvailable ? 'ready' : 'unavailable'
  const aiStatusTitle = !entryAvailable
    ? '当前宿主未提供官方对话入口（本页不直连模型）'
    : session.sessionId
      ? (session.running ? '官方会话运行中（在官方分屏中）' : '官方会话已绑定（在官方分屏中）')
      : '可打开官方对话（在官方分屏中）'

  const chatStateText = session.creating
    ? '正在创建官方会话…'
    : session.restoring
      ? '正在恢复上次官方会话并核验历史图片…'
      : session.sessionId
        ? (session.running ? '官方会话运行中（正在处理本轮）' : '官方会话已绑定，等待你在官方对话中继续')
        : '尚未开始官方对话'

  const handleDownload = () => {
    if (!stageImage) return
    const ok = viewingReference
      ? downloadVerifiedImage(stageImage, `${pageId}-reference`, Math.max(1, referenceIndex + 1))
      : downloadVerifiedImage(stageImage, pageId, Math.max(1, selectedResultIndex + 1))
    setDownloadNote(ok ? '已开始下载已核验的图片。' : '下载未能启动，请重试。')
  }

  useEffect(() => {
    setTargeting(false)
    cropRequestRef.current += 1
    attachRequestRef.current += 1
    setAttaching(false)
    if (cropUrlRef.current) {
      URL.revokeObjectURL(cropUrlRef.current)
      cropUrlRef.current = ''
    }
    setCropPreview(null)
    setCropNote('')
  }, [stageImage?.id, viewingReference])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      cropRequestRef.current += 1
      attachRequestRef.current += 1
      if (cropUrlRef.current && typeof URL !== 'undefined') URL.revokeObjectURL(cropUrlRef.current)
      cropUrlRef.current = ''
    }
  }, [])

  const handleRegionTarget = async (region: NormalizedRegionRect): Promise<void> => {
    if (!stageImage || viewingReference || !actions?.bringToConversation) return
    const version = versionLabel(pageId, Math.max(0, selectedResultIndex))
    const location = visualRegionLocation(region)
    const draftText = buildVisualTargetDraftText({
      pageLabel: copy.title,
      title,
      versionLabel: version,
      region,
    })
    setTargeting(false)
    const imageAtPick = stageImage
    const requestId = ++cropRequestRef.current
    if (cropUrlRef.current) {
      URL.revokeObjectURL(cropUrlRef.current)
      cropUrlRef.current = ''
    }
    setCropPreview(null)
    setCropNote('正在本机生成局部预览…')
    const cropResult = await cropVerifiedImage(
      imageAtPick.objectUrl,
      region,
      imageAtPick.attachment.width,
      imageAtPick.attachment.height,
    ).catch(() => ({ ok: false as const, reason: '局部预览暂时不可用' }))
    if (!mountedRef.current || cropRequestRef.current !== requestId || stageImageIdRef.current !== imageAtPick.id) return
    if (cropResult.ok) {
      if (cropUrlRef.current) URL.revokeObjectURL(cropUrlRef.current)
      let url = ''
      try {
        url = URL.createObjectURL(cropResult.value.blob)
      } catch {
        setCropNote('局部预览链接未能创建；仍只带位置说明，不上传截图。')
      }
      if (!url) {
        cropUrlRef.current = ''
      } else {
        cropUrlRef.current = url
        setCropPreview({
          url,
          blob: cropResult.value.blob,
          width: cropResult.value.width,
          height: cropResult.value.height,
          imageId: imageAtPick.id,
        })
        setCropNote(`已在本机裁出 ${cropResult.value.width}×${cropResult.value.height} 局部图（含少量上下文边距），尚未上传或附图。`)
      }
    } else {
      if (cropUrlRef.current) {
        URL.revokeObjectURL(cropUrlRef.current)
        cropUrlRef.current = ''
      }
      setCropPreview(null)
      setCropNote(`${cropResult.reason}；仍只带位置说明，不上传截图。`)
    }
    try {
      const placed = await handoffDraft(actions, {
        pageId,
        methodId: 'visual-region-target',
        title,
        draftText,
        context,
        items: [{ id: `${imageAtPick.id}:region`, text: `${version}：${location}` }],
        selectedItemIds: [imageAtPick.id],
        targetItemId: imageAtPick.id,
        targetSessionId: session.sessionId,
        mode: 'rewrite',
      })
      setTargetNote(placed
        ? '已把选区位置和说明带到原生对话（输入框或剪贴板），尚未发送；请补充修改要求。未自动上传截图或蒙版。'
        : '未能把选区说明带到原生对话；原稿和图片保持不变。')
      notify(actions, placed
        ? '已把框选位置带到原生对话，尚未发送；未自动上传截图。'
        : '未能带到原生对话，图片保持不变。', placed ? 'ok' : 'warning')
    } catch {
      setTargetNote('未能把选区说明带到原生对话；原稿和图片保持不变。')
      notify(actions, '未能带到原生对话，图片保持不变。', 'warning')
    }
  }

  const handleCopyCrop = async (): Promise<void> => {
    if (!cropPreview) return
    const urlAtClick = cropPreview.url
    const copied = await copyLocalCropPng(cropPreview.blob)
    if (!mountedRef.current || cropUrlRef.current !== urlAtClick) return
    setCropNote(copied
      ? '已复制局部图；请在原生输入框手动粘贴，尚未自动附图。'
      : '当前浏览器不能直接复制图片；可下载局部图，再用原生加号手动添加。')
  }

  const handleDownloadCrop = (): void => {
    if (!cropPreview) return
    const downloaded = downloadLocalCrop(cropPreview.blob, `${pageId}-局部选区.png`)
    setCropNote(downloaded
      ? '已开始下载局部图；尚未上传或附图。'
      : '局部图下载未能启动，请重新框选。')
  }

  const handleAttachCrop = async (): Promise<void> => {
    if (!cropPreview || attaching || !actions?.attachDraftFile) return
    if (!session.sessionId) {
      setCropNote('尚未绑定当前作品的原生对话，未附加图片；请先打开官方对话。')
      return
    }
    const preview = cropPreview
    const requestId = ++attachRequestRef.current
    setAttaching(true)
    setCropNote('正在把局部图加入当前作品的原生输入框附件，尚未发送…')
    try {
      const result = await actions.attachDraftFile({
        blob: preview.blob,
        fileName: `${pageId}-局部选区.png`,
        expectedSessionId: session.sessionId,
      })
      if (!mountedRef.current || attachRequestRef.current !== requestId) return
      setAttaching(false)
      if (result.ok) {
        setCropNote(result.mode === 'upload'
          ? '已加入当前原生输入框附件，正在由官方上传；尚未发送，请以原生附件条状态为准，核对后自行发送。'
          : '已加入当前原生输入框附件，尚未发送；发送时会随消息提交，请核对后自行发送。')
        notify(actions, '局部图已加入原生输入框附件，尚未发送。', 'ok')
      } else {
        setCropNote(`未能附加到原生对话：${result.message}`)
        notify(actions, '局部图未加入原生输入框；原稿、图片和选区保持不变。', 'warning')
      }
    } catch {
      if (!mountedRef.current || attachRequestRef.current !== requestId) return
      setAttaching(false)
      setCropNote('未能附加到原生对话：附件入口暂时不可用，尚未发送；局部图保持不变。')
      notify(actions, '局部图未加入原生输入框；原稿、图片和选区保持不变。', 'warning')
    }
  }

  const openViewer = () => {
    if (!stageImage) return
    setViewer({
      image: stageImage,
      label: viewingReference
        ? `${copy.title} · 参考图 ${Math.max(1, referenceIndex + 1)}`
        : `${copy.title} · ${selectedResult ? versionLabel(pageId, Math.max(0, selectedResultIndex)) : copy.stageLabel}`,
      tall: pageId === 'detail-page' && isTallImage(stageImage.attachment.width, stageImage.attachment.height),
      nameBase: viewingReference ? `${pageId}-reference` : pageId,
      version: viewingReference ? Math.max(1, referenceIndex + 1) : Math.max(1, selectedResultIndex + 1),
    })
  }

  const gateNeedsConfirm = session.gateRequired && !session.confirmRights
  const gateNeedsReference = session.gateRequired && session.confirmRights && session.references.length === 0
  const waitingWithoutImage = Boolean(session.sessionId) && session.running && !stageImage && !gateNeedsConfirm && !gateNeedsReference

  let emptyTitle = copy.emptyTitle
  let emptyDesc = copy.emptyDesc
  if (!session.sessionId && session.restoring) {
    emptyTitle = '正在恢复官方会话…'
    emptyDesc = '正在从官方会话历史重新读取并核验图片附件，请稍候。'
  } else if (!entryAvailable) {
    emptyTitle = session.images.length > 0 ? '官方对话入口不可用' : '当前无法接入官方生图'
    emptyDesc = '当前宿主未提供打开官方对话的分屏入口，本页无法驱动官方会话，也不会直连模型、自绘聊天或展示占位图。'
  }

  const hasBoundSession = Boolean(session.sessionId)
  const workflowStep = session.running ? 2 : visibleImages.length > 0 ? 3 : hasBoundSession ? 2 : 1
  const galleryStateKey = session.running
    ? 'running'
    : viewingReference
      ? 'reference'
      : stageImage
        ? 'verified'
        : hasBoundSession
          ? 'waiting'
          : 'idle'
  const galleryStateText = session.running
    ? '官方会话运行中'
    : viewingReference
      ? '参考图 · 只读依据'
      : stageImage
        ? '已核验图片'
        : hasBoundSession
          ? '等待已核验图片'
          : '等待开始'

  const chatPane = (
    <aside className="vc-chat" aria-label="官方 AI 对话入口" data-vc-pane="chat">
      <div className="vc-kicker vc-chatKicker">
        <span className="vc-kickerNo">{copy.index}</span>
        <span className="vc-kickerText">官方 AI 对话</span>
        <span className="vc-pill">官方分屏</span>
        <Pressable
          type="button"
          className="vc-collapseToggle"
          data-vc-action="collapse-chat"
          onClick={() => setChatCollapsed(true)}
          title="收起对话引导，只看作品"
          aria-label="收起对话引导"
        >
          收起 <span aria-hidden="true">›</span>
        </Pressable>
      </div>
      <h2 className="vc-chatTitle">{hasBoundSession ? copy.boundTitle : copy.startTitle}</h2>
      {hasBoundSession ? (
        <p className="vc-chatLead is-compact">{copy.boundHint}</p>
      ) : (
        <p className="vc-chatLead">{copy.chatLead}</p>
      )}
      {session.gateRequired ? (
        <div className="vc-rights">
          <Checkbox
            checked={session.confirmRights}
            data-vc-action="confirm-rights"
            onChange={(checked) => session.setConfirmRights(checked)}
            label={<span>我确认拥有或已获授权使用本次复刻的参考图（需在官方对话中上传为附件）。</span>}
          />
        </div>
      ) : null}
      <div className="vc-chatCard" data-vc-chat-card="">
        <p className="vc-cardLabel">{hasBoundSession ? '当前官方会话' : '开始创作'}</p>
        <div className="vc-chatState">
          <span
            className={`vc-dot is-${session.running ? 'running' : session.sessionId ? 'ready' : 'idle'}`}
            aria-hidden="true"
          />
          <span data-vc-session-state={session.running ? 'running' : session.sessionId ? 'bound' : 'idle'}>{chatStateText}</span>
        </div>
        {session.sessionId ? (
          <p className="vc-sessionId">已绑定官方会话 <code title={session.sessionId}>{session.sessionId.slice(0, 8)}…</code></p>
        ) : null}
        <div className="vc-chatActions">
          {!session.sessionId ? (
            <Button
              type="button"
              variant="primary"
              data-vc-action="start"
              onClick={session.startOrOpen}
              disabled={session.creating || !entryAvailable || (session.gateRequired && !session.confirmRights)}
              title={!entryAvailable ? '当前宿主未提供官方对话入口' : session.gateRequired && !session.confirmRights ? '请先勾选授权确认' : undefined}
            >
              {session.creating
                ? '正在创建官方会话…'
                : !entryAvailable
                  ? '当前宿主无官方对话入口'
                  : '开始官方对话'}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              data-vc-action="open-dock"
              onClick={session.openDock}
              icon={<ExternalLink size={14} aria-hidden="true" />}
            >
              打开官方对话
            </Button>
          )}
          {session.sessionId && session.running ? (
            <Button
              type="button"
              variant="secondary"
              data-vc-action="cancel"
              onClick={session.cancelRun}
              icon={<Square size={12} aria-hidden="true" />}
            >
              取消本轮
            </Button>
          ) : null}
        </div>
        <p className="vc-fine" data-vc-chat-boundary="">
          对话输入、附件上传与工具调用都在官方对话分屏中进行；本页不自绘消息气泡、不另设输入框或发送器，只读取该会话真实返回并核验后的图片。
        </p>
      </div>
      {!entryAvailable ? (
        <p className="vc-message is-warning" role="status" data-vc-entry-missing="">
          当前宿主未提供打开官方对话分屏的入口：可先保留本页查看能力，但不会创建会话、直连模型或伪造图片。
        </p>
      ) : null}
      {!hasBoundSession ? (
        <div className="vc-example">
          <span className="vc-exampleLabel">可以这样说</span>
          <ul className="vc-tips">
            {copy.chatTips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
        </div>
      ) : null}
      <ol className="vc-steps" aria-label="使用步骤">
        {copy.steps.map((step, index) => {
          const stepNo = index + 1
          const stateName = stepNo < workflowStep ? 'done' : stepNo === workflowStep ? 'current' : 'todo'
          return (
            <li
              key={step}
              className={`vc-step is-${stateName}`}
              data-vc-step={stepNo}
              data-vc-step-state={stateName}
              aria-current={stateName === 'current' ? 'step' : undefined}
            >
              <span className="vc-stepNo" aria-hidden="true">{`0${stepNo}`}</span>
              <span className="vc-stepText">{step}</span>
              {stateName === 'current' ? <span className="vc-stepHere">当前</span> : null}
            </li>
          )
        })}
      </ol>
      <div className="vc-chatFoot">
        <span>模型、订阅与生图能力由当前空间的官方会话与插件提供。</span>
        <div className="vc-legacyBlock">
          <span className="vc-legacyKicker">旧版入口</span>
          <Pressable type="button" className="vc-linkBtn" data-visual-open-legacy="" onClick={onOpenLegacy}>
            <span>{copy.legacyLabel}</span>
            <span className="vc-linkArrow" aria-hidden="true">↗</span>
          </Pressable>
          <span className="vc-legacyHint">{copy.legacyHint}</span>
        </div>
      </div>
    </aside>
  )

  const resultPane = (
    <section className="vc-result" aria-label={copy.resultAriaLabel} data-vc-pane="result">
      <div className="vc-resultHead">
        <div className="vc-resultTitleGroup">
          <div className="vc-kicker vc-resultKicker">
            <span className="vc-kickerNo">{copy.index}</span>
            <span className="vc-kickerText">{copy.galleryKicker}</span>
            <span className="vc-resultState" data-vc-gallery-state={galleryStateKey}>
              <span
                className={`vc-dot is-${session.running ? 'running' : stageImage ? 'ready' : 'idle'}`}
                aria-hidden="true"
              />
              {galleryStateText}
            </span>
          </div>
          <div className="vc-resultTitleRow">
            <h2 className="vc-resultTitle">{copy.stageLabel}</h2>
            {stageImage ? <span className="vc-resultTag">{stageLabel}</span> : null}
          </div>
          <span className="vc-resultHint">{copy.galleryHint}</span>
        </div>
        <div className="vc-resultActions">
          {chatCollapsed ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-vc-action="expand-chat"
              onClick={() => setChatCollapsed(false)}
            >
              回到对话引导
            </Button>
          ) : null}
          {actions?.bringToConversation ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-vc-action="target-pick"
              aria-pressed={targeting}
              disabled={!stageImage || viewingReference}
              onClick={() => setTargeting((value) => !value)}
              title={viewingReference ? '参考图只作依据，不能直接修改' : '在图片上拖出要修改的区域'}
            >
              {targeting ? '取消指哪改' : '指哪改'}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-vc-action="refresh"
            onClick={session.refresh}
            disabled={!session.sessionId}
            title="重新读取并核验当前官方会话返回的图片"
            icon={<RefreshCw size={13} aria-hidden="true" />}
          >
            刷新核验
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-vc-action="download"
            onClick={handleDownload}
            disabled={!stageImage}
            icon={<Download size={13} aria-hidden="true" />}
          >
            下载当前
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-vc-action="fullscreen"
            onClick={openViewer}
            disabled={!stageImage}
            icon={<Maximize2 size={13} aria-hidden="true" />}
          >
            全屏查看
          </Button>
        </div>
      </div>

      {session.notice ? (
        <NoticeLine tone={session.notice.tone} message={session.notice.message} hook={session.notice.tone === 'error' || session.notice.tone === 'warning' ? 'action-warning' : 'action'} />
      ) : null}
      {session.eventsError ? (
        <NoticeLine tone="warning" message={session.eventsError} hook="events-error" />
      ) : null}
      {session.issue ? (
        <p className="vc-message is-error" role="alert" data-vc-issue={session.issue.kind}>
          <ShieldAlert size={14} aria-hidden="true" />
          <span>{session.issue.message}</span>
        </p>
      ) : null}
      {session.runNote ? (
        <p className={`vc-message is-${session.runNote.tone}`} role="status" data-vc-run-note="">{session.runNote.message}</p>
      ) : null}
      {session.truncated ? (
        <p className="vc-message is-warning" role="status" data-vc-truncated="">
          官方会话事件较多，仅核验了最近一段历史；更早的图片未在本页列出。
        </p>
      ) : null}
      {downloadNote ? <p className="vc-fine" role="status" data-vc-download-note="">{downloadNote}</p> : null}
      {targetNote ? <p className="vc-fine" role="status" data-vc-target-note="">{targetNote}</p> : null}
      {cropNote ? <p className="vc-fine" role="status" data-vc-crop-note="">{cropNote}</p> : null}
      {targeting && stageImage && !viewingReference ? (
        <p className="vc-fine" role="status" data-vc-target-hint="">
          在图片上拖出要修改的区域。只带位置说明和修改要求，不修改原件，不自动发送。
        </p>
      ) : null}

      {gateNeedsConfirm ? (
        <EmptyGallery
          pageId={pageId}
          mode="gate-confirm"
          kicker="授权门槛 · 先确认再开始"
          title="先确认参考图授权"
          desc="海报复刻要求授权参考图：请在左侧勾选授权确认，再开始官方对话并上传参考图。"
          caption={copy.emptyCaption}
          heldCount={session.heldCount}
          heldMessage={`已收到 ${session.heldCount} 张真实返回图片，但未通过授权门槛，不作为复刻成品展示。`}
          dataGate="confirm"
          emptyKind={!session.sessionId ? 'no-session' : 'no-image'}
        />
      ) : gateNeedsReference ? (
        <EmptyGallery
          pageId={pageId}
          mode="gate-reference"
          kicker="参考图门槛 · 等待授权参考图"
          title="等待授权参考图"
          desc="在官方对话中上传你有权使用的参考图并发送。检测到本会话真实上传的参考图后，核验通过的返回图片才会作为复刻成品显示。"
          caption={copy.emptyCaption}
          heldCount={session.heldCount}
          heldMessage={`已收到 ${session.heldCount} 张真实返回图片，已暂存但未展示；请先补充授权参考图。`}
          dataGate="reference"
          emptyKind={!session.sessionId ? 'no-session' : 'no-image'}
        />
      ) : (
        <>
          {stageImage ? (
            <div className="vc-figure">
              <div className="vc-stageBar">
                <span className="vc-stageKind">
                  <span className={`vc-stageKindMark${viewingReference ? ' is-reference' : ''}`} aria-hidden="true" />
                  {viewingReference ? '参考图 · 只读依据' : '已核验成品'}
                </span>
                <span className="vc-stageMeta">
                  {stageLabel}{stageTall ? ' · 长图整页滚动' : ''}
                </span>
              </div>
              <div
                className={`vc-stage${stageTall ? ' is-tall' : ''}${viewingReference ? ' is-reference' : ''}`}
                data-vc-stage=""
                data-vc-stage-kind={viewingReference ? 'reference' : 'result'}
                data-vc-stage-tall={stageTall ? 'true' : undefined}
              >
                <div className="vc-stageFrame">
                  <img
                    className="vc-stageImg"
                    src={stageImage.objectUrl}
                    alt={stageAlt}
                    data-verified-image={stageImage.id}
                    data-image-width={stageImage.attachment.width}
                    data-image-height={stageImage.attachment.height}
                    data-image-media-type={stageImage.attachment.mediaType}
                    data-image-bytes={stageImage.attachment.bytes}
                  />
                  {targeting && !viewingReference ? (
                    <VisualRegionPicker
                      width={stageImage.attachment.width}
                      height={stageImage.attachment.height}
                      onConfirm={(region) => void handleRegionTarget(region)}
                      onCancel={() => setTargeting(false)}
                    />
                  ) : null}
                </div>
              </div>
            </div>
          ) : waitingWithoutImage ? (
            <EmptyGallery
              pageId={pageId}
              mode="waiting"
              kicker="官方会话运行中"
              title="等待官方会话返回…"
              desc="官方对话正在运行；只有真实返回并通过回执与附件校验的图片才会显示在这里，不显示虚构进度或占位图。"
              caption="只展示核验通过的真实图片"
              waiting
              live
            />
          ) : (
            <EmptyGallery
              pageId={pageId}
              mode="empty"
              kicker={copy.emptyKicker}
              title={emptyTitle}
              desc={emptyDesc}
              caption={copy.emptyCaption}
              emptyKind={!session.sessionId ? 'no-session' : 'no-image'}
            />
          )}

          {cropPreview && stageImage && !viewingReference && cropPreview.imageId === stageImage.id ? (
            <div className="vc-cropPreview" data-vc-crop-preview="">
              <div className="vc-cropHead">
                <span>选区局部预览（仅在本机）</span>
                <span>{cropPreview.width}×{cropPreview.height} · PNG</span>
              </div>
              <img
                className="vc-cropImg"
                src={cropPreview.url}
                alt={`框选区域局部预览，${cropPreview.width}×${cropPreview.height}`}
                data-vc-crop-image=""
              />
              <div className="vc-cropActions">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  data-vc-action="copy-crop"
                  icon={<Copy size={13} aria-hidden="true" />}
                  onClick={() => void handleCopyCrop()}
                >
                  复制局部图
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  data-vc-action="download-crop"
                  icon={<Download size={13} aria-hidden="true" />}
                  onClick={handleDownloadCrop}
                >
                  下载局部图
                </Button>
                {actions?.attachDraftFile ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    data-vc-action="attach-crop"
                    disabled={attaching}
                    onClick={() => void handleAttachCrop()}
                  >
                    {attaching ? '正在加入附件…' : '附到原生输入框'}
                  </Button>
                ) : null}
              </div>
              <p className="vc-fine">
                局部图不会自动发送或设为蒙版。“附到原生输入框”只把这张局部图加入当前作品已绑定的原生对话草稿；是否上传成功以原生附件条为准，发送仍由你确认。
              </p>
            </div>
          ) : null}

          {session.running && stageImage ? (
            <p className="vc-message is-info" role="status" data-vc-running-note="">
              官方会话正在运行；新图返回并核验前，这里继续显示上一张已核验成品，旧版不会被清空。
            </p>
          ) : null}

          {stageImage ? (
            <div className="vc-provenance" data-vc-provenance={viewingReference ? 'reference' : 'result'}>
              <span>
                {viewingReference
                  ? `参考图 · 来自本会话官方附件`
                  : `${copy.title} · ${versionLabel(pageId, Math.max(0, selectedResultIndex))}${stageImage.turn !== undefined ? ` · 官方会话第 ${stageImage.turn} 回合` : ''}${stageImage.seq !== undefined ? ` · 事件 ${stageImage.seq}` : ''}`}
              </span>
              <span>
                {stageImage.attachment.width}×{stageImage.attachment.height} · {formatImageBytes(stageImage.attachment.bytes)} · {stageImage.attachment.mediaType}
              </span>
              <span className="vc-mono" title={stageImage.attachment.attachmentId}>
                {viewingReference ? '官方附件 ' : '回执附件 '}{stageImage.attachment.attachmentId.slice(0, 19)}…
              </span>
            </div>
          ) : null}

          {visibleImages.length > 0 ? (
            <div className="vc-tray" data-vc-versions="">
              <div className="vc-trayHead">
                <span className="vc-trayTitle">{pageId === 'detail-page' ? '已核验画面（逐次保留）' : '已核验版本'}</span>
                <span className="vc-trayMeta">{visibleImages.length} 张{pageId === 'poster-remake' ? '' : ' · 可切换查看'}</span>
              </div>
              <div className="vc-versions" role="group" aria-label="已核验版本">
                {visibleImages.map((image, index) => {
                  const label = versionLabel(pageId, index)
                  const active = !viewingReference && selectedResult?.id === image.id
                  return (
                    <Pressable
                      key={image.id}
                      type="button"
                      className={`vc-versionBtn${active ? ' is-active' : ''}`}
                      aria-pressed={active}
                      data-vc-version={index + 1}
                      data-verified-thumb={image.id}
                      title={`${label} · ${image.attachment.width}×${image.attachment.height}`}
                      onClick={() => { setSelectedReferenceId(null); setSelectedResultId(image.id) }}
                    >
                      <img src={image.objectUrl} alt={`${label} 缩略图`} loading="lazy" />
                      <span>{label}</span>
                    </Pressable>
                  )
                })}
              </div>
              {selectedResult && selectedResult.id !== latest?.id && !viewingReference ? (
                <Pressable type="button" className="vc-linkBtn" data-vc-action="latest" onClick={() => { setSelectedReferenceId(null); setSelectedResultId(null) }}>
                  回到最新一版
                </Pressable>
              ) : null}
            </div>
          ) : null}

          {session.gateRequired && session.confirmRights && session.references.length > 0 ? (
            <div className="vc-tray is-references" data-vc-references="">
              <div className="vc-trayHead">
                <span className="vc-trayTitle">授权参考图（来自本会话官方附件）</span>
                <span className="vc-trayMeta">{session.references.length} 张 · 可切换对照</span>
              </div>
              <div className="vc-versions" role="group" aria-label="授权参考图">
                {session.references.map((image, index) => {
                  const active = viewingReference && selectedReference?.id === image.id
                  return (
                    <Pressable
                      key={image.id}
                      type="button"
                      className={`vc-versionBtn${active ? ' is-active' : ''}`}
                      aria-pressed={active}
                      data-vc-reference={index + 1}
                      data-verified-thumb={image.id}
                      title={`参考图 ${index + 1} · ${image.attachment.width}×${image.attachment.height}`}
                      onClick={() => setSelectedReferenceId(image.id)}
                    >
                      <img src={image.objectUrl} alt={`参考图 ${index + 1} 缩略图`} loading="lazy" />
                      <span>参考图 {index + 1}</span>
                    </Pressable>
                  )
                })}
                {viewingReference && selectedResult ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    data-vc-action="back-to-result"
                    onClick={() => setSelectedReferenceId(null)}
                  >
                    查看结果
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {stageImage || visibleImages.length > 0 ? (
            <p className="vc-fine vc-resultFoot">
              {pageId === 'detail-page'
                ? '按屏制作/重做时，每张真实返回的画面都会保留为独立已核验画面；整张长图在可滚动视图里完整展示，不裁剪、不拼造。'
                : pageId === 'poster-remake'
                  ? '参考图与核验通过的新结果可分别切换查看与下载；无授权参考图时不会把返回图片当作复刻成品。'
                  : pageId === 'posters'
                    ? '右栏只展示官方会话真实返回并核验通过的图片；模板选择、文字方案编辑、草稿与历史请从左侧旧版入口进入，文字方案不会当作图片成品。'
                    : '同一对话里继续提出修改，官方返回的新图会核验为新版本并保留旧版；未核验通过的返回不会替换当前成品。'}
            </p>
          ) : null}
        </>
      )}

      {viewer ? (
        <ImageViewer
          viewer={viewer}
          onClose={() => setViewer(null)}
          onDownload={(image, nameBase, version) => { downloadVerifiedImage(image, nameBase, version) }}
        />
      ) : null}
    </section>
  )

  const titleId = 'vc-title'
  return (
    <RestoredRoot pageId={pageId} className="vc-root" labelledBy={titleId}>
      <RestoredHeader
        title={title}
        titleId={titleId}
        aiStatus={aiStatus}
        aiStatusTitle={aiStatusTitle}
        leading={
          <div className="vc-masthead">
            <span className="vc-mastheadKicker">
              <span className="vc-mastheadMark" aria-hidden="true" />
              视觉工坊
              <span className="vc-mastheadSep" aria-hidden="true">/</span>
              <span className="vc-mastheadNo">{copy.index}</span>
              <span className="vc-mastheadOf">/ 04</span>
            </span>
            <span className="vc-mastheadRight">
              <span
                className="vc-mastheadState"
                data-vc-head-state={session.running ? 'running' : session.sessionId ? 'bound' : 'idle'}
              >
                <span
                  className={`vc-dot is-${session.running ? 'running' : session.sessionId ? 'ready' : 'idle'}`}
                  aria-hidden="true"
                />
                {session.running ? '官方会话运行中' : session.sessionId ? '官方会话已绑定' : '尚未开始官方对话'}
              </span>
              <span className="vc-headHint">{copy.headHint}</span>
            </span>
          </div>
        }
        actions={null}
        onBack={actions?.onBack}
      />
      <RestoredBody defaultWidth={1600} minWidth={320} innerClassName="vc-bodyInner">
        <div className="vc-wrap">
          <div
            className="vc-page"
            data-vc-page={pageId}
            data-vc-mobile={mobilePane}
            data-vc-two-pane=""
            data-vc-session={session.sessionId ? 'bound' : 'none'}
            data-vc-running={session.running ? 'true' : 'false'}
          >
            <div className="vc-mobileSwitch">
              <Segmented
                value={mobilePane}
                options={[
                  { value: 'result', label: '看成品', data: { 'data-vc-mobile-tab': 'result' } },
                  { value: 'chat', label: '官方对话', data: { 'data-vc-mobile-tab': 'chat' } },
                ]}
                onChange={setMobilePane}
                ariaLabel="切换查看成品或官方对话"
                size="sm"
                mode="toggle"
              />
            </div>
            <div
              className={`vc-layout${chatCollapsed ? ' is-chat-collapsed' : ''}${splitDragging ? ' is-resizing' : ''}`}
              style={{ '--vc-chat-w': `${chatWidth}px` } as CSSProperties}
            >
              {chatPane}
              <div
                className="vc-split"
                role="separator"
                aria-orientation="vertical"
                aria-label="调整官方对话引导与作品画廊的宽度"
                aria-valuemin={CHAT_MIN_WIDTH}
                aria-valuemax={CHAT_MAX_WIDTH}
                aria-valuenow={chatWidth}
                tabIndex={chatCollapsed ? -1 : 0}
                data-vc-splitter=""
                title="拖动调整宽度，双击复位"
                onPointerDown={onSplitPointerDown}
                onPointerMove={onSplitPointerMove}
                onPointerUp={finishSplitDrag}
                onPointerCancel={finishSplitDrag}
                onLostPointerCapture={() => { splitDragRef.current = null; setSplitDragging(false) }}
                onDoubleClick={() => { splitDragRef.current = null; setChatWidth(CHAT_DEFAULT_WIDTH) }}
                onKeyDown={onSplitKeyDown}
              />
              {resultPane}
            </div>
          </div>
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
