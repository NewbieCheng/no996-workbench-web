/**
 * Presentational two-pane shell shared by 产品细节图 / 海报复刻 / 电商详情页.
 *
 * Left: honest entry/status for the official AI conversation (the official
 * conversation itself opens in the Host's official split pane at the exact
 * tracked session; this page never draws bubbles, a composer or a sender).
 * Right: only verified official image attachments, versions, comparison and
 * download. No network, storage or model calls live in this file.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, ExternalLink, Maximize2, RefreshCw, ShieldAlert, Square } from 'lucide-react'
import type { StudioActions, StudioContext } from '../../types.ts'
import { Button, Checkbox, Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { RestoredBody, RestoredHeader, RestoredRoot } from '../shared/restored.tsx'
import { isTallImage, visualTwoPaneCopy } from './config.ts'
import { downloadFileName, formatImageBytes } from './receipts.ts'
import type { DisplayImage, OfficialImageSessionController, VisualPageKind } from './useOfficialImageSession.ts'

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

interface ViewerState {
  readonly image: DisplayImage
  readonly label: string
  readonly tall: boolean
  readonly nameBase: string
  readonly version: number
}

function ImageViewer({ viewer, onClose }: { readonly viewer: ViewerState; readonly onClose: () => void }) {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  if (typeof document === 'undefined') return null
  const { image, label, tall, nameBase, version } = viewer
  const alt = `${label}（已核验官方图片附件）`
  return createPortal(
    <div
      className={`vc-viewer${tall ? ' is-tall' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`全屏查看：${label}`}
      data-vc-viewer=""
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="vc-viewerTop">
        <span className="vc-viewerTitle">{label}</span>
        <span className="vc-viewerMeta">{image.attachment.width}×{image.attachment.height} · {formatImageBytes(image.attachment.bytes)}</span>
        <span className="vc-viewerActions">
          <Button
            type="button"
            className="vc-btn vc-btn--sm"
            variant="outline"
            size="sm"
            icon={<Download size={13} aria-hidden="true" />}
            onClick={() => { downloadVerifiedImage(image, nameBase, version) }}
          >
            下载原图
          </Button>
          <Button type="button" className="vc-btn vc-btn--sm" variant="outline" size="sm" data-vc-viewer-close="" onClick={onClose}>关闭（Esc）</Button>
        </span>
      </div>
      <div className="vc-viewerScroll">
        <img className="vc-viewerImg" src={image.objectUrl} alt={alt} data-verified-image-full={image.id} />
      </div>
    </div>,
    document.body,
  )
}

function NoticeLine({ tone, message, role = 'status', hook }: {
  readonly tone: string
  readonly message: string
  readonly role?: 'status' | 'alert'
  readonly hook: string
}) {
  const kind = tone === 'error' || tone === 'warning' ? 'alert' : 'status'
  return (
    <p className={`vc-message is-${tone}`} role={role === 'alert' ? 'alert' : kind} data-vc-notice={hook}>
      {message}
    </p>
  )
}

export function VisualTwoPane({
  pageId,
  title,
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

  const chatPane = (
    <aside className="vc-chat" aria-label="官方 AI 对话入口" data-vc-pane="chat">
      <div className="vc-paneHead">
        <h2 className="vc-paneTitle">官方 AI 对话</h2>
        <span className="vc-pill">官方分屏</span>
      </div>
      <p className="vc-chatLead">{copy.chatLead}</p>
      <ul className="vc-tips">
        {copy.chatTips.map((tip) => <li key={tip}>{tip}</li>)}
      </ul>
      {session.gateRequired ? (
        <Checkbox
          className="vc-check"
          checked={session.confirmRights}
          data-vc-action="confirm-rights"
          onChange={(checked) => session.setConfirmRights(checked)}
          label={<span>我确认拥有或已获授权使用本次复刻的参考图（需在官方对话中上传为附件）。</span>}
        />
      ) : null}
      <div className="vc-chatCard" data-vc-chat-card="">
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
              className="vc-btn vc-btn--primary"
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
              className="vc-btn vc-btn--primary"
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
              className="vc-btn"
              variant="outline"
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
      <div className="vc-chatFoot">
        <span>模型、订阅与生图能力由当前空间的官方会话与插件提供。</span>
        <Pressable type="button" className="vc-linkBtn" data-visual-open-legacy="" onClick={onOpenLegacy}>
          旧版文字方案（仅文字，不是图片）
        </Pressable>
      </div>
    </aside>
  )

  const resultPane = (
    <section className="vc-result" aria-label={`${copy.title}真实成品`} data-vc-pane="result">
      <div className="vc-resultHead">
        <div className="vc-resultTitleGroup">
          <h2 className="vc-paneTitle">{copy.stageLabel}</h2>
          {stageImage ? <span className="vc-resultTag">{stageLabel}</span> : null}
        </div>
        <div className="vc-resultActions">
          <Button
            type="button"
            className="vc-btn vc-btn--sm"
            variant="outline"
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
            className="vc-btn vc-btn--sm"
            variant="outline"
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
            className="vc-btn vc-btn--sm"
            variant="outline"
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

      {gateNeedsConfirm ? (
        <div className="vc-empty" role="status" data-vc-gate="confirm" data-vc-empty={!session.sessionId ? 'no-session' : 'no-image'}>
          <span className="vc-emptyIcon" aria-hidden="true"><ShieldAlert size={20} /></span>
          <p className="vc-emptyTitle">先确认参考图授权</p>
          <p className="vc-emptyDesc">海报复刻要求授权参考图：请在左侧勾选授权确认，再开始官方对话并上传参考图。</p>
          {session.heldCount > 0 ? <p className="vc-message is-warning">已收到 {session.heldCount} 张真实返回图片，但未通过授权门槛，不作为复刻成品展示。</p> : null}
        </div>
      ) : gateNeedsReference ? (
        <div className="vc-empty" role="status" data-vc-gate="reference" data-vc-empty={!session.sessionId ? 'no-session' : 'no-image'}>
          <span className="vc-emptyIcon" aria-hidden="true"><ShieldAlert size={20} /></span>
          <p className="vc-emptyTitle">等待授权参考图</p>
          <p className="vc-emptyDesc">在官方对话中上传你有权使用的参考图并发送。检测到本会话真实上传的参考图后，核验通过的返回图片才会作为复刻成品显示。</p>
          {session.heldCount > 0 ? <p className="vc-message is-warning">已收到 {session.heldCount} 张真实返回图片，已暂存但未展示；请先补充授权参考图。</p> : null}
        </div>
      ) : (
        <>
          {stageImage ? (
            <div
              className={`vc-stage${stageTall ? ' is-tall' : ''}`}
              data-vc-stage=""
              data-vc-stage-kind={viewingReference ? 'reference' : 'result'}
              data-vc-stage-tall={stageTall ? 'true' : undefined}
            >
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
            </div>
          ) : waitingWithoutImage ? (
            <div className="vc-empty" role="status" aria-live="polite" data-vc-waiting="running">
              <span className="vc-emptyIcon" aria-hidden="true"><RefreshCw size={20} /></span>
              <p className="vc-emptyTitle">等待官方会话返回…</p>
              <p className="vc-emptyDesc">官方对话正在运行；只有真实返回并通过回执与附件校验的图片才会显示在这里，不显示虚构进度或占位图。</p>
            </div>
          ) : (
            <div className="vc-empty" role="status" data-vc-empty={!session.sessionId ? 'no-session' : 'no-image'}>
              <span className="vc-emptyIcon" aria-hidden="true"><ShieldAlert size={20} /></span>
              <p className="vc-emptyTitle">{emptyTitle}</p>
              <p className="vc-emptyDesc">{emptyDesc}</p>
            </div>
          )}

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
                <span>{pageId === 'detail-page' ? '已核验画面（逐次保留）' : '已核验版本'}</span>
                <span>{visibleImages.length} 张{pageId === 'poster-remake' ? '' : ' · 可切换查看'}</span>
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
            <div className="vc-tray" data-vc-references="">
              <div className="vc-trayHead">
                <span>授权参考图（来自本会话官方附件）</span>
                <span>{session.references.length} 张 · 可切换对照</span>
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
                    className="vc-btn vc-btn--sm"
                    variant="outline"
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

          <p className="vc-fine vc-resultFoot">
            {pageId === 'detail-page'
              ? '按屏制作/重做时，每张真实返回的画面都会保留为独立已核验画面；整张长图在可滚动视图里完整展示，不裁剪、不拼造。'
              : pageId === 'poster-remake'
                ? '参考图与核验通过的新结果可分别切换查看与下载；无授权参考图时不会把返回图片当作复刻成品。'
                : '同一对话里继续提出修改，官方返回的新图会核验为新版本并保留旧版；未核验通过的返回不会替换当前成品。'}
          </p>
        </>
      )}

      {viewer ? <ImageViewer viewer={viewer} onClose={() => setViewer(null)} /> : null}
    </section>
  )

  const titleId = 'vc-title'
  return (
    <RestoredRoot pageId={pageId} labelledBy={titleId}>
      <RestoredHeader
        title={title}
        titleId={titleId}
        aiStatus={aiStatus}
        aiStatusTitle={aiStatusTitle}
        leading={
          <span className="vc-headHint" data-vc-head-state={session.running ? 'running' : session.sessionId ? 'bound' : 'idle'}>
            官方对话分屏 · 右栏真实成品
          </span>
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
            <div className="vc-mobileSwitch" role="group" aria-label="切换查看成品或官方对话">
              <Pressable
                type="button"
                className={mobilePane === 'result' ? 'is-active' : ''}
                aria-pressed={mobilePane === 'result'}
                data-vc-mobile-tab="result"
                onClick={() => setMobilePane('result')}
              >
                看成品
              </Pressable>
              <Pressable
                type="button"
                className={mobilePane === 'chat' ? 'is-active' : ''}
                aria-pressed={mobilePane === 'chat'}
                data-vc-mobile-tab="chat"
                onClick={() => setMobilePane('chat')}
              >
                官方对话
              </Pressable>
            </div>
            <div className="vc-layout">
              {chatPane}
              {resultPane}
            </div>
          </div>
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
