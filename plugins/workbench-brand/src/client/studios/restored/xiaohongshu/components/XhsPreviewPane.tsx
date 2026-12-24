import type { KeyboardEvent } from 'react'
import {
  Button,
  Input,
  Pressable,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  StudioCloseButton,
  StudioFormField,
} from '../../shared/studio-ui.tsx'
import { Glyph } from '../glyphs.tsx'
import {
  XHS_TAG_LENGTH_MAX,
  XHS_TAG_MAX,
  XHS_TITLE_MAX,
} from '../options.ts'
import type { XhsExtendedState, XhsImagePage } from '../pages.ts'
import type { XhsRunState } from '../useXhsTextRuns.ts'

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
  readonly onRunPageImage: (index: number) => void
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
}

/** 小红书右侧预览与编辑区（受控）：逐页图片、翻页、图文编辑与标签。 */
export function XhsPreviewPane(props: XhsPreviewPaneProps) {
  const {
    uid, state, persistNote, isReferenceMode, pages, safeActivePage, currentPage, currentUrl,
    donePageCount, executionReady, runState, imageBindingReady, editOpen, tagInput, tagError,
  } = props
  return (
    <section className="xhs-pane xhs-pane--preview" aria-label="笔记预览">
      <div className="xhs-pane__head">
        <span className="xhs-pane__title">笔记预览</span>
        <span className="xhs-preview-badge">
          {pages.length ? `${donePageCount}/${pages.length} 页图片已核验` : '图文草稿'}
        </span>
        <Button
          className="xhs-btn xhs-btn--secondary xhs-btn--compact"
          disabled={!state.title.trim() && !state.content.trim()}
          title={!state.title.trim() && !state.content.trim() ? '先有标题或正文再存入参考库' : '把当前笔记确认存入参考库，供参考复刻选取'}
          onClick={props.onSaveReferenceToLibrary}
        >
          确认并存入参考库
        </Button>
      </div>

      <div className="xhs-pane__body">
        {isReferenceMode && state.breakdownBlocks.length > 0 ? (
          <section className="xhs-breakdownCard" aria-label="参考拆解预览">
            <h3>参考拆解（仅文字预览，不是图片）</h3>
            <ol className="xhs-outlineList">
              {state.breakdownBlocks.map((block, index) => (
                <li key={`${index}-${block.slice(0, 16)}`} className="xhs-outlineItem">
                  <span className="xhs-outlineItem__no">{String(index + 1).padStart(2, '0')}</span>
                  <p>{block}</p>
                </li>
              ))}
            </ol>
            <p className="xhs-hint">
              素材对照：参考笔记只借鉴结构；你的主题是「{state.topic.trim() || '未填写'}」，
              写前素材{state.materialText.trim() ? `已填写（${state.materialText.trim().length} 字）` : '未填写（生成时只用本次填写的素材）'}。
              确认后点左下「用我的素材生成图文」。
            </p>
          </section>
        ) : null}

        <div className="xhs-viewerWrap">
          <div className="xhs-viewer" data-xhs-viewer="">
            {currentPage ? (
              currentPage.status === 'done' && currentUrl ? (
                <>
                  <img
                    className="xhs-viewer__img"
                    src={currentUrl}
                    alt={currentPage.caption || `第 ${safeActivePage + 1} 页图片`}
                  />
                  {currentPage.caption ? (
                    <p className="xhs-viewer__caption">{currentPage.caption}</p>
                  ) : null}
                </>
              ) : (
                <div className="xhs-viewer__ph">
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
                      <Button
                        className="xhs-btn xhs-btn--primary xhs-btn--compact"
                        disabled={!executionReady || runState === 'running'}
                        onClick={() => props.onRunPageImage(safeActivePage)}
                      >
                        重试本页
                      </Button>
                    </>
                  ) : currentPage.attachmentId ? (
                    <p className="xhs-hint" role="status">图片附件已核验，正在恢复本地预览…</p>
                  ) : (
                    <>
                      <p className="xhs-hint">本页图片尚未生成（文字大纲不算图片）。</p>
                      <Button
                        className="xhs-btn xhs-btn--primary xhs-btn--compact"
                        disabled={!executionReady || runState === 'running'}
                        title={!imageBindingReady ? '生图动作尚未注册（xiaohongshu:image），点击将如实标记失败原因' : '只生成当前这一页图片'}
                        onClick={() => props.onRunPageImage(safeActivePage)}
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
                <span className="xhs-viewer__role">封面 · 竖版 3:4</span>
                <p className="xhs-viewer__phCaption">
                  {state.title.trim() || '生成后这里按封面、内页顺序翻页预览真实图片。'}
                </p>
                <p className="xhs-hint">点击左侧「生成小红书图文」一次发起；也可以在填写标题与正文后按当前文案生成。</p>
                <Button
                  className="xhs-btn xhs-btn--primary xhs-btn--compact"
                  disabled={!state.title.trim() && !state.content.trim()}
                  onClick={props.onBuildPagesFromCurrent}
                >
                  按当前文案生成配图
                </Button>
              </div>
            )}
          </div>

          {pages.length > 0 ? (
            <div className="xhs-pager">
              <Button
                className="xhs-btn xhs-btn--secondary xhs-btn--compact"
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
                    key={`${page.caption.slice(0, 8)}-${index}`}
                    tabIndex={-1}
                    className={`xhs-dot${index === safeActivePage ? ' is-active' : ''}${page.status === 'failed' ? ' is-failed' : ''}`}
                    onClick={() => props.onSelectPage(index)}
                  />
                ))}
              </span>
              <Button
                className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                aria-label="下一页"
                disabled={safeActivePage >= pages.length - 1}
                onClick={props.onNextPage}
              >
                下一页
              </Button>
            </div>
          ) : null}

          <div className="xhs-formRow xhs-viewerActions">
            <Button
              className="xhs-btn xhs-btn--secondary xhs-btn--compact"
              disabled={!currentPage || currentPage.status === 'running' || runState === 'running'}
              title={currentPage?.status === 'done' ? '只重新生成当前这一页图片' : '生成当前这一页图片'}
              onClick={() => props.onRunPageImage(safeActivePage)}
              icon={<Glyph name="image" size={12} />}
            >
              {currentPage?.status === 'done' ? '更换图片' : '生成本页图片'}
            </Button>
            <Button
              className="xhs-btn xhs-btn--secondary xhs-btn--compact"
              aria-expanded={editOpen}
              disabled={!currentPage}
              onClick={props.onToggleEditOpen}
            >
              编辑图文
            </Button>
            <Button
              className="xhs-btn xhs-btn--secondary xhs-btn--compact"
              disabled={!currentPage}
              onClick={props.onCopyPageText}
            >
              复制本页文案
            </Button>
            <Button
              className="xhs-btn xhs-btn--secondary xhs-btn--compact"
              disabled={!currentPage || currentPage.status !== 'done' || !currentUrl}
              title={currentPage?.status === 'done' && currentUrl ? '下载本页已核验的真实图片' : '本页图片核验完成后可下载'}
              onClick={props.onDownloadCurrentPage}
            >
              导出本页 PNG
            </Button>
            <Button
              className="xhs-btn xhs-btn--secondary xhs-btn--compact"
              disabled={!state.title.trim() && !state.content.trim()}
              onClick={props.onCopyNoteText}
            >
              复制笔记文案
            </Button>
          </div>

          {editOpen && currentPage ? (
            <section className="xhs-editPanel" aria-label="编辑图文">
              <StudioFormField
                label="图片副标题（当前页）"
                hint="修改当前页图片文字，笔记标题、正文和话题由整篇共用；改文字不会自动重绘图片，需要时点「更换图片」。"
              >
                <TextArea
                  id={`${uid}-page-caption`}
                  className="xhs-textareaWrap"
                  textareaClassName="xhs-textarea"
                  data-studio-field="pageCaption"
                  aria-label="当前页图片副标题"
                  rows={2}
                  maxLength={500}
                  value={currentPage.caption}
                  placeholder="这一页图片上的短句…"
                  onChange={(event) => props.onUpdatePageCaption(event.target.value)}
                />
              </StudioFormField>
              <Pressable className="xhs-text-btn" onClick={props.onCloseEdit}>关闭编辑</Pressable>
            </section>
          ) : null}
        </div>

        <div className="xhs-editor">
          <StudioFormField
            label="笔记标题"
            hint={`${state.title.length}/${XHS_TITLE_MAX} 字 · ${persistNote} · 未发布`}
          >
            <Input
              id={`${uid}-title`}
              type="text"
              className="xhs-inputWrap"
              inputClassName="xhs-title-input"
              data-studio-field="title"
              aria-label="笔记标题"
              value={state.title}
              maxLength={XHS_TITLE_MAX}
              placeholder="输入笔记标题，例如：租房百元逆袭"
              onChange={(event) => props.onUpdate({ title: event.target.value })}
            />
          </StudioFormField>

          <StudioFormField label="正文" hint="用「## 小标题」分段，空行分段；逐页图片按段落顺序对应。">
            <div className="xhs-body-wrap">
              <TextArea
                id={`${uid}-body`}
                className="xhs-bodyWrap"
                containerClassName="xhs-bodyField"
                textareaClassName="xhs-body-input"
                data-studio-field="body"
                aria-label="正文"
                rows={10}
                value={state.content}
                placeholder={'写笔记正文…\n\n用「## 小标题」分段，空行分段。'}
                onChange={(event) => props.onUpdate({ content: event.target.value })}
              />
            </div>
            <div className="xhs-body-foot">
              <span>逐页图片按正文段落顺序对应</span>
              <span>{state.content.length} 字</span>
            </div>
          </StudioFormField>

          <StudioFormField
            label="话题标签"
            hint={`${state.tags.length}/${XHS_TAG_MAX} · 可手动添加，最多 ${XHS_TAG_MAX} 个`}
            error={tagError ?? undefined}
          >
            <div className="xhs-tag-row">
              <Input
                type="text"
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
              <Button
                className="xhs-btn xhs-btn--secondary xhs-btn--compact"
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
                    <StudioCloseButton
                      label={`移除话题：${tag}`}
                      onClick={() => props.onRemoveTag(index)}
                      className="xhs-chip-close"
                    />
                  </span>
                ))}
              </div>
            ) : (
              <p className="xhs-hint">还没有话题标签。可手动添加，最多 {XHS_TAG_MAX} 个。</p>
            )}
          </StudioFormField>
        </div>
      </div>
    </section>
  )
}
