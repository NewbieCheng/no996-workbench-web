import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import {
  Button,
  IconButton,
  Input,
  Pressable,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Glyph } from '../glyphs.tsx'
import {
  XHS_TAG_LENGTH_MAX,
  XHS_TAG_MAX,
  XHS_TITLE_MAX,
} from '../options.ts'
import { isVerifiedXhsPageImage, type XhsExtendedState, type XhsImagePage } from '../pages.ts'
import type { XhsRunState } from '../useXhsTextRuns.ts'
import type { StudioDraftFileResult } from '../../../types.ts'
import { VisualRegionPicker } from '../../visual-chat/VisualRegionPicker.tsx'
import { copyLocalCropPng, cropVerifiedImage, downloadLocalCrop } from '../../visual-chat/image-crop.ts'
import type { NormalizedRegionRect } from '../../visual-chat/target-draft.ts'
import type { XhsRegionTargetOutcome } from '../page-target.ts'
import type { XhsTextTarget, XhsTextTargetOutcome } from '../text-target-draft.ts'
import { useXhsTextTarget } from '../hooks/useXhsTextTarget.ts'
import { XhsTextTargetAction } from './XhsTextTargetAction.tsx'
import { XhsBreakdownItem } from './XhsBreakdownItem.tsx'

export interface XhsPreviewPaneProps {
  readonly uid: string
  readonly state: XhsExtendedState
  readonly persistNote: string
  readonly isReferenceMode: boolean
  readonly pages: readonly XhsImagePage[]
  readonly safeActivePage: number
  readonly currentPage: XhsImagePage | null
  readonly currentUrl: string
  readonly donePageCount: number
  readonly executionReady: boolean
  readonly runState: XhsRunState
  readonly imageBindingReady: boolean
  readonly editOpen: boolean
  readonly tagInput: string
  readonly tagError: string | null
  readonly onSaveReferenceToLibrary: () => void
  readonly onRunPageImage: (pageId: string) => void
  readonly onPrevPage: () => void
  readonly onNextPage: () => void
  readonly onSelectPage: (index: number) => void
  readonly onToggleEditOpen: () => void
  readonly onCloseEdit: () => void
  readonly onCopyPageText: () => void
  readonly onDownloadCurrentPage: () => void
  readonly onCopyNoteText: () => void
  readonly onUpdatePageCaption: (value: string) => void
  readonly onBuildPagesFromCurrent: () => void
  readonly onUpdate: (patch: Partial<XhsExtendedState>) => void
  readonly onTagInputChange: (value: string) => void
  readonly onAddTag: () => void
  readonly onRemoveTag: (index: number) => void
  /** Optional whole-draft Markdown download (current draft only, no publish). */
  readonly onExportMarkdown?: () => void
  /** Local preview load error for the current verified attachment, if any. */
  readonly currentLoadError?: string
  readonly onRetryLoadPage?: () => void
  /** User chose「指哪改」: open this page's source session and hand off a located draft. */
  readonly onTargetRegion?: (
    pageId: string,
    attachmentId: string,
    region: NormalizedRegionRect,
    versionLabel: string,
  ) => Promise<XhsRegionTargetOutcome>
  /** Explicit user click only: open this page's session and stage a local crop attachment. */
  readonly onAttachCrop?: (
    pageId: string,
    attachmentId: string,
    blob: Blob,
    fileName: string,
  ) => Promise<StudioDraftFileResult>
  /** Optional: carry a title/body/caption excerpt (or whole field) to native chat. */
  readonly onTargetText?: (target: XhsTextTarget) => Promise<XhsTextTargetOutcome>
}

/** 小红书右侧预览与编辑区（受控）：逐页图片、翻页、图文编辑与标签。 */
export function XhsPreviewPane(props: XhsPreviewPaneProps) {
  const {
    uid, state, persistNote, isReferenceMode, pages, safeActivePage, currentPage, currentUrl,
    donePageCount, executionReady, runState, imageBindingReady, editOpen, tagInput, tagError,
  } = props
  const currentPageId = state.pages[safeActivePage]?.id ?? currentPage?.id ?? ''
  const pageKey = `${currentPageId}:${currentPage?.status ?? ''}:${currentPage?.attachmentId ?? ''}:${currentPage?.sessionId ?? ''}:${currentUrl}`
  const pageKeyRef = useRef(pageKey)
  pageKeyRef.current = pageKey
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState('')
  const [cropPreview, setCropPreview] = useState<{
    readonly url: string
    readonly blob: Blob
    readonly width: number
    readonly height: number
    readonly pageAttachmentId: string
  } | null>(null)
  const [cropNote, setCropNote] = useState('')
  const [attaching, setAttaching] = useState(false)
  const cropUrlRef = useRef('')
  const cropRequestRef = useRef(0)
  const attachRequestRef = useRef(0)
  const mountedRef = useRef(true)
  const titleRef = useRef<HTMLInputElement | null>(null)
  const contentRef = useRef<HTMLTextAreaElement | null>(null)
  const captionRef = useRef<HTMLTextAreaElement | null>(null)
  const showTextTarget = typeof props.onTargetText === 'function'
  const textTargetDisabled = runState === 'running'
  const titleTarget = useXhsTextTarget({
    field: 'title', value: state.title, inputRef: titleRef,
    disabled: textTargetDisabled, onTarget: props.onTargetText,
  })
  const contentTarget = useXhsTextTarget({
    field: 'content', value: state.content, inputRef: contentRef,
    disabled: textTargetDisabled, onTarget: props.onTargetText,
  })
  const captionTarget = useXhsTextTarget({
    field: 'caption', value: currentPage?.caption ?? '', pageId: currentPageId, pageIndex: safeActivePage, inputRef: captionRef,
    disabled: textTargetDisabled || !editOpen, onTarget: props.onTargetText,
  })

  const currentVerified = Boolean(currentPage && isVerifiedXhsPageImage(currentPage))
  const imageReady = Boolean(
    currentPage && currentVerified && currentUrl
    && currentPage.width > 0 && currentPage.height > 0,
  )
  const canTarget = imageReady && typeof props.onTargetRegion === 'function'
  const canAttach = imageReady && typeof props.onAttachCrop === 'function'
  const showTargetTools = canTarget || canAttach
  const currentVersionLabel = currentPage?.role === 'cover'
    ? `第 ${safeActivePage + 1} 页（封面）`
    : `第 ${safeActivePage + 1} 页（内页）`

  const revokeCropUrl = (): void => {
    if (!cropUrlRef.current) return
    try { URL.revokeObjectURL(cropUrlRef.current) } catch { /* already released */ }
    cropUrlRef.current = ''
  }

  useEffect(() => {
    cropRequestRef.current += 1
    attachRequestRef.current += 1
    setTargeting(false)
    setTargetNote('')
    setAttaching(false)
    setCropPreview(null)
    setCropNote('')
    if (cropUrlRef.current) {
      try { URL.revokeObjectURL(cropUrlRef.current) } catch { /* already released */ }
      cropUrlRef.current = ''
    }
  }, [pageKey])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      cropRequestRef.current += 1
      attachRequestRef.current += 1
      if (cropUrlRef.current) {
        try { URL.revokeObjectURL(cropUrlRef.current) } catch { /* already released */ }
        cropUrlRef.current = ''
      }
    }
  }, [])

  const handleRegionTarget = async (region: NormalizedRegionRect): Promise<void> => {
    if (!canTarget || !currentPage || !props.onTargetRegion) return
    const pageAtPick = currentPage
    const pageIdAtPick = pageAtPick.id || currentPageId
    const keyAtPick = pageKey
    const versionLabel = currentVersionLabel
    const requestId = ++cropRequestRef.current
    setTargeting(false)
    revokeCropUrl()
    setCropPreview(null)
    setCropNote('正在本机生成局部预览…')
    setTargetNote('正在把选区位置带回本页原对话…')
    const cropResult = await cropVerifiedImage(
      currentUrl,
      region,
      pageAtPick.width,
      pageAtPick.height,
    ).catch(() => ({ ok: false as const, reason: '局部预览暂时不可用' }))
    if (!mountedRef.current || cropRequestRef.current !== requestId || pageKeyRef.current !== keyAtPick) return
    if (cropResult.ok) {
      let url = ''
      try {
        url = URL.createObjectURL(cropResult.value.blob)
      } catch {
        setCropNote('局部预览链接未能创建；仍只带位置说明，不上传截图。')
      }
      if (url) {
        cropUrlRef.current = url
        setCropPreview({
          url,
          blob: cropResult.value.blob,
          width: cropResult.value.width,
          height: cropResult.value.height,
          pageAttachmentId: pageAtPick.attachmentId,
        })
        setCropNote(`已在本机裁出 ${cropResult.value.width}×${cropResult.value.height} 局部图（含少量上下文边距），尚未上传或附图。`)
      }
    } else {
      revokeCropUrl()
      setCropPreview(null)
      setCropNote(`${cropResult.reason}；仍只带位置说明，不上传截图。`)
    }
    try {
      const outcome = await props.onTargetRegion(pageIdAtPick, pageAtPick.attachmentId, region, versionLabel)
      if (!mountedRef.current || cropRequestRef.current !== requestId || pageKeyRef.current !== keyAtPick) return
      setTargetNote(outcome.message)
    } catch {
      if (!mountedRef.current || cropRequestRef.current !== requestId || pageKeyRef.current !== keyAtPick) return
      setTargetNote('未能把选区说明带到本页原对话，原稿和图片保持不变。')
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
    const downloaded = downloadLocalCrop(cropPreview.blob, `xiaohongshu-page-${safeActivePage + 1}-局部选区.png`)
    setCropNote(downloaded
      ? '已开始下载局部图；尚未上传或附图。'
      : '局部图下载未能启动，请重新框选。')
  }

  const handleAttachCrop = async (): Promise<void> => {
    if (!cropPreview || attaching || !canAttach || !currentPage || !props.onAttachCrop) return
    if (cropPreview.pageAttachmentId !== currentPage.attachmentId) {
      setCropNote('当前页附件已经变化，未附加旧局部图；请重新框选。')
      return
    }
    const preview = cropPreview
    const pageIdAtPick = currentPageId
    const keyAtPick = pageKey
    const requestId = ++attachRequestRef.current
    setAttaching(true)
    setCropNote('正在打开本页原对话并加入局部图附件，尚未发送…')
    try {
      const result = await props.onAttachCrop(
        pageIdAtPick,
        preview.pageAttachmentId,
        preview.blob,
        `xiaohongshu-page-${safeActivePage + 1}-局部选区.png`,
      )
      if (!mountedRef.current || attachRequestRef.current !== requestId || pageKeyRef.current !== keyAtPick) return
      setAttaching(false)
      if (result.ok) {
        setCropNote(result.mode === 'upload'
          ? '已加入本页原对话的输入框附件，正在由官方上传；尚未发送，请以原生附件条状态为准，核对后自行发送。'
          : '已加入本页原对话的输入框附件，尚未发送；发送时会随消息提交，请核对后自行发送。')
      } else {
        setCropNote(`未能附加到本页原对话：${result.message}`)
      }
    } catch {
      if (!mountedRef.current || attachRequestRef.current !== requestId || pageKeyRef.current !== keyAtPick) return
      setAttaching(false)
      setCropNote('未能附加到本页原对话：附件入口暂时不可用，尚未发送；局部图保持不变。')
    }
  }

  return (
    <section className="xhs-pane xhs-pane--preview" aria-label="笔记预览">
      <div className="xhs-pane__head">
        <div className="xhs-pane__headCopy">
          <span className="xhs-pane__kicker">NOTE SHEET · 稿纸</span>
          <span className="xhs-pane__title">笔记预览</span>
        </div>
        <div className="xhs-pane__headTools">
          <span className="xhs-preview-badge">
            {pages.length ? `${donePageCount}/${pages.length} 页图片已核验` : '图文草稿'}
          </span>
          <Button size="sm"
            disabled={!state.title.trim() && !state.content.trim()}
            title={!state.title.trim() && !state.content.trim() ? '先有标题或正文再存入本页参考草稿' : '把当前笔记存入本页参考草稿（仅随当前草稿保存，不是独立参考库）'}
            onClick={props.onSaveReferenceToLibrary}
          >
            存入本页参考
          </Button>
        </div>
      </div>

      <div className="xhs-pane__body">
        {isReferenceMode && state.breakdownBlocks.length > 0 ? (
          <section className="xhs-breakdownCard" aria-label="参考拆解预览">
            <h3>参考拆解（仅文字预览，不是图片）</h3>
            <ol className="xhs-outlineList">
              {state.breakdownBlocks.map((block, index) => {
                const blockId = state.breakdownBlockIds[index] ?? `${index}`
                return (
              <li key={blockId} className="xhs-outlineItem">
                <span className="xhs-outlineItem__no">{String(index + 1).padStart(2, '0')}</span>
                <XhsBreakdownItem
                  block={block}
                  index={index}
                  itemId={state.breakdownBlockIds[index]}
                  disabled={textTargetDisabled}
                  onTarget={props.onTargetText}
                />
              </li>
                )
              })}
            </ol>
            <p className="xhs-hint">
              素材对照：参考笔记只借鉴结构；你的主题是「{state.topic.trim() || '未填写'}」，
              写前素材{state.materialText.trim() ? `已填写（${state.materialText.trim().length} 字）` : '未填写（生成时只用本次填写的素材）'}。
              确认后点左下「用我的素材生成图文」。
            </p>
          </section>
        ) : null}

        <div className="xhs-spread">
        <div className="xhs-spread__stage">
        <div className="xhs-viewerWrap">
          <div className="xhs-viewerMat">
          <div className="xhs-viewer" data-xhs-viewer="">
            {currentPage ? (
              currentVerified && currentUrl ? (
                <>
                  {showTargetTools ? (
                    <div
                      className="xhs-targetFrame"
                      style={currentPage.width / currentPage.height > 3 / 4
                        ? { width: '100%', aspectRatio: `${currentPage.width} / ${currentPage.height}` }
                        : { height: '100%', aspectRatio: `${currentPage.width} / ${currentPage.height}` }}
                      data-xhs-target-frame={currentPage.attachmentId}
                    >
                      <img
                        className="xhs-viewer__img"
                        src={currentUrl}
                        alt={currentPage.caption || `第 ${safeActivePage + 1} 页图片`}
                      />
                      {targeting && canTarget ? (
                        <VisualRegionPicker
                          width={currentPage.width}
                          height={currentPage.height}
                          onConfirm={(region) => void handleRegionTarget(region)}
                          onCancel={() => setTargeting(false)}
                        />
                      ) : null}
                    </div>
                  ) : (
                    <img
                      className="xhs-viewer__img"
                      src={currentUrl}
                      alt={currentPage.caption || `第 ${safeActivePage + 1} 页图片`}
                    />
                  )}
                  {currentPage.caption ? (
                    <p className="xhs-viewer__caption">{currentPage.caption}</p>
                  ) : null}
                </>
              ) : (
                <div className="xhs-viewer__ph">
                  <span className="xhs-viewer__emptyMark" aria-hidden="true"><Glyph name="image" size={20} /></span>
                  <span className="xhs-viewer__role">
                    {currentPage.role === 'cover' ? '封面' : `内页 ${safeActivePage}`} · 竖版 3:4
                  </span>
                  <p className="xhs-viewer__phCaption">
                    {currentPage.caption || '这一页还没有图上文字。'}
                  </p>
                  {currentPage.status === 'running' ? (
                    <p className="xhs-hint" role="status">正在生成本页图片…</p>
                  ) : currentPage.status === 'failed' ? (
                    <>
                      <p className="xhs-hint xhs-hint--warn" role="alert">{currentPage.error || '本页图片生成失败。'}</p>
                      <Button variant="primary" size="sm"
                        disabled={!executionReady || runState === 'running'}
                        onClick={() => props.onRunPageImage(currentPageId)}
                      >
                        重试本页
                      </Button>
                    </>
                  ) : currentPage.attachmentId ? (
                    <>
                      <p className="xhs-hint" role={props.currentLoadError ? 'alert' : 'status'}>
                        {props.currentLoadError || '图片附件已核验，正在恢复本地预览…'}
                      </p>
                      {props.currentLoadError && typeof props.onRetryLoadPage === 'function' ? (
                        <Button variant="primary" size="sm" onClick={props.onRetryLoadPage}>
                          重试读取图片
                        </Button>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <p className="xhs-hint">本页图片尚未生成（文字大纲不算图片）。</p>
                      <Button variant="primary" size="sm"
                        disabled={!executionReady || runState === 'running'}
                        title={!imageBindingReady ? '生图动作尚未注册（xiaohongshu:image），点击将如实标记失败原因' : '只生成当前这一页图片'}
                        onClick={() => props.onRunPageImage(currentPageId)}
                      >
                        生成本页图片
                      </Button>
                    </>
                  )}
                  {currentPage.dirty ? (
                    <p className="xhs-hint xhs-hint--warn">图上文字已修改，图片未同步；点「更换图片」重新生成本页。</p>
                  ) : null}
                </div>
              )
            ) : (
              <div className="xhs-viewer__ph">
                <span className="xhs-viewer__emptyMark" aria-hidden="true"><Glyph name="image" size={20} /></span>
                <span className="xhs-viewer__role">封面 · 竖版 3:4</span>
                <p className="xhs-viewer__phCaption">
                  {state.title.trim() || '生成后这里按封面、内页顺序翻页预览真实图片。'}
                </p>
                <p className="xhs-hint">点击左侧「生成小红书图文」一次发起；也可以在填写标题与正文后按当前文案生成。</p>
                <Button variant="primary" size="sm"
                  disabled={!state.title.trim() && !state.content.trim()}
                  onClick={props.onBuildPagesFromCurrent}
                >
                  按当前文案生成配图
                </Button>
              </div>
            )}
          </div>
          </div>

          {targeting && canTarget ? (
            <p className="xhs-hint" role="status" data-xhs-target-hint="">
              在本页图片上拖出要修改的区域。只带位置说明和修改要求，不修改原件，不自动发送。
            </p>
          ) : null}
          {targetNote ? <p className="xhs-hint" role="status" data-xhs-target-note="">{targetNote}</p> : null}

          {cropPreview && currentPage && cropPreview.pageAttachmentId === currentPage.attachmentId ? (
            <section className="xhs-cropPreview" aria-label="选区局部预览" data-xhs-crop-preview="">
              <div className="xhs-cropHead">
                <span>选区局部预览（仅在本机）</span>
                <span>{cropPreview.width}×{cropPreview.height} · PNG</span>
              </div>
              <img
                className="xhs-cropImg"
                src={cropPreview.url}
                alt={`框选区域局部预览，${cropPreview.width}×${cropPreview.height}`}
                data-xhs-crop-image=""
              />
              <div className="xhs-cropActions">
                <Button size="sm" variant="secondary" data-xhs-action="copy-crop" onClick={() => void handleCopyCrop()}>
                  复制局部图
                </Button>
                <Button size="sm" variant="secondary" data-xhs-action="download-crop" onClick={handleDownloadCrop}>
                  下载局部图
                </Button>
                {canAttach ? (
                  <Button
                    size="sm"
                    variant="primary"
                    data-xhs-action="attach-crop"
                    disabled={attaching}
                    onClick={() => void handleAttachCrop()}
                  >
                    {attaching ? '正在加入附件…' : '附到原生输入框'}
                  </Button>
                ) : null}
              </div>
              <p className="xhs-hint">
                局部图不会自动发送或设为蒙版。“附到原生输入框”会先打开本页原会话，再只把这张局部图加入草稿；是否上传成功以原生附件条为准，发送仍由你确认。
              </p>
            </section>
          ) : null}
          {cropNote ? <p className="xhs-hint" role="status" data-xhs-crop-note="">{cropNote}</p> : null}

          {pages.length > 0 ? (
            <div className="xhs-pager">
              <Button size="sm"
                aria-label="上一页"
                disabled={safeActivePage <= 0}
                onClick={props.onPrevPage}
              >
                上一页
              </Button>
              <span className="xhs-counter" aria-live="polite">
                第 {safeActivePage + 1}/{pages.length} 页 · {currentPage?.role === 'cover' ? '封面' : '内页'}
              </span>
              <span className="xhs-dots" aria-hidden="true">
                {pages.map((page, index) => (
                  <Pressable
                  key={page.id}
                    tabIndex={-1}
                    aria-pressed={index === safeActivePage}
                    className={`xhs-dot${page.status === 'failed' ? ' is-failed' : ''}`}
                    onClick={() => props.onSelectPage(index)}
                  />
                ))}
              </span>
              <Button size="sm"
                aria-label="下一页"
                disabled={safeActivePage >= pages.length - 1}
                onClick={props.onNextPage}
              >
                下一页
              </Button>
            </div>
          ) : null}

          <div className="xhs-formRow xhs-viewerActions">
            <Button size="sm"
              disabled={!currentPage || currentPage.status === 'running' || runState === 'running'}
              title={currentPage?.status === 'done' ? '只重新生成当前这一页图片' : '生成当前这一页图片'}
              onClick={() => props.onRunPageImage(currentPageId)}
              icon={<Glyph name="image" size={12} />}
            >
              {currentPage?.status === 'done' ? '更换图片' : '生成本页图片'}
            </Button>
            <Button size="sm"
              aria-expanded={editOpen}
              disabled={!currentPage}
              onClick={props.onToggleEditOpen}
            >
              编辑图文
            </Button>
            <Button size="sm"
              disabled={!currentPage}
              onClick={props.onCopyPageText}
            >
              复制本页文案
            </Button>
            {typeof props.onTargetRegion === 'function' ? (
              <Button
                size="sm"
                variant="secondary"
                aria-pressed={targeting}
                disabled={!canTarget}
                data-xhs-action="target-pick"
                title={canTarget ? '在本页已核验图片上拖出要修改的区域' : '本页图片核验完成后可框选'}
                onClick={() => setTargeting((value) => !value)}
              >
                {targeting ? '取消指哪改' : '指哪改'}
              </Button>
            ) : null}
            <Button size="sm"
              disabled={!currentPage || !currentVerified || !currentUrl}
              title={currentVerified && currentUrl ? '下载本页已核验的真实图片' : '本页图片核验完成后可下载'}
              onClick={props.onDownloadCurrentPage}
            >
              导出本页 PNG
            </Button>
            <Button size="sm"
              disabled={!state.title.trim() && !state.content.trim()}
              onClick={props.onCopyNoteText}
            >
              复制笔记文案
            </Button>
            {typeof props.onExportMarkdown === 'function' ? (
              <Button size="sm"
                disabled={!state.title.trim() && !state.content.trim()}
                title={!state.title.trim() && !state.content.trim() ? '先有标题或正文再导出 Markdown' : '按当前草稿导出整篇 Markdown（含已核验图片元数据，不含编辑控件；不发布）'}
                onClick={props.onExportMarkdown}
              >
                导出 Markdown
              </Button>
            ) : null}
          </div>

          {editOpen && currentPage ? (
            <section className="xhs-editPanel" aria-label="编辑图文">
              <TextArea
                id={`${uid}-page-caption`}
                label="图片副标题（当前页）"
                hint="修改当前页图片文字，笔记标题、正文和话题由整篇共用；改文字不会自动重绘图片，需要时点「更换图片」。"
                className="xhs-textareaWrap"
                textareaClassName="xhs-textarea"
                data-studio-field="pageCaption"
                aria-label="当前页图片副标题"
                rows={2}
                maxLength={500}
                value={currentPage.caption}
                placeholder="这一页图片上的短句…"
                onChange={(event) => props.onUpdatePageCaption(event.target.value)}
                ref={captionRef}
                {...captionTarget.bind}
              />
              {showTextTarget ? (
                <XhsTextTargetAction
                  field="caption"
                  label={`图片副标题（第 ${safeActivePage + 1} 页）`}
                  disabled={textTargetDisabled || !currentPage.caption.trim()}
                  targeting={captionTarget.targeting}
                  note={captionTarget.note}
                  onMouseDown={captionTarget.rememberSelection}
                  onClick={() => void captionTarget.handleTarget()}
                />
              ) : null}
              <Pressable className="xhs-text-btn" onClick={props.onCloseEdit}>关闭编辑</Pressable>
            </section>
          ) : null}
        </div>
        </div>

        <div className="xhs-spread__paper">
        <div className="xhs-paperHead">
          <span className="xhs-paperHead__kicker">MANUSCRIPT · 笔记稿纸</span>
          <span className="xhs-paperHead__meta">
            {state.title.trim() ? '标题已拟' : '待拟标题'} · {state.content.trim() ? `正文 ${state.content.length} 字` : '正文待写'} · {state.tags.length > 0 ? `${state.tags.length} 个话题` : '暂无话题'}
          </span>
        </div>
        <div className="xhs-editor">
          <Input
            id={`${uid}-title`}
            type="text"
            label="笔记标题"
            hint={`${state.title.length}/${XHS_TITLE_MAX} 字 · ${persistNote} · 未发布`}
            className="xhs-inputWrap"
            inputClassName="xhs-title-input"
            data-studio-field="title"
            aria-label="笔记标题"
            value={state.title}
            maxLength={XHS_TITLE_MAX}
            placeholder="输入笔记标题，例如：租房百元逆袭"
            onChange={(event) => props.onUpdate({ title: event.target.value })}
            ref={titleRef}
            {...titleTarget.bind}
          />
          {showTextTarget ? (
            <XhsTextTargetAction
              field="title"
              label="笔记标题"
              disabled={textTargetDisabled || !state.title.trim()}
              targeting={titleTarget.targeting}
              note={titleTarget.note}
              onMouseDown={titleTarget.rememberSelection}
              onClick={() => void titleTarget.handleTarget()}
            />
          ) : null}

          <>
            <div className="xhs-body-wrap">
              <TextArea
                id={`${uid}-body`}
                label="正文"
                hint="用「## 小标题」分段，空行分段；逐页图片按段落顺序对应。"
                className="xhs-bodyWrap"
                containerClassName="xhs-bodyField"
                textareaClassName="xhs-body-input"
                data-studio-field="body"
                aria-label="正文"
                rows={10}
                value={state.content}
                placeholder={'写笔记正文…\n\n用「## 小标题」分段，空行分段。'}
                onChange={(event) => props.onUpdate({ content: event.target.value })}
                ref={contentRef}
                {...contentTarget.bind}
              />
            </div>
            {showTextTarget ? (
              <XhsTextTargetAction
                field="content"
                label="正文"
                disabled={textTargetDisabled || !state.content.trim()}
                targeting={contentTarget.targeting}
                note={contentTarget.note}
                onMouseDown={contentTarget.rememberSelection}
                onClick={() => void contentTarget.handleTarget()}
              />
            ) : null}
            <div className="xhs-body-foot">
              <span>逐页图片按正文段落顺序对应</span>
              <span>{state.content.length} 字</span>
            </div>
          </>

          <div role="group" aria-label="话题标签">
            <div className="xhs-tag-row">
              <Input
                type="text"
                hint={`${state.tags.length}/${XHS_TAG_MAX} · 可手动添加，最多 ${XHS_TAG_MAX} 个`}
                error={tagError ?? undefined}
                className="xhs-inputWrap xhs-tagInputWrap"
                containerClassName="xhs-tagRowField"
                inputClassName="xhs-input"
                data-studio-field="tag"
                aria-label="添加话题标签"
                maxLength={XHS_TAG_LENGTH_MAX}
                value={tagInput}
                placeholder="输入话题，回车添加（不需要输入 #）"
                aria-invalid={tagError ? 'true' : undefined}
                onChange={(event) => props.onTagInputChange(event.target.value)}
                onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    props.onAddTag()
                  }
                }}
              />
              <Button size="sm"
                onClick={props.onAddTag}
              >
                添加
              </Button>
            </div>
            {state.tags.length > 0 ? (
              <div className="xhs-chip-row">
                {state.tags.map((tag, index) => (
                  <span key={tag} className="xhs-tag-chip">
                    <span>#{tag}</span>
                    <IconButton
                      label={`移除话题：${tag}`}
                      onClick={() => props.onRemoveTag(index)}
                      icon={<X size={14} aria-hidden="true" />}
                      size="sm"
                    />
                  </span>
                ))}
              </div>
            ) : (
              <p className="xhs-hint">还没有话题标签。可手动添加，最多 {XHS_TAG_MAX} 个。</p>
            )}
          </div>
        </div>
        </div>
        </div>
      </div>
    </section>
  )
}
