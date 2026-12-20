/**
 * 小红书工坊 (xiaohongshu), 公众号工坊 (wechat-article) and 爆款文案 (copy)
 * studio pages.
 *
 * Each keeps its own business structure: note title/body paragraphs/tags/image
 * text suggestions; article outline → title/lead/sections/ending; marketing
 * copy title/body with a required scenario. Nothing here logs into a platform,
 * uploads an image, publishes, sends a mass message or saves to a formal store.
 */
import { useId, useState, type FormEvent } from 'react'
import { getStudioPage } from '../pages.ts'
import { StudioFrame } from '../StudioFrame.tsx'
import type { StudioPageProps } from '../types.ts'
import {
  CONTENT_PAGE_META,
  COPY_SCENARIO_OPTIONS,
  XHS_TAG_MAX,
  XHS_TAG_LENGTH_MAX,
  XHS_TITLE_MAX,
  addCopyParagraph,
  addWechatOutlineItem,
  addWechatSection,
  addXhsParagraph,
  addXhsTag,
  backToWechatOutline,
  buildWechatFormattedText,
  confirmWechatOutline,
  copyAllText,
  copyBodyText,
  getContentRewriteTarget,
  moveCopyParagraph,
  moveWechatOutlineItem,
  moveWechatSection,
  moveXhsParagraph,
  removeCopyParagraph,
  removeWechatOutlineItem,
  removeWechatSection,
  removeXhsParagraph,
  removeXhsTag,
  updateCopyParagraph,
  updateWechatOutlineItem,
  updateWechatSection,
  updateXhsParagraph,
  wechatOutlineHasText,
  xhsHasUserContent,
  type CopyData,
  type WechatData,
  type XhsData,
} from './content-model.ts'
import { useContentStudio } from './content-session.ts'
import {
  ContentActions,
  ContentWorkspaceSection,
  FormStatus,
  MaterialsField,
  RefField,
  RewritePanel,
  VersionsPanel,
  WorkspaceStatus,
  useCopyFeedback,
} from './content-shared.tsx'
import { useContentStyle } from './content-styles.ts'

type XhsPendingRefChange =
  | { readonly kind: 'product'; readonly nextId: string }
  | { readonly kind: 'material-add'; readonly materialId: string }
  | { readonly kind: 'material-remove'; readonly materialId: string }

/* ------------------------------ xiaohongshu ------------------------------ */

export function XiaohongshuStudioInner({ context, actions, injectStyle = true }: StudioPageProps) {
  useContentStyle()
  const studio = useContentStudio('xiaohongshu', context, actions)
  const page = getStudioPage('xiaohongshu')
  const uid = useId()
  const [paramsOpen, setParamsOpen] = useState(false)
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  const [tagInput, setTagInput] = useState('')
  const [tagError, setTagError] = useState<string | null>(null)
  const [pendingRefChange, setPendingRefChange] = useState<XhsPendingRefChange | null>(null)
  const state = studio.state
  if (state.pageId !== 'xiaohongshu') return null

  const meta = CONTENT_PAGE_META.xiaohongshu
  const topicError = studio.errors.topic
  const topicHintId = `${uid}-topic-hint`
  const topicErrorId = `${uid}-topic-error`
  const extraId = `${uid}-extra`
  const paramsId = `${uid}-params`
  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const materials = context?.materials ?? []
  const handoffSending =
    studio.handoffState.kind === 'sending' && studio.handoffState.source !== 'rewrite'
  const hasDraft = xhsHasUserContent(state)

  const updating = (updater: (note: XhsData) => XhsData): void => {
    studio.mutate((previous) => {
      if (previous.pageId !== 'xiaohongshu') return previous
      const next = updater(previous)
      return next === previous
        ? previous
        : { ...next, versions: previous.versions, revision: previous.revision }
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (studio.connection.connected) void studio.generate()
  }

  const requestProductChange = (nextId: string): void => {
    if (nextId === state.form.productRefId) return
    if (!hasDraft) {
      studio.updateForm({ productRefId: nextId })
      return
    }
    setPendingRefChange({ kind: 'product', nextId })
  }

  const requestMaterialAdd = (materialId: string): void => {
    if (state.form.materialRefIds.includes(materialId)) return
    if (!hasDraft) {
      studio.updateForm({ materialRefIds: [...state.form.materialRefIds, materialId] })
      return
    }
    setPendingRefChange({ kind: 'material-add', materialId })
  }

  const requestMaterialRemove = (materialId: string): void => {
    if (!hasDraft) {
      studio.updateForm({
        materialRefIds: state.form.materialRefIds.filter((id) => id !== materialId),
      })
      return
    }
    setPendingRefChange({ kind: 'material-remove', materialId })
  }

  const handleConfirmRefChange = (): void => {
    const pending = pendingRefChange
    if (!pending) return
    if (pending.kind === 'product') {
      studio.updateForm({ productRefId: pending.nextId })
    } else if (pending.kind === 'material-add') {
      studio.updateForm({
        materialRefIds: [...state.form.materialRefIds, pending.materialId],
      })
    } else {
      studio.updateForm({
        materialRefIds: state.form.materialRefIds.filter((id) => id !== pending.materialId),
      })
    }
    setPendingRefChange(null)
  }

  const handleAddTag = (): void => {
    const result = addXhsTag(state, tagInput)
    if (!result.ok) {
      setTagError(result.error ?? '无法添加话题。')
      return
    }
    updating(() => result.state)
    setTagInput('')
    setTagError(null)
  }

  const rewriteTargetId =
    studio.rewriteState.phase === 'idle' ? null : studio.rewriteState.targetId
  const rewriteTarget = rewriteTargetId
    ? getContentRewriteTarget(state, rewriteTargetId)
    : null

  const previewTitle = state.title.trim()
  const previewParagraphs = state.paragraphs.filter((paragraph) => paragraph.text.trim())

  return (
    <StudioFrame
      page={page}
      connection={studio.connection}
      projectLabel={studio.projectLabel}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      busy={studio.busy}
      onBack={actions?.onBack}
      onKeyDown={studio.handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div
        className="no996-studio__layout no996-studio__content"
        data-studio-content-page="xiaohongshu"
        data-studio-content-mode="xhs-note"
      >
        <form
          className="no996-studio__card no996-studio__form"
          data-studio-form=""
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="no996-studio__cardHead">
            <h2>填写这篇笔记的主题</h2>
            <p>
              先给主题或素材；账号人设、产品和参考素材引用可查看、可取消。只写文字笔记草稿，不登录平台、不上传或发布。
            </p>
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={`${uid}-topic`}>
              主题或素材
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              id={`${uid}-topic`}
              className="no996-studio__textarea"
              data-studio-field="topic"
              value={state.form.topic}
              rows={4}
              maxLength={2000}
              placeholder="例如：工位下午三点的冷泡青柑乌龙，适合怕麻烦又想喝点有味道的人"
              aria-invalid={topicError ? 'true' : undefined}
              aria-describedby={topicError ? `${topicHintId} ${topicErrorId}` : topicHintId}
              onChange={(event) => studio.updateForm({ topic: event.target.value })}
            />
            <p id={topicHintId} className="no996-studio__hint">
              写清主题或素材；也可以只引用下面的参考素材。没有图片也可以写纯文案笔记。
            </p>
            {topicError ? (
              <p id={topicErrorId} className="no996-studio__fieldError">
                {topicError}
              </p>
            ) : null}
          </div>

          <RefField
            fieldKey="persona"
            label="账号人设"
            refs={personas}
            value={state.form.personaRefId}
            onSelect={(id) => studio.updateForm({ personaRefId: id })}
            textValue={state.form.personaText}
            onText={(text) => studio.updateForm({ personaText: text })}
            selectHint="引用当前空间里的人设"
            emptyOptionLabel="不引用已有人设"
            emptyHint="当前空间未提供可引用的人设资料，可直接手写账号口吻。"
            textLabel="手写账号口吻 / 人设"
            placeholder="例如：像同事分享好物，先说结论再讲体感"
            error={studio.errors.personaText}
          />

          <RefField
            fieldKey="product"
            label="产品"
            refs={products}
            value={state.form.productRefId}
            onSelect={requestProductChange}
            textValue={state.form.productText}
            onText={(text) => studio.updateForm({ productText: text })}
            selectHint="引用当前空间里的产品"
            emptyOptionLabel="不引用已有产品"
            emptyHint="当前空间未提供可引用的产品资料，可直接手写产品信息。"
            textLabel="手写产品信息"
            placeholder="例如：青柑乌龙冷泡茶包"
            error={studio.errors.productText}
          />

          <MaterialsField
            label="参考素材"
            refs={materials}
            selectedIds={state.form.materialRefIds}
            onAdd={requestMaterialAdd}
            onRemove={requestMaterialRemove}
            textValue={state.form.materialText}
            onText={(text) => studio.updateForm({ materialText: text })}
            emptyHint="当前空间未提供可引用的素材，可直接手写参考材料；手写内容只保存在本页内存。"
            textLabel="手写参考材料（不会被当作出处）"
            textPlaceholder="例如：冷泡 4 小时后的口感记录；只写成参考上下文，不自动生成来源"
          />

          {pendingRefChange ? (
            <div
              className="no996-studio__contentRefConfirm"
              role="alertdialog"
              aria-label="确认更换引用"
              data-studio-xhs-ref-confirm=""
            >
              <p>
                {pendingRefChange.kind === 'product'
                  ? '更换产品引用会保留当前标题、正文、标签和配图建议文字，只替换引用。是否继续？'
                  : '调整参考素材引用会保留当前标题、正文、标签和配图建议文字，只改变引用。是否继续？'}
              </p>
              <div className="no996-studio__contentInlineRow">
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small"
                  data-studio-xhs-ref-confirm-cancel=""
                  onClick={() => setPendingRefChange(null)}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--primary no996-studio__btn--small"
                  data-studio-xhs-ref-confirm-accept=""
                  onClick={handleConfirmRefChange}
                >
                  确认更换
                </button>
              </div>
            </div>
          ) : null}

          <div className="no996-studio__secondary">
            <button
              type="button"
              className="no996-studio__disclosure"
              aria-expanded={paramsOpen}
              aria-controls={paramsId}
              data-studio-disclosure=""
              onClick={() => setParamsOpen((open) => !open)}
            >
              <span className="no996-studio__disclosureText">
                <span>更多选项</span>
                <small>补充要求</small>
              </span>
              <span className="no996-studio__chev" aria-hidden="true">
                {paramsOpen ? '−' : '+'}
              </span>
            </button>
            <div
              id={paramsId}
              className="no996-studio__params"
              data-studio-params=""
              hidden={!paramsOpen}
            >
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={extraId}>
                  补充要求
                </label>
                <input
                  id={extraId}
                  className="no996-studio__input"
                  type="text"
                  data-studio-param="extra"
                  value={state.form.params.extra}
                  maxLength={300}
                  placeholder="例如：口语化、不要夸张功效、配图建议只写文字"
                  onChange={(event) =>
                    studio.updateForm({ params: { extra: event.target.value } })
                  }
                />
              </div>
            </div>
          </div>

          <ContentActions
            connected={studio.connection.connected}
            busy={studio.busy}
            executing={studio.executing}
            handoffSending={handoffSending}
            generateLabel={studio.generateLabel}
            primaryRef={studio.primaryRef}
            onCancel={studio.cancelGenerate}
            onHandoff={() => {
              void studio.handoff()
            }}
          />
          <FormStatus formAlert={studio.formAlert} handoffState={studio.handoffState} />
        </form>

        <ContentWorkspaceSection
          pageKey="xiaohongshu"
          title={meta.draftNoun}
          hint="仅内存草稿，刷新或关闭后丢失；未保存到正式数据，不会登录平台、上传图片或发布笔记。"
          chips={['不登录平台', '不上传 / 不发布', '配图建议非图片']}
        >
          <WorkspaceStatus
            execution={studio.workspaceExecution}
            handoff={studio.handoffState}
            notice={studio.notice}
            localNotice={studio.localNotice}
            onDismissNotice={() => studio.setNotice(null)}
          />

          <div className="no996-studio__contentBlockHead">
            <div
              className="no996-studio__contentTabs"
              role="tablist"
              aria-label="小红书笔记视图"
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === 'edit'}
                className={`no996-studio__contentTab${view === 'edit' ? ' is-active' : ''}`}
                data-studio-xhs-view="edit"
                onClick={() => setView('edit')}
              >
                编辑
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'preview'}
                className={`no996-studio__contentTab${view === 'preview' ? ' is-active' : ''}`}
                data-studio-xhs-view="preview"
                onClick={() => setView('preview')}
              >
                预览
              </button>
            </div>
            <span className="no996-studio__contentBlockMeta">
              本地排版预览，不代表平台已发布
            </span>
          </div>

          {view === 'preview' ? (
            <section className="no996-studio__contentPreview" data-studio-xhs-preview="">
              <p className="no996-studio__contentPreviewBanner" data-studio-preview-note="">
                本地排版预览 · 未登录平台、未发布、未上传；配图建议只是文字，不代表已生成图片。
              </p>
              <h3 className="no996-studio__contentPreviewTitle" data-studio-xhs-preview-title="">
                {previewTitle || '（未填写标题）'}
              </h3>
              {previewParagraphs.length === 0 ? (
                <p className="no996-studio__hint">还没有正文段落。</p>
              ) : (
                previewParagraphs.map((paragraph) => (
                  <p
                    key={paragraph.id}
                    className="no996-studio__contentPreviewText"
                    data-studio-xhs-preview-paragraph={paragraph.id}
                  >
                    {paragraph.text.trim()}
                  </p>
                ))
              )}
              {state.tags.length > 0 ? (
                <ul className="no996-studio__contentTagList" data-studio-xhs-preview-tags="">
                  {state.tags.map((tag) => (
                    <li key={tag} className="no996-studio__contentTag">
                      #{tag}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="no996-studio__hint">还没有添加话题标签。</p>
              )}
              <p className="no996-studio__contentPreviewLabel">配图建议（仅文字）</p>
              <p className="no996-studio__contentPreviewText" data-studio-xhs-preview-image-notes="">
                {state.imageNotes.trim() || '（未填写配图建议；本页不会生成或上传图片）'}
              </p>
            </section>
          ) : (
            <>
              <div className="no996-studio__field">
                <div className="no996-studio__labelRow">
                  <label className="no996-studio__label" htmlFor={`${uid}-xhs-title`}>
                    笔记标题
                  </label>
                  <span className="no996-studio__contentCharacters">
                    {Array.from(state.title).length}/{XHS_TITLE_MAX}
                  </span>
                </div>
                <input
                  id={`${uid}-xhs-title`}
                  className="no996-studio__input"
                  type="text"
                  data-studio-xhs-title=""
                  value={state.title}
                  maxLength={XHS_TITLE_MAX}
                  placeholder="例如：工位冷泡茶，我为什么只回购这一盒"
                  onChange={(event) =>
                    updating((previous) => ({ ...previous, title: event.target.value }))
                  }
                />
                <p className="no996-studio__hint">
                  标题最多 {XHS_TITLE_MAX} 字；正文可以留空写成无图纯文案，或继续添加长文段落。
                </p>
              </div>

              <div className="no996-studio__field" data-studio-xhs-paragraphs-section="">
                <div className="no996-studio__contentToolbar">
                  <strong>正文段落</strong>
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--small"
                    data-studio-xhs-paragraph-add=""
                    onClick={() => updating((previous) => addXhsParagraph(previous, Date.now()))}
                  >
                    ＋ 添加正文段落
                  </button>
                </div>
                {state.paragraphs.length === 0 ? (
                  <p className="no996-studio__hint" data-studio-xhs-paragraphs-empty="">
                    还没有正文段落；点击「添加正文段落」手动写入，或把主题交给 AI 对话。
                  </p>
                ) : (
                  <ol className="no996-studio__contentBlocks" data-studio-xhs-paragraphs="">
                    {state.paragraphs.map((paragraph, index) => (
                      <li
                        key={paragraph.id}
                        className="no996-studio__contentBlock"
                        data-studio-xhs-paragraph={paragraph.id}
                        data-studio-origin={paragraph.origin}
                      >
                        <div className="no996-studio__contentBlockHead">
                          <span className="no996-studio__contentBlockTitle">
                            <span>正文段落 {index + 1}</span>
                            <span
                              className={`no996-studio__origin${paragraph.origin === 'execution' ? ' is-execution' : ''}`}
                              data-studio-origin-badge={paragraph.origin}
                            >
                              {paragraph.origin === 'execution' ? '执行结果' : '手写'}
                            </span>
                          </span>
                          <span className="no996-studio__contentBlockActions">
                            <button
                              type="button"
                              className="no996-studio__linkBtn"
                              data-studio-xhs-paragraph-up={paragraph.id}
                              aria-label={`上移正文段落 ${index + 1}`}
                              disabled={index === 0}
                              onClick={() =>
                                updating((previous) =>
                                  moveXhsParagraph(previous, paragraph.id, -1),
                                )
                              }
                            >
                              上移
                            </button>
                            <button
                              type="button"
                              className="no996-studio__linkBtn"
                              data-studio-xhs-paragraph-down={paragraph.id}
                              aria-label={`下移正文段落 ${index + 1}`}
                              disabled={index === state.paragraphs.length - 1}
                              onClick={() =>
                                updating((previous) =>
                                  moveXhsParagraph(previous, paragraph.id, 1),
                                )
                              }
                            >
                              下移
                            </button>
                            <button
                              type="button"
                              className="no996-studio__linkBtn"
                              data-studio-xhs-paragraph-rewrite={paragraph.id}
                              disabled={studio.busy || !paragraph.text.trim()}
                              title={
                                studio.busy ? '当前有请求正在进行' : '只针对这一段正文准备改写'
                              }
                              onClick={() => {
                                void studio.startRewrite(paragraph.id)
                              }}
                            >
                              改写这一段
                            </button>
                            <button
                              type="button"
                              className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                              data-studio-xhs-paragraph-delete={paragraph.id}
                              aria-label={`删除正文段落 ${index + 1}`}
                              onClick={() => {
                                studio.noteBlockDeleted(paragraph.id)
                                updating((previous) => removeXhsParagraph(previous, paragraph.id))
                              }}
                            >
                              删除
                            </button>
                          </span>
                        </div>
                        <textarea
                          className="no996-studio__textarea"
                          aria-label={`正文段落 ${index + 1}`}
                          data-studio-xhs-paragraph-text={paragraph.id}
                          value={paragraph.text}
                          rows={4}
                          maxLength={5000}
                          placeholder="写下这一段正文；长文本会在这里自动换行并在预览中完整显示"
                          onChange={(event) => {
                            studio.noteBlockEdited(paragraph.id)
                            updating((previous) =>
                              updateXhsParagraph(
                                previous,
                                paragraph.id,
                                event.target.value,
                                Date.now(),
                              ),
                            )
                          }}
                        />
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="no996-studio__field" data-studio-xhs-tags-section="">
                <label className="no996-studio__label" htmlFor={`${uid}-xhs-tag-input`}>
                  话题标签
                  <span className="no996-studio__optional">
                    最多 {XHS_TAG_MAX} 个 · 每个不超过 {XHS_TAG_LENGTH_MAX} 字
                  </span>
                </label>
                <div className="no996-studio__contentAddRow">
                  <input
                    id={`${uid}-xhs-tag-input`}
                    className="no996-studio__input"
                    type="text"
                    data-studio-xhs-tag-input=""
                    value={tagInput}
                    maxLength={30}
                    placeholder="输入话题词，例如：工位茶"
                    aria-invalid={tagError ? 'true' : undefined}
                    onChange={(event) => {
                      setTagInput(event.target.value)
                      if (tagError) setTagError(null)
                    }}
                  />
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--small"
                    data-studio-xhs-tag-add=""
                    onClick={handleAddTag}
                  >
                    添加话题
                  </button>
                </div>
                {tagError ? (
                  <p className="no996-studio__fieldError" role="alert" data-studio-xhs-tag-error="">
                    {tagError}
                  </p>
                ) : null}
                {state.tags.length === 0 ? (
                  <p className="no996-studio__hint" data-studio-xhs-tags-empty="">
                    还没有话题标签；也可以不添加标签，直接保留纯文案。
                  </p>
                ) : (
                  <ul className="no996-studio__contentTagList" data-studio-xhs-tags="">
                    {state.tags.map((tag) => (
                      <li key={tag} className="no996-studio__contentTag" data-studio-xhs-tag={tag}>
                        <span>#{tag}</span>
                        <button
                          type="button"
                          className="no996-studio__contentTagRemove"
                          data-studio-xhs-tag-remove={tag}
                          aria-label={`删除标签 #${tag}`}
                          onClick={() => updating((previous) => removeXhsTag(previous, tag))}
                        >
                          删除
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${uid}-xhs-image-notes`}>
                  配图建议（仅文字，不生成图片）
                </label>
                <textarea
                  id={`${uid}-xhs-image-notes`}
                  className="no996-studio__textarea"
                  data-studio-xhs-image-notes=""
                  value={state.imageNotes}
                  rows={2}
                  maxLength={1000}
                  placeholder="例如：封面用礼盒与冷泡瓶平铺，第 2 张放办公室桌面场景（仅文字建议）"
                  onChange={(event) =>
                    updating((previous) => ({ ...previous, imageNotes: event.target.value }))
                  }
                />
                <p className="no996-studio__hint">
                  配图建议不会生成、下载或上传图片；配图若需生成，需另行明确选择并走已授权的视觉流程。
                </p>
              </div>
            </>
          )}

          <RewritePanel
            rewrite={studio.rewriteState}
            busy={studio.busy}
            canGo={studio.rewriteState.phase === 'handoff-ready' && Boolean(rewriteTarget?.text.trim())}
            onAccept={studio.acceptRewrite}
            onDismiss={studio.dismissRewrite}
            onCancel={studio.cancelRewrite}
            onRewriteHandoff={() => {
              void studio.rewriteHandoff()
            }}
          />

          <VersionsPanel
            versions={state.versions}
            matchesVersion={studio.matchesVersion}
            onSave={studio.saveVersion}
            onRestore={studio.restoreVersion}
            onDelete={studio.deleteVersion}
            summarize={(version) =>
              version.data.pageId === 'xiaohongshu'
                ? `${version.data.paragraphs.length} 段正文 · ${version.data.tags.length} 个标签`
                : ''
            }
          />
        </ContentWorkspaceSection>
      </div>
    </StudioFrame>
  )
}

/* ------------------------------ wechat-article ------------------------------ */

export function WechatStudioInner({ context, actions, injectStyle = true }: StudioPageProps) {
  useContentStyle()
  const studio = useContentStudio('wechat-article', context, actions)
  const page = getStudioPage('wechat-article')
  const uid = useId()
  const [paramsOpen, setParamsOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [outlineError, setOutlineError] = useState<string | null>(null)
  const { feedback: copyFeedback, copy } = useCopyFeedback()
  const state = studio.state
  if (state.pageId !== 'wechat-article') return null

  const meta = CONTENT_PAGE_META['wechat-article']
  const topicError = studio.errors.topic
  const topicHintId = `${uid}-topic-hint`
  const topicErrorId = `${uid}-topic-error`
  const extraId = `${uid}-extra`
  const paramsId = `${uid}-params`
  const previewId = `${uid}-preview`
  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const materials = context?.materials ?? []
  const handoffSending =
    studio.handoffState.kind === 'sending' && studio.handoffState.source !== 'rewrite'
  const stage = state.stage
  const formattedText = buildWechatFormattedText(state)

  const updating = (updater: (article: WechatData) => WechatData): void => {
    studio.mutate((previous) => {
      if (previous.pageId !== 'wechat-article') return previous
      const next = updater(previous)
      return next === previous
        ? previous
        : { ...next, versions: previous.versions, revision: previous.revision }
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (studio.connection.connected) void studio.generate()
  }

  const handleConfirmOutline = (): void => {
    const result = confirmWechatOutline(state, Date.now())
    if (!result.ok) {
      setOutlineError(result.error ?? '无法确认提纲。')
      return
    }
    setOutlineError(null)
    updating(() => result.state)
    studio.setLocalNotice(
      `已确认提纲，生成 ${result.added} 个正文小节框架（标题取自提纲，正文留空待填写；仅内存草稿）。`,
    )
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        const title = document.querySelector<HTMLElement>('[data-studio-wechat-title]')
        if (title && typeof title.focus === 'function') title.focus()
      }, 0)
    }
  }

  const handleBackToOutline = (): void => {
    updating((previous) => backToWechatOutline(previous))
    studio.setLocalNotice('已返回提纲阶段；正文草稿已保留，确认提纲时不会覆盖已写的小节正文。')
  }

  const rewriteTargetId =
    studio.rewriteState.phase === 'idle' ? null : studio.rewriteState.targetId
  const rewriteTarget = rewriteTargetId
    ? getContentRewriteTarget(state, rewriteTargetId)
    : null

  return (
    <StudioFrame
      page={page}
      connection={studio.connection}
      projectLabel={studio.projectLabel}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      busy={studio.busy}
      onBack={actions?.onBack}
      onKeyDown={studio.handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div
        className="no996-studio__layout no996-studio__content"
        data-studio-content-page="wechat-article"
        data-studio-content-mode={stage === 'outline' ? 'wechat-outline' : 'wechat-article'}
        data-studio-wechat-stage={stage}
      >
        <form
          className="no996-studio__card no996-studio__form"
          data-studio-form=""
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="no996-studio__cardHead">
            <h2>{stage === 'outline' ? '填写文章主题与参考资料' : '补充主题与参考资料'}</h2>
            <p>
              {stage === 'outline'
                ? '先给文章主题和参考资料，再整理提纲；确认提纲后继续正文。只写文字草稿，不自动群发。'
                : '当前在正文阶段：标题、导语、小节和结尾可独立编辑；引用资料若被撤回会自动取消引用。'}
            </p>
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={`${uid}-topic`}>
              文章主题
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              id={`${uid}-topic`}
              className="no996-studio__textarea"
              data-studio-field="topic"
              value={state.form.topic}
              rows={3}
              maxLength={2000}
              placeholder="例如：为什么办公室冷泡茶更适合下午三点"
              aria-invalid={topicError ? 'true' : undefined}
              aria-describedby={topicError ? `${topicHintId} ${topicErrorId}` : topicHintId}
              onChange={(event) => studio.updateForm({ topic: event.target.value })}
            />
            <p id={topicHintId} className="no996-studio__hint">
              写清文章主题或要回答的问题；这是唯一必填项。
            </p>
            {topicError ? (
              <p id={topicErrorId} className="no996-studio__fieldError">
                {topicError}
              </p>
            ) : null}
          </div>

          <MaterialsField
            label="参考资料"
            refs={materials}
            selectedIds={state.form.materialRefIds}
            onAdd={(id) => {
              if (state.form.materialRefIds.includes(id)) return
              studio.updateForm({
                materialRefIds: [...state.form.materialRefIds, id],
              })
            }}
            onRemove={(id) =>
              studio.updateForm({
                materialRefIds: state.form.materialRefIds.filter((entry) => entry !== id),
              })
            }
            textValue={state.form.materialText}
            onText={(text) => studio.updateForm({ materialText: text })}
            emptyHint="当前空间未提供可引用的资料，可直接手写参考材料；资料权限被撤回时引用会自动取消。"
            textLabel="手写参考材料（区分事实与建议，不自动生成出处）"
            textPlaceholder="例如：已核对的配料表信息；以及我的个人口感建议（仅作草稿上下文）"
          />

          <RefField
            fieldKey="product"
            label="关联产品"
            refs={products}
            value={state.form.productRefId}
            onSelect={(id) => studio.updateForm({ productRefId: id })}
            textValue={state.form.productText}
            onText={(text) => studio.updateForm({ productText: text })}
            selectHint="引用当前空间里的产品"
            emptyOptionLabel="不引用已有产品"
            emptyHint="当前空间未提供可引用的产品资料，可直接手写产品信息。"
            textLabel="手写产品信息"
            placeholder="例如：青柑乌龙冷泡茶包"
            error={studio.errors.productText}
          />

          <RefField
            fieldKey="persona"
            label="公众号人设 / 口吻"
            refs={personas}
            value={state.form.personaRefId}
            onSelect={(id) => studio.updateForm({ personaRefId: id })}
            textValue={state.form.personaText}
            onText={(text) => studio.updateForm({ personaText: text })}
            selectHint="引用当前空间里的人设"
            emptyOptionLabel="不引用已有人设"
            emptyHint="当前空间未提供可引用的人设资料，可直接手写文章口吻。"
            textLabel="手写公众号口吻"
            placeholder="例如：克制、讲依据、少用夸张形容词"
            error={studio.errors.personaText}
          />

          <div className="no996-studio__secondary">
            <button
              type="button"
              className="no996-studio__disclosure"
              aria-expanded={paramsOpen}
              aria-controls={paramsId}
              data-studio-disclosure=""
              onClick={() => setParamsOpen((open) => !open)}
            >
              <span className="no996-studio__disclosureText">
                <span>更多选项</span>
                <small>补充要求</small>
              </span>
              <span className="no996-studio__chev" aria-hidden="true">
                {paramsOpen ? '−' : '+'}
              </span>
            </button>
            <div
              id={paramsId}
              className="no996-studio__params"
              data-studio-params=""
              hidden={!paramsOpen}
            >
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={extraId}>
                  补充要求
                </label>
                <input
                  id={extraId}
                  className="no996-studio__input"
                  type="text"
                  data-studio-param="extra"
                  value={state.form.params.extra}
                  maxLength={300}
                  placeholder="例如：事实与建议分开写，不编造出处，不生成图片"
                  onChange={(event) =>
                    studio.updateForm({ params: { extra: event.target.value } })
                  }
                />
                <p className="no996-studio__hint">
                  引用只保留来源；不会自动生成虚构出处。图片若需获取，必须另走已授权视觉流程。
                </p>
              </div>
            </div>
          </div>

          <ContentActions
            connected={studio.connection.connected}
            busy={studio.busy}
            executing={studio.executing}
            handoffSending={handoffSending}
            generateLabel={studio.generateLabel}
            primaryRef={studio.primaryRef}
            onCancel={studio.cancelGenerate}
            onHandoff={() => {
              void studio.handoff()
            }}
          />
          <FormStatus formAlert={studio.formAlert} handoffState={studio.handoffState} />
        </form>

        <ContentWorkspaceSection
          pageKey="wechat-article"
          title={stage === 'outline' ? '文章提纲' : '公众号长文草稿'}
          hint="仅内存草稿，刷新或关闭后丢失；未保存到正式数据，不会自动群发或发布。"
          chips={
            stage === 'outline'
              ? ['当前：提纲阶段', '确认后才进入正文']
              : ['当前：正文阶段', '不自动群发']
          }
        >
          <WorkspaceStatus
            execution={studio.workspaceExecution}
            handoff={studio.handoffState}
            notice={studio.notice}
            localNotice={studio.localNotice}
            copyFeedback={copyFeedback}
            onDismissNotice={() => studio.setNotice(null)}
          />

          {stage === 'outline' ? (
            <>
              <p className="no996-studio__contentStageNote" data-studio-wechat-outline-note="">
                先整理或修改提纲；确认后会把提纲标题转成正文小节框架（正文留空待填写），不会调用模型，也不会覆盖已写的小节正文。
              </p>
              <div className="no996-studio__contentToolbar">
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small"
                  data-studio-wechat-outline-add=""
                  onClick={() => {
                    setOutlineError(null)
                    updating((previous) => addWechatOutlineItem(previous, Date.now()))
                  }}
                >
                  ＋ 添加提纲条目
                </button>
                <span className="no996-studio__hint">
                  共 {state.outline.length} 条提纲；每条都可修改、删除和调整顺序。
                </span>
              </div>
              {state.outline.length === 0 ? (
                <div className="no996-studio__empty" data-studio-empty="">
                  <strong>还没有提纲条目</strong>
                  <p>
                    点击「添加提纲条目」手动写入，或把主题与参考资料交给 AI 对话。提纲只保存在本页内存，刷新后丢失。
                  </p>
                </div>
              ) : (
                <ol className="no996-studio__contentBlocks" data-studio-wechat-outline="">
                  {state.outline.map((item, index) => (
                    <li
                      key={item.id}
                      className="no996-studio__contentBlock"
                      data-studio-wechat-outline-item={item.id}
                      data-studio-origin={item.origin}
                    >
                      <div className="no996-studio__contentBlockHead">
                        <span className="no996-studio__contentBlockTitle">
                          <span>提纲 {index + 1}</span>
                          <span
                            className={`no996-studio__origin${item.origin === 'execution' ? ' is-execution' : ''}`}
                            data-studio-origin-badge={item.origin}
                          >
                            {item.origin === 'execution' ? '执行结果' : '手写'}
                          </span>
                        </span>
                        <span className="no996-studio__contentBlockActions">
                          <button
                            type="button"
                            className="no996-studio__linkBtn"
                            data-studio-wechat-outline-up={item.id}
                            aria-label={`上移提纲 ${index + 1}`}
                            disabled={index === 0}
                            onClick={() =>
                              updating((previous) =>
                                moveWechatOutlineItem(previous, item.id, -1),
                              )
                            }
                          >
                            上移
                          </button>
                          <button
                            type="button"
                            className="no996-studio__linkBtn"
                            data-studio-wechat-outline-down={item.id}
                            aria-label={`下移提纲 ${index + 1}`}
                            disabled={index === state.outline.length - 1}
                            onClick={() =>
                              updating((previous) =>
                                moveWechatOutlineItem(previous, item.id, 1),
                              )
                            }
                          >
                            下移
                          </button>
                          <button
                            type="button"
                            className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                            data-studio-wechat-outline-delete={item.id}
                            aria-label={`删除提纲 ${index + 1}`}
                            onClick={() => {
                              setOutlineError(null)
                              updating((previous) => removeWechatOutlineItem(previous, item.id))
                            }}
                          >
                            删除
                          </button>
                        </span>
                      </div>
                      <textarea
                        className="no996-studio__textarea"
                        aria-label={`提纲条目 ${index + 1}`}
                        data-studio-wechat-outline-text={item.id}
                        value={item.text}
                        rows={2}
                        maxLength={300}
                        placeholder="例如：先讲一个下午三点犯困的场景"
                        onChange={(event) => {
                          setOutlineError(null)
                          updating((previous) =>
                            updateWechatOutlineItem(
                              previous,
                              item.id,
                              event.target.value,
                              Date.now(),
                            ),
                          )
                        }}
                      />
                    </li>
                  ))}
                </ol>
              )}
              {outlineError ? (
                <p
                  className="no996-studio__fieldError"
                  role="alert"
                  data-studio-wechat-outline-error=""
                >
                  {outlineError}
                </p>
              ) : null}
              <div className="no996-studio__contentToolbar">
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--primary"
                  data-studio-wechat-confirm-outline=""
                  onClick={handleConfirmOutline}
                >
                  确认提纲，继续正文
                </button>
                {!wechatOutlineHasText(state) ? (
                  <span className="no996-studio__hint">至少写一条提纲后才能进入正文。</span>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <div className="no996-studio__contentToolbar" data-studio-wechat-article-toolbar="">
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small no996-studio__btn--ghost"
                  data-studio-wechat-back-outline=""
                  onClick={handleBackToOutline}
                >
                  返回提纲
                </button>
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small"
                  data-studio-wechat-copy-format=""
                  disabled={!formattedText}
                  onClick={() => {
                    void copy(formattedText, '已复制排版文本（仅纯文字，未上传、未发布）。')
                  }}
                >
                  复制排版
                </button>
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small"
                  data-studio-wechat-preview-toggle=""
                  aria-expanded={previewOpen}
                  aria-controls={previewId}
                  onClick={() => setPreviewOpen((open) => !open)}
                >
                  {previewOpen ? '收起排版预览' : '排版预览'}
                </button>
                <span className="no996-studio__hint">
                  复制为纯文字排版草稿；不会上传、群发或保存到公众号后台。
                </span>
              </div>

              {previewOpen ? (
                <section
                  id={previewId}
                  className="no996-studio__contentPreview"
                  data-studio-wechat-preview=""
                >
                  <p className="no996-studio__contentPreviewBanner">
                    本地排版预览 · 非最终发布样式；未上传、未群发。
                  </p>
                  <h3 className="no996-studio__contentPreviewTitle">
                    {state.title.trim() || '（未填写标题）'}
                  </h3>
                  {state.lead.trim() ? (
                    <p className="no996-studio__contentPreviewText">{state.lead.trim()}</p>
                  ) : null}
                  {state.sections.length === 0 ? (
                    <p className="no996-studio__hint">还没有正文小节。</p>
                  ) : (
                    state.sections.map((section, index) => (
                      <div key={section.id} data-studio-wechat-preview-section={section.id}>
                        {section.heading.trim() ? (
                          <h4 className="no996-studio__contentPreviewLabel">
                            {index + 1}. {section.heading.trim()}
                          </h4>
                        ) : null}
                        {section.body.trim() ? (
                          <p className="no996-studio__contentPreviewText">
                            {section.body.trim()}
                          </p>
                        ) : null}
                      </div>
                    ))
                  )}
                  {state.ending.trim() ? (
                    <p className="no996-studio__contentPreviewText">{state.ending.trim()}</p>
                  ) : null}
                </section>
              ) : null}

              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${uid}-wechat-title`}>
                  文章标题
                </label>
                <input
                  id={`${uid}-wechat-title`}
                  className="no996-studio__input"
                  type="text"
                  data-studio-wechat-title=""
                  value={state.title}
                  maxLength={80}
                  placeholder="例如：下午三点的茶，为什么我改成了冷泡"
                  onChange={(event) =>
                    updating((previous) => ({ ...previous, title: event.target.value }))
                  }
                />
              </div>

              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${uid}-wechat-lead`}>
                  导语
                </label>
                <textarea
                  id={`${uid}-wechat-lead`}
                  className="no996-studio__textarea"
                  data-studio-wechat-lead=""
                  value={state.lead}
                  rows={3}
                  maxLength={2000}
                  placeholder="用一小段话把读者带进主题；事实与建议分开写"
                  onChange={(event) =>
                    updating((previous) => ({ ...previous, lead: event.target.value }))
                  }
                />
              </div>

              <div className="no996-studio__field" data-studio-wechat-sections-section="">
                <div className="no996-studio__contentToolbar">
                  <strong>正文小节</strong>
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--small"
                    data-studio-wechat-section-add=""
                    onClick={() => updating((previous) => addWechatSection(previous, Date.now()))}
                  >
                    ＋ 添加正文小节
                  </button>
                  <span className="no996-studio__hint">
                    共 {state.sections.length} 个小节；小标题与正文可独立编辑。
                  </span>
                </div>
                {state.sections.length === 0 ? (
                  <div className="no996-studio__empty" data-studio-empty="">
                    <strong>还没有正文小节</strong>
                    <p>
                      点击「添加正文小节」手动写入，或返回提纲确认后生成小节框架。正文只保存在本页内存。
                    </p>
                  </div>
                ) : (
                  <ol className="no996-studio__contentBlocks" data-studio-wechat-sections="">
                    {state.sections.map((section, index) => (
                      <li
                        key={section.id}
                        className="no996-studio__contentBlock"
                        data-studio-wechat-section={section.id}
                        data-studio-origin={section.origin}
                      >
                        <div className="no996-studio__contentBlockHead">
                          <span className="no996-studio__contentBlockTitle">
                            <span>小节 {index + 1}</span>
                            <span
                              className={`no996-studio__origin${section.origin === 'execution' ? ' is-execution' : ''}`}
                              data-studio-origin-badge={section.origin}
                            >
                              {section.origin === 'execution' ? '执行结果' : '手写'}
                            </span>
                          </span>
                          <span className="no996-studio__contentBlockActions">
                            <button
                              type="button"
                              className="no996-studio__linkBtn"
                              data-studio-wechat-section-up={section.id}
                              aria-label={`上移小节 ${index + 1}`}
                              disabled={index === 0}
                              onClick={() =>
                                updating((previous) =>
                                  moveWechatSection(previous, section.id, -1),
                                )
                              }
                            >
                              上移
                            </button>
                            <button
                              type="button"
                              className="no996-studio__linkBtn"
                              data-studio-wechat-section-down={section.id}
                              aria-label={`下移小节 ${index + 1}`}
                              disabled={index === state.sections.length - 1}
                              onClick={() =>
                                updating((previous) =>
                                  moveWechatSection(previous, section.id, 1),
                                )
                              }
                            >
                              下移
                            </button>
                            <button
                              type="button"
                              className="no996-studio__linkBtn"
                              data-studio-wechat-section-rewrite={section.id}
                              disabled={studio.busy || !section.body.trim()}
                              title={
                                studio.busy ? '当前有请求正在进行' : '只针对这一节正文改写/重做'
                              }
                              onClick={() => {
                                void studio.startRewrite(section.id)
                              }}
                            >
                              改写这一节
                            </button>
                            <button
                              type="button"
                              className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                              data-studio-wechat-section-delete={section.id}
                              aria-label={`删除小节 ${index + 1}`}
                              onClick={() => {
                                studio.noteBlockDeleted(section.id)
                                updating((previous) => removeWechatSection(previous, section.id))
                              }}
                            >
                              删除
                            </button>
                          </span>
                        </div>
                        <div className="no996-studio__field">
                          <label
                            className="no996-studio__label"
                            htmlFor={`${uid}-section-${section.id}-heading`}
                          >
                            小标题
                          </label>
                          <input
                            id={`${uid}-section-${section.id}-heading`}
                            className="no996-studio__input"
                            type="text"
                            data-studio-wechat-section-heading={section.id}
                            value={section.heading}
                            maxLength={120}
                            placeholder="小节标题"
                            onChange={(event) =>
                              updating((previous) =>
                                updateWechatSection(
                                  previous,
                                  section.id,
                                  { heading: event.target.value },
                                  Date.now(),
                                ),
                              )
                            }
                          />
                        </div>
                        <div className="no996-studio__field">
                          <label
                            className="no996-studio__label"
                            htmlFor={`${uid}-section-${section.id}-body`}
                          >
                            小节正文
                          </label>
                          <textarea
                            id={`${uid}-section-${section.id}-body`}
                            className="no996-studio__textarea"
                            data-studio-wechat-section-body={section.id}
                            value={section.body}
                            rows={4}
                            maxLength={5000}
                            placeholder="写下这一节正文；引用资料来源请自行核对，不要编造出处"
                            onChange={(event) => {
                              studio.noteBlockEdited(section.id)
                              updating((previous) =>
                                updateWechatSection(
                                  previous,
                                  section.id,
                                  { body: event.target.value },
                                  Date.now(),
                                ),
                              )
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${uid}-wechat-ending`}>
                  结尾
                </label>
                <textarea
                  id={`${uid}-wechat-ending`}
                  className="no996-studio__textarea"
                  data-studio-wechat-ending=""
                  value={state.ending}
                  rows={2}
                  maxLength={1000}
                  placeholder="收束全文，可写下一步行动或互动问题；不自动群发"
                  onChange={(event) =>
                    updating((previous) => ({ ...previous, ending: event.target.value }))
                  }
                />
              </div>
            </>
          )}

          <RewritePanel
            rewrite={studio.rewriteState}
            busy={studio.busy}
            canGo={studio.rewriteState.phase === 'handoff-ready' && Boolean(rewriteTarget?.text.trim())}
            onAccept={studio.acceptRewrite}
            onDismiss={studio.dismissRewrite}
            onCancel={studio.cancelRewrite}
            onRewriteHandoff={() => {
              void studio.rewriteHandoff()
            }}
          />

          <VersionsPanel
            versions={state.versions}
            matchesVersion={studio.matchesVersion}
            onSave={studio.saveVersion}
            onRestore={studio.restoreVersion}
            onDelete={studio.deleteVersion}
            summarize={(version) =>
              version.data.pageId === 'wechat-article'
                ? version.data.stage === 'outline'
                  ? `${version.data.outline.length} 条提纲`
                  : `${version.data.sections.length} 个小节`
                : ''
            }
          />
        </ContentWorkspaceSection>
      </div>
    </StudioFrame>
  )
}

/* ------------------------------ copy ------------------------------ */

export function CopyStudioInner({ context, actions, injectStyle = true }: StudioPageProps) {
  useContentStyle()
  const studio = useContentStudio('copy', context, actions)
  const page = getStudioPage('copy')
  const uid = useId()
  const [paramsOpen, setParamsOpen] = useState(false)
  const { feedback: copyFeedback, copy } = useCopyFeedback()
  const state = studio.state
  if (state.pageId !== 'copy') return null

  const meta = CONTENT_PAGE_META.copy
  const topicError = studio.errors.topic
  const scenarioError = studio.errors.scenario
  const topicHintId = `${uid}-topic-hint`
  const topicErrorId = `${uid}-topic-error`
  const scenarioId = `${uid}-scenario`
  const scenarioErrorId = `${uid}-scenario-error`
  const extraId = `${uid}-extra`
  const paramsId = `${uid}-params`
  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const handoffSending =
    studio.handoffState.kind === 'sending' && studio.handoffState.source !== 'rewrite'

  const updating = (updater: (copyData: CopyData) => CopyData): void => {
    studio.mutate((previous) => {
      if (previous.pageId !== 'copy') return previous
      const next = updater(previous)
      return next === previous
        ? previous
        : { ...next, versions: previous.versions, revision: previous.revision }
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (studio.connection.connected) void studio.generate()
  }

  const bodyText = copyBodyText(state)
  const allText = copyAllText(state)
  const hasDraft = Boolean(state.title.trim() || bodyText)

  const rewriteTargetId =
    studio.rewriteState.phase === 'idle' ? null : studio.rewriteState.targetId
  const rewriteTarget = rewriteTargetId
    ? getContentRewriteTarget(state, rewriteTargetId)
    : null

  return (
    <StudioFrame
      page={page}
      connection={studio.connection}
      projectLabel={studio.projectLabel}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      busy={studio.busy}
      onBack={actions?.onBack}
      onKeyDown={studio.handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div
        className="no996-studio__layout no996-studio__content"
        data-studio-content-page="copy"
        data-studio-content-mode="marketing-copy"
      >
        <form
          className="no996-studio__card no996-studio__form"
          data-studio-form=""
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="no996-studio__cardHead">
            <h2>填写这次要写的文案</h2>
            <p>
              先给主题或产品，再明确投放场景；不默认发布渠道。标题与正文分开，只写文字草稿，不承诺效果、不发布。
            </p>
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={`${uid}-topic`}>
              主题或产品
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              id={`${uid}-topic`}
              className="no996-studio__textarea"
              data-studio-field="topic"
              value={state.form.topic}
              rows={4}
              maxLength={2000}
              placeholder="例如：春季新茶礼盒，突出办公室冷泡方便、回甘明显"
              aria-invalid={topicError ? 'true' : undefined}
              aria-describedby={topicError ? `${topicHintId} ${topicErrorId}` : topicHintId}
              onChange={(event) => studio.updateForm({ topic: event.target.value })}
            />
            <p id={topicHintId} className="no996-studio__hint">
              写清主题、产品或要推广的事；这是必填项之一。
            </p>
            {topicError ? (
              <p id={topicErrorId} className="no996-studio__fieldError">
                {topicError}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={scenarioId}>
              投放场景
              <span className="no996-studio__req">必填</span>
            </label>
            <select
              id={scenarioId}
              className="no996-studio__select"
              data-studio-field="scenario"
              value={state.form.platform}
              aria-invalid={scenarioError ? 'true' : undefined}
              aria-describedby={scenarioError ? scenarioErrorId : undefined}
              onChange={(event) => {
                studio.updateForm({ platform: event.target.value })
                if (hasDraft) {
                  studio.setLocalNotice(
                    '已切换投放场景，原稿保留；本页不会因此改写文案或承诺效果。',
                  )
                }
              }}
            >
              {COPY_SCENARIO_OPTIONS.map((option) => (
                <option key={option.value || 'none'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="no996-studio__hint">
              没有场景时会先询问用途，不默认任何发布渠道；切换场景只保留原稿，不承诺效果。
            </p>
            {scenarioError ? (
              <p id={scenarioErrorId} className="no996-studio__fieldError">
                {scenarioError}
              </p>
            ) : null}
          </div>

          <RefField
            fieldKey="product"
            label="产品"
            refs={products}
            value={state.form.productRefId}
            onSelect={(id) => studio.updateForm({ productRefId: id })}
            textValue={state.form.productText}
            onText={(text) => studio.updateForm({ productText: text })}
            selectHint="引用当前空间里的产品"
            emptyOptionLabel="不引用已有产品"
            emptyHint="当前空间未提供可引用的产品资料，可直接手写产品信息。"
            textLabel="手写产品信息"
            placeholder="例如：春季新茶礼盒"
            error={studio.errors.productText}
          />

          <RefField
            fieldKey="persona"
            label="人设 / 口吻"
            refs={personas}
            value={state.form.personaRefId}
            onSelect={(id) => studio.updateForm({ personaRefId: id })}
            textValue={state.form.personaText}
            onText={(text) => studio.updateForm({ personaText: text })}
            selectHint="引用当前空间里的人设"
            emptyOptionLabel="不引用已有人设"
            emptyHint="当前空间未提供可引用的人设资料，可直接手写文案口吻。"
            textLabel="手写文案口吻"
            placeholder="例如：直接、具体、不夸张"
            error={studio.errors.personaText}
          />

          <div className="no996-studio__secondary">
            <button
              type="button"
              className="no996-studio__disclosure"
              aria-expanded={paramsOpen}
              aria-controls={paramsId}
              data-studio-disclosure=""
              onClick={() => setParamsOpen((open) => !open)}
            >
              <span className="no996-studio__disclosureText">
                <span>更多选项</span>
                <small>补充要求</small>
              </span>
              <span className="no996-studio__chev" aria-hidden="true">
                {paramsOpen ? '−' : '+'}
              </span>
            </button>
            <div
              id={paramsId}
              className="no996-studio__params"
              data-studio-params=""
              hidden={!paramsOpen}
            >
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={extraId}>
                  补充要求
                </label>
                <input
                  id={extraId}
                  className="no996-studio__input"
                  type="text"
                  data-studio-param="extra"
                  value={state.form.params.extra}
                  maxLength={300}
                  placeholder="例如：语气克制，不写绝对化承诺，字数适中"
                  onChange={(event) =>
                    studio.updateForm({ params: { extra: event.target.value } })
                  }
                />
              </div>
            </div>
          </div>

          <ContentActions
            connected={studio.connection.connected}
            busy={studio.busy}
            executing={studio.executing}
            handoffSending={handoffSending}
            generateLabel={studio.generateLabel}
            primaryRef={studio.primaryRef}
            onCancel={studio.cancelGenerate}
            onHandoff={() => {
              void studio.handoff()
            }}
          />
          <FormStatus formAlert={studio.formAlert} handoffState={studio.handoffState} />
        </form>

        <ContentWorkspaceSection
          pageKey="copy"
          title={meta.draftNoun}
          hint="仅内存草稿，刷新或关闭后丢失；未保存到正式数据，不会发布到任何渠道，也不承诺投放效果。"
          chips={['不发布到渠道', '不承诺效果', '通用文案方法未声明已安装']}
        >
          <WorkspaceStatus
            execution={studio.workspaceExecution}
            handoff={studio.handoffState}
            notice={studio.notice}
            localNotice={studio.localNotice}
            copyFeedback={copyFeedback}
            onDismissNotice={() => studio.setNotice(null)}
          />

          <p className="no996-studio__contentStageNote" data-studio-copy-method-note="">
            通用营销文案方法尚未核验授权：本页只提供可编辑草稿与「带到 AI 对话」，不会调用标题方法冒充完整文案。
          </p>

          <div className="no996-studio__field">
            <div className="no996-studio__labelRow">
              <label className="no996-studio__label" htmlFor={`${uid}-copy-title`}>
                文案标题
              </label>
              <span className="no996-studio__contentCharacters">
                {Array.from(state.title).length}/80
              </span>
            </div>
            <input
              id={`${uid}-copy-title`}
              className="no996-studio__input"
              type="text"
              data-studio-copy-title=""
              value={state.title}
              maxLength={80}
              placeholder="例如：下午三点不想喝奶茶，可以试试这杯冷泡茶"
              onChange={(event) =>
                updating((previous) => ({ ...previous, title: event.target.value }))
              }
            />
          </div>

          <div className="no996-studio__field" data-studio-copy-paragraphs-section="">
            <div className="no996-studio__contentToolbar">
              <strong>文案正文</strong>
              <button
                type="button"
                className="no996-studio__btn no996-studio__btn--small"
                data-studio-copy-paragraph-add=""
                onClick={() => updating((previous) => addCopyParagraph(previous, Date.now()))}
              >
                ＋ 添加正文段落
              </button>
              <span className="no996-studio__hint">
                共 {state.paragraphs.length} 段；标题与正文分开复制。
              </span>
            </div>
            {state.paragraphs.length === 0 ? (
              <div className="no996-studio__empty" data-studio-empty="">
                <strong>还没有正文段落</strong>
                <p>
                  点击「添加正文段落」手动写入，或把主题和投放场景交给 AI 对话。草稿只保存在本页内存，刷新后丢失。
                </p>
              </div>
            ) : (
              <ol className="no996-studio__contentBlocks" data-studio-copy-paragraphs="">
                {state.paragraphs.map((paragraph, index) => (
                  <li
                    key={paragraph.id}
                    className="no996-studio__contentBlock"
                    data-studio-copy-paragraph={paragraph.id}
                    data-studio-origin={paragraph.origin}
                  >
                    <div className="no996-studio__contentBlockHead">
                      <span className="no996-studio__contentBlockTitle">
                        <span>正文段落 {index + 1}</span>
                        <span
                          className={`no996-studio__origin${paragraph.origin === 'execution' ? ' is-execution' : ''}`}
                          data-studio-origin-badge={paragraph.origin}
                        >
                          {paragraph.origin === 'execution' ? '执行结果' : '手写'}
                        </span>
                      </span>
                      <span className="no996-studio__contentBlockActions">
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-copy-paragraph-up={paragraph.id}
                          aria-label={`上移正文段落 ${index + 1}`}
                          disabled={index === 0}
                          onClick={() =>
                            updating((previous) =>
                              moveCopyParagraph(previous, paragraph.id, -1),
                            )
                          }
                        >
                          上移
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-copy-paragraph-down={paragraph.id}
                          aria-label={`下移正文段落 ${index + 1}`}
                          disabled={index === state.paragraphs.length - 1}
                          onClick={() =>
                            updating((previous) =>
                              moveCopyParagraph(previous, paragraph.id, 1),
                            )
                          }
                        >
                          下移
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-copy-paragraph-rewrite={paragraph.id}
                          disabled={studio.busy || !paragraph.text.trim()}
                          title={
                            studio.busy ? '当前有请求正在进行' : '只针对这一段正文准备改写'
                          }
                          onClick={() => {
                            void studio.startRewrite(paragraph.id)
                          }}
                        >
                          改写这一段
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                          data-studio-copy-paragraph-delete={paragraph.id}
                          aria-label={`删除正文段落 ${index + 1}`}
                          onClick={() => {
                            studio.noteBlockDeleted(paragraph.id)
                            updating((previous) => removeCopyParagraph(previous, paragraph.id))
                          }}
                        >
                          删除
                        </button>
                      </span>
                    </div>
                    <textarea
                      className="no996-studio__textarea"
                      aria-label={`正文段落 ${index + 1}`}
                      data-studio-copy-paragraph-text={paragraph.id}
                      value={paragraph.text}
                      rows={4}
                      maxLength={5000}
                      placeholder="写下这一段正文"
                      onChange={(event) => {
                        studio.noteBlockEdited(paragraph.id)
                        updating((previous) =>
                          updateCopyParagraph(
                            previous,
                            paragraph.id,
                            event.target.value,
                            Date.now(),
                          ),
                        )
                      }}
                    />
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="no996-studio__contentToolbar" data-studio-copy-clipboard="">
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-copy-title-btn=""
              disabled={!state.title.trim()}
              onClick={() => {
                void copy(state.title.trim(), '已复制标题。')
              }}
            >
              复制标题
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-copy-body-btn=""
              disabled={!bodyText}
              onClick={() => {
                void copy(bodyText, '已复制正文。')
              }}
            >
              复制正文
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-copy-all-btn=""
              disabled={!allText}
              onClick={() => {
                void copy(allText, '已复制标题与正文。')
              }}
            >
              复制标题与正文
            </button>
          </div>

          <RewritePanel
            rewrite={studio.rewriteState}
            busy={studio.busy}
            canGo={studio.rewriteState.phase === 'handoff-ready' && Boolean(rewriteTarget?.text.trim())}
            onAccept={studio.acceptRewrite}
            onDismiss={studio.dismissRewrite}
            onCancel={studio.cancelRewrite}
            onRewriteHandoff={() => {
              void studio.rewriteHandoff()
            }}
          />

          <VersionsPanel
            versions={state.versions}
            matchesVersion={studio.matchesVersion}
            onSave={studio.saveVersion}
            onRestore={studio.restoreVersion}
            onDelete={studio.deleteVersion}
            summarize={(version) =>
              version.data.pageId === 'copy'
                ? `${version.data.paragraphs.length} 段正文`
                : ''
            }
          />
        </ContentWorkspaceSection>
      </div>
    </StudioFrame>
  )
}
