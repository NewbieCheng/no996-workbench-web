/**
 * 视频脚本 (video-script) and 直播脚本 (live-script) studio pages.
 *
 * Two distinct business modes sharing one application shell and the same
 * content-creation preset concept: video keeps storyboard shots (画面建议/口播/
 * 时间段) while live keeps a flow of opening/explanation/interaction/transition/
 * closing segments plus an adjustable product order. Neither creates a video,
 * a livestream, uploads anything or publishes.
 */
import { useId, useState, type FormEvent } from 'react'
import { getStudioPage } from '../pages.ts'
import { StudioFrame } from '../StudioFrame.tsx'
import type { StudioPageProps } from '../types.ts'
import {
  CONTENT_PAGE_META,
  LIVE_DURATION_TARGETS,
  LIVE_PACE_OPTIONS,
  LIVE_STAGES,
  VIDEO_DURATION_TARGETS,
  VIDEO_PLATFORM_OPTIONS,
  addLiveProduct,
  addLiveSegment,
  addVideoShot,
  formatContentClock,
  getContentRewriteTarget,
  livePaceLabel,
  moveLiveProduct,
  moveLiveSegment,
  moveVideoShot,
  removeLiveProduct,
  removeLiveSegment,
  removeVideoShot,
  updateLiveProduct,
  updateLiveSegment,
  updateVideoShot,
  videoDurationCheck,
  videoTimeRange,
  type LiveData,
  type VideoData,
} from './content-model.ts'
import { useContentStudio } from './content-session.ts'
import {
  ContentActions,
  ContentWorkspaceSection,
  FormStatus,
  RefField,
  RewritePanel,
  VersionsPanel,
  WorkspaceStatus,
} from './content-shared.tsx'
import { useContentStyle } from './content-styles.ts'

export function VideoScriptStudioInner({ context, actions, injectStyle = true }: StudioPageProps) {
  useContentStyle()
  const studio = useContentStudio('video-script', context, actions)
  const page = getStudioPage('video-script')
  const uid = useId()
  const [paramsOpen, setParamsOpen] = useState(false)
  const state = studio.state
  if (state.pageId !== 'video-script') return null

  const meta = CONTENT_PAGE_META['video-script']
  const duration = videoDurationCheck(state)
  const topicError = studio.errors.topic
  const topicHintId = `${uid}-topic-hint`
  const topicErrorId = `${uid}-topic-error`
  const durationId = `${uid}-duration`
  const platformId = `${uid}-platform`
  const extraId = `${uid}-extra`
  const paramsId = `${uid}-params`
  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const handoffSending =
    studio.handoffState.kind === 'sending' && studio.handoffState.source !== 'rewrite'

  const updating = (updater: (video: VideoData) => VideoData): void => {
    studio.mutate((previous) => {
      if (previous.pageId !== 'video-script') return previous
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
        data-studio-content-page="video-script"
        data-studio-content-mode="video-shots"
      >
        <form
          className="no996-studio__card no996-studio__form"
          data-studio-form=""
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="no996-studio__cardHead">
            <h2>填写这次要写的脚本</h2>
            <p>
              先给视频主题和期望时长；产品与人设引用可查看、可取消。只写文字分镜脚本，不会生成视频或配音。
            </p>
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={`${uid}-topic`}>
              视频主题
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              id={`${uid}-topic`}
              className="no996-studio__textarea"
              data-studio-field="topic"
              value={state.form.topic}
              rows={4}
              maxLength={2000}
              placeholder="例如：15 秒讲清春季新茶礼盒适合办公室冷泡的三个理由"
              aria-invalid={topicError ? 'true' : undefined}
              aria-describedby={topicError ? `${topicHintId} ${topicErrorId}` : topicHintId}
              onChange={(event) => studio.updateForm({ topic: event.target.value })}
            />
            <p id={topicHintId} className="no996-studio__hint">
              写清主题、目标观众和想让人记住的点；这是唯一必填项。
            </p>
            {topicError ? (
              <p id={topicErrorId} className="no996-studio__fieldError">
                {topicError}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={durationId}>
              期望时长
            </label>
            <select
              id={durationId}
              className="no996-studio__select"
              data-studio-field="duration-target"
              value={state.form.params.durationTarget}
              onChange={(event) =>
                studio.updateForm({ params: { durationTarget: event.target.value } })
              }
            >
              {VIDEO_DURATION_TARGETS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="no996-studio__hint">
              切换 15 / 30 / 60 秒只调整时长基准并提示偏差，不会清空已有分镜。
            </p>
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
            label="人设"
            refs={personas}
            value={state.form.personaRefId}
            onSelect={(id) => studio.updateForm({ personaRefId: id })}
            textValue={state.form.personaText}
            onText={(text) => studio.updateForm({ personaText: text })}
            selectHint="引用当前空间里的人设"
            emptyOptionLabel="不引用已有人设"
            emptyHint="当前空间未提供可引用的人设资料，可直接手写口吻或人设。"
            textLabel="手写人设 / 口吻"
            placeholder="例如：亲切、克制的茶店老板口吻"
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
                <small>发布场景标注、补充要求</small>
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
                <label className="no996-studio__label" htmlFor={platformId}>
                  发布场景标注（仅标注，不发布）
                </label>
                <select
                  id={platformId}
                  className="no996-studio__select"
                  data-studio-param="platform"
                  value={state.form.platform}
                  onChange={(event) => studio.updateForm({ platform: event.target.value })}
                >
                  {VIDEO_PLATFORM_OPTIONS.map((option) => (
                    <option key={option.value || 'none'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="no996-studio__hint">
                  只是给草稿标注用途；不会上传、发布或连接任何平台账号。
                </p>
              </div>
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
                  placeholder="例如：口吻自然，不使用夸大词，不编造产品卖点"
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
          pageKey="video-script"
          title={meta.draftNoun}
          hint="仅内存草稿，刷新或关闭后丢失；未保存到正式数据，不会生成视频、配音或发布；文字结果不是视频文件。"
          chips={['文字脚本 · 不是视频文件', '不生成视频/配音']}
        >
          <WorkspaceStatus
            execution={studio.workspaceExecution}
            handoff={studio.handoffState}
            notice={studio.notice}
            localNotice={studio.localNotice}
            onDismissNotice={() => studio.setNotice(null)}
          />

          <div className="no996-studio__contentSummary" data-studio-duration-summary="">
            <span data-studio-total-duration={String(duration.total)}>
              分镜合计 {duration.total} 秒
            </span>
            <span data-studio-expected-duration={String(duration.expected)}>
              期望 {duration.expected} 秒
            </span>
            {duration.mismatch ? (
              <strong
                className="no996-studio__contentWarn"
                role="status"
                data-studio-duration-warning=""
              >
                {duration.message}
              </strong>
            ) : (
              <span className="no996-studio__contentOk" data-studio-duration-ok="">
                时长在期望范围内
              </span>
            )}
          </div>

          <div className="no996-studio__contentToolbar">
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-shot-add=""
              onClick={() => updating((previous) => addVideoShot(previous, Date.now()))}
            >
              ＋ 添加分镜
            </button>
            <span className="no996-studio__hint">
              共 {state.shots.length} 个镜头 · 按列表顺序计时，可用上移 / 下移调整顺序。
            </span>
          </div>

          {state.shots.length === 0 ? (
            <div className="no996-studio__empty" data-studio-empty="">
              <strong>还没有分镜</strong>
              <p>
                点击「添加分镜」手动写入，或把主题与草稿交给 AI 对话。分镜与输入只保存在本页内存，刷新或关闭后丢失。
              </p>
            </div>
          ) : (
            <ol className="no996-studio__contentBlocks" data-studio-shots="">
              {state.shots.map((shot, index) => {
                const range = videoTimeRange(state.shots, index)
                return (
                  <li
                    key={shot.id}
                    className="no996-studio__contentBlock"
                    data-studio-shot={shot.id}
                    data-studio-origin={shot.origin}
                  >
                    <div className="no996-studio__contentBlockHead">
                      <span className="no996-studio__contentBlockTitle">
                        <span>镜头 {index + 1}</span>
                        <span
                          className="no996-studio__contentBlockMeta"
                          data-studio-shot-time={shot.id}
                        >
                          {formatContentClock(range.start)}–{formatContentClock(range.end)}
                        </span>
                        <span
                          className={`no996-studio__origin${shot.origin === 'execution' ? ' is-execution' : ''}`}
                          data-studio-origin-badge={shot.origin}
                        >
                          {shot.origin === 'execution' ? '执行结果' : '手写'}
                        </span>
                      </span>
                      <span className="no996-studio__contentBlockActions">
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-shot-up={shot.id}
                          aria-label={`上移镜头 ${index + 1}`}
                          disabled={index === 0}
                          onClick={() => updating((previous) => moveVideoShot(previous, shot.id, -1))}
                        >
                          上移
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-shot-down={shot.id}
                          aria-label={`下移镜头 ${index + 1}`}
                          disabled={index === state.shots.length - 1}
                          onClick={() => updating((previous) => moveVideoShot(previous, shot.id, 1))}
                        >
                          下移
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-shot-rewrite={shot.id}
                          disabled={studio.busy || !shot.spoken.trim()}
                          title={studio.busy ? '当前有请求正在进行' : '只针对这一个镜头的口播准备改写'}
                          onClick={() => {
                            void studio.startRewrite(shot.id)
                          }}
                        >
                          改写这一段
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                          data-studio-shot-delete={shot.id}
                          aria-label={`删除镜头 ${index + 1}`}
                          onClick={() => {
                            studio.noteBlockDeleted(shot.id)
                            updating((previous) => removeVideoShot(previous, shot.id))
                          }}
                        >
                          删除
                        </button>
                      </span>
                    </div>
                    <div className="no996-studio__contentGrid2">
                      <div className="no996-studio__field">
                        <label
                          className="no996-studio__label"
                          htmlFor={`${uid}-shot-${shot.id}-duration`}
                        >
                          时长（秒）
                        </label>
                        <input
                          id={`${uid}-shot-${shot.id}-duration`}
                          className="no996-studio__input no996-studio__contentNumber"
                          type="number"
                          min={0}
                          max={600}
                          step={1}
                          data-studio-shot-duration={shot.id}
                          value={shot.durationSeconds}
                          onChange={(event) => {
                            studio.noteBlockEdited(shot.id)
                            updating((previous) =>
                              updateVideoShot(
                                previous,
                                shot.id,
                                { durationSeconds: Number(event.target.value) },
                                Date.now(),
                              ),
                            )
                          }}
                        />
                      </div>
                      <div className="no996-studio__field">
                        <span className="no996-studio__label">时间段</span>
                        <span className="no996-studio__hint">
                          {formatContentClock(range.start)}–{formatContentClock(range.end)}
                          （{shot.durationSeconds} 秒）
                        </span>
                      </div>
                    </div>
                    <div className="no996-studio__field">
                      <label
                        className="no996-studio__label"
                        htmlFor={`${uid}-shot-${shot.id}-visual`}
                      >
                        画面建议
                      </label>
                      <textarea
                        id={`${uid}-shot-${shot.id}-visual`}
                        className="no996-studio__textarea"
                        data-studio-shot-visual={shot.id}
                        value={shot.visual}
                        rows={2}
                        maxLength={1000}
                        placeholder="例如：办公室工位近景，手边放着礼盒与冷泡瓶"
                        onChange={(event) => {
                          studio.noteBlockEdited(shot.id)
                          updating((previous) =>
                            updateVideoShot(
                              previous,
                              shot.id,
                              { visual: event.target.value },
                              Date.now(),
                            ),
                          )
                        }}
                      />
                    </div>
                    <div className="no996-studio__field">
                      <label
                        className="no996-studio__label"
                        htmlFor={`${uid}-shot-${shot.id}-spoken`}
                      >
                        口播
                      </label>
                      <textarea
                        id={`${uid}-shot-${shot.id}-spoken`}
                        className="no996-studio__textarea"
                        data-studio-shot-spoken={shot.id}
                        value={shot.spoken}
                        rows={3}
                        maxLength={5000}
                        placeholder="写下这一镜要说的口播文字；不要编造未提供的产品事实"
                        onChange={(event) => {
                          studio.noteBlockEdited(shot.id)
                          updating((previous) =>
                            updateVideoShot(
                              previous,
                              shot.id,
                              { spoken: event.target.value },
                              Date.now(),
                            ),
                          )
                        }}
                      />
                    </div>
                  </li>
                )
              })}
            </ol>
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
              version.data.pageId === 'video-script'
                ? `${version.data.shots.length} 个分镜`
                : ''
            }
          />
        </ContentWorkspaceSection>
      </div>
    </StudioFrame>
  )
}

export function LiveScriptStudioInner({ context, actions, injectStyle = true }: StudioPageProps) {
  useContentStyle()
  const studio = useContentStudio('live-script', context, actions)
  const page = getStudioPage('live-script')
  const uid = useId()
  const [paramsOpen, setParamsOpen] = useState(false)
  const [productName, setProductName] = useState('')
  const [productNote, setProductNote] = useState('')
  const [productError, setProductError] = useState<string | null>(null)
  const state = studio.state
  if (state.pageId !== 'live-script') return null

  const meta = CONTENT_PAGE_META['live-script']
  const topicError = studio.errors.topic
  const topicHintId = `${uid}-topic-hint`
  const topicErrorId = `${uid}-topic-error`
  const durationId = `${uid}-duration`
  const paceId = `${uid}-pace`
  const extraId = `${uid}-extra`
  const paramsId = `${uid}-params`
  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const handoffSending =
    studio.handoffState.kind === 'sending' && studio.handoffState.source !== 'rewrite'
  const totalMinutes = state.segments.reduce((sum, segment) => sum + (segment.minutes || 0), 0)

  const updating = (updater: (live: LiveData) => LiveData): void => {
    studio.mutate((previous) => {
      if (previous.pageId !== 'live-script') return previous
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

  const handleAddProduct = (): void => {
    const result = addLiveProduct(state, productName, productNote, Date.now())
    if (!result.ok) {
      setProductError(result.error ?? '无法添加商品。')
      return
    }
    updating(() => result.state)
    setProductName('')
    setProductNote('')
    setProductError(null)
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
        data-studio-content-page="live-script"
        data-studio-content-mode="live-flow"
      >
        <form
          className="no996-studio__card no996-studio__form"
          data-studio-form=""
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="no996-studio__cardHead">
            <h2>填写这场直播的主题</h2>
            <p>
              先给直播主题或商品、计划时长与节奏；只编排文字流程段落，不创建直播、不自动开播或发布。
            </p>
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={`${uid}-topic`}>
              直播主题或商品
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              id={`${uid}-topic`}
              className="no996-studio__textarea"
              data-studio-field="topic"
              value={state.form.topic}
              rows={4}
              maxLength={2000}
              placeholder="例如：春季新茶礼盒专场，围绕办公室冷泡与回甘做讲解"
              aria-invalid={topicError ? 'true' : undefined}
              aria-describedby={topicError ? `${topicHintId} ${topicErrorId}` : topicHintId}
              onChange={(event) => studio.updateForm({ topic: event.target.value })}
            />
            <p id={topicHintId} className="no996-studio__hint">
              写清直播主题、主推商品或这场直播要讲清的事；这是唯一必填项。
            </p>
            {topicError ? (
              <p id={topicErrorId} className="no996-studio__fieldError">
                {topicError}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__paramGrid">
            <div className="no996-studio__field">
              <label className="no996-studio__label" htmlFor={durationId}>
                计划时长
              </label>
              <select
                id={durationId}
                className="no996-studio__select"
                data-studio-field="duration-minutes"
                value={state.form.params.durationMinutes}
                onChange={(event) =>
                  studio.updateForm({ params: { durationMinutes: event.target.value } })
                }
              >
                {LIVE_DURATION_TARGETS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="no996-studio__field">
              <label className="no996-studio__label" htmlFor={paceId}>
                节奏
              </label>
              <select
                id={paceId}
                className="no996-studio__select"
                data-studio-field="pace"
                value={state.form.params.pace}
                onChange={(event) =>
                  studio.updateForm({ params: { pace: event.target.value } })
                }
              >
                {LIVE_PACE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <RefField
            fieldKey="product"
            label="主推商品"
            refs={products}
            value={state.form.productRefId}
            onSelect={(id) => studio.updateForm({ productRefId: id })}
            textValue={state.form.productText}
            onText={(text) => studio.updateForm({ productText: text })}
            selectHint="引用当前空间里的商品资料"
            emptyOptionLabel="不引用已有商品"
            emptyHint="当前空间未提供可引用的商品资料，可直接手写商品信息，并在右侧填写商品顺序。"
            textLabel="手写商品信息"
            placeholder="例如：春季新茶礼盒"
            error={studio.errors.productText}
          />

          <RefField
            fieldKey="persona"
            label="主播人设"
            refs={personas}
            value={state.form.personaRefId}
            onSelect={(id) => studio.updateForm({ personaRefId: id })}
            textValue={state.form.personaText}
            onText={(text) => studio.updateForm({ personaText: text })}
            selectHint="引用当前空间里的人设"
            emptyOptionLabel="不引用已有人设"
            emptyHint="当前空间未提供可引用的人设资料，可直接手写主播口吻或人设。"
            textLabel="手写主播人设 / 口吻"
            placeholder="例如：讲解清楚、不催促下单的主播口吻"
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
                  placeholder="例如：不写价格、库存或限时承诺，不催促下单"
                  onChange={(event) =>
                    studio.updateForm({ params: { extra: event.target.value } })
                  }
                />
                <p className="no996-studio__hint">
                  没有依据的价格、库存和限时承诺不会自动填写；如需提及请自行核实后手写。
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
          pageKey="live-script"
          title={meta.draftNoun}
          hint="仅内存草稿，刷新或关闭后丢失；未保存到正式数据，不会创建直播、自动开播或发布。"
          chips={['直播流程 · 非开播计划', '不创建直播/不自动发布']}
        >
          <WorkspaceStatus
            execution={studio.workspaceExecution}
            handoff={studio.handoffState}
            notice={studio.notice}
            localNotice={studio.localNotice}
            onDismissNotice={() => studio.setNotice(null)}
          />

          <div className="no996-studio__contentSummary" data-studio-live-summary="">
            <span data-studio-live-total-minutes={String(totalMinutes)}>
              流程合计 {totalMinutes} 分钟
            </span>
            <span>计划 {state.form.params.durationMinutes} 分钟</span>
            <span>节奏：{livePaceLabel(state.form.params.pace) || '标准'}</span>
          </div>

          <div className="no996-studio__field" data-studio-live-products-section="">
            <div className="no996-studio__contentBlockHead">
              <strong>商品顺序（仅草稿）</strong>
              <span className="no996-studio__contentBlockMeta">
                {state.products.length} 个商品 · 可调整先后顺序
              </span>
            </div>
            <p className="no996-studio__hint">
              价格、库存与限时承诺不会自动填写；如需提及请自行核实后手写。商品顺序只在内存中，不代表已上架或创建直播。
            </p>
            <div className="no996-studio__contentAddRow">
              <input
                className="no996-studio__input"
                type="text"
                aria-label="商品名称"
                data-studio-live-product-input=""
                value={productName}
                maxLength={80}
                placeholder="商品名称，例如：春季新茶礼盒"
                onChange={(event) => {
                  setProductName(event.target.value)
                  if (productError) setProductError(null)
                }}
              />
              <input
                className="no996-studio__input"
                type="text"
                aria-label="商品顺序备注（可选）"
                data-studio-live-product-note-input=""
                value={productNote}
                maxLength={160}
                placeholder="顺序备注（可选），例如：开场主推"
                onChange={(event) => {
                  setProductNote(event.target.value)
                  if (productError) setProductError(null)
                }}
              />
              <button
                type="button"
                className="no996-studio__btn no996-studio__btn--small"
                data-studio-live-product-add=""
                onClick={handleAddProduct}
              >
                添加商品
              </button>
            </div>
            {productError ? (
              <p className="no996-studio__fieldError" role="alert" data-studio-live-product-error="">
                {productError}
              </p>
            ) : null}
            {state.products.length === 0 ? (
              <p className="no996-studio__hint" data-studio-live-products-empty="">
                还没有填写商品顺序；可先添加多个商品，再调整讲解先后顺序。
              </p>
            ) : (
              <ol className="no996-studio__contentBlocks" data-studio-live-products="">
                {state.products.map((product, index) => (
                  <li
                    key={product.id}
                    className="no996-studio__contentBlock"
                    data-studio-live-product={product.id}
                  >
                    <div className="no996-studio__contentBlockHead">
                      <span className="no996-studio__contentBlockTitle">商品 {index + 1}</span>
                      <span className="no996-studio__contentBlockActions">
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-live-product-up={product.id}
                          aria-label={`上移商品 ${index + 1}`}
                          disabled={index === 0}
                          onClick={() =>
                            updating((previous) => moveLiveProduct(previous, product.id, -1))
                          }
                        >
                          上移
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-live-product-down={product.id}
                          aria-label={`下移商品 ${index + 1}`}
                          disabled={index === state.products.length - 1}
                          onClick={() =>
                            updating((previous) => moveLiveProduct(previous, product.id, 1))
                          }
                        >
                          下移
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                          data-studio-live-product-delete={product.id}
                          aria-label={`删除商品 ${index + 1}`}
                          onClick={() =>
                            updating((previous) => removeLiveProduct(previous, product.id))
                          }
                        >
                          删除
                        </button>
                      </span>
                    </div>
                    <div className="no996-studio__contentGrid2">
                      <div className="no996-studio__field">
                        <label
                          className="no996-studio__label"
                          htmlFor={`${uid}-product-${product.id}-name`}
                        >
                          商品名称
                        </label>
                        <input
                          id={`${uid}-product-${product.id}-name`}
                          className="no996-studio__input"
                          type="text"
                          data-studio-live-product-name={product.id}
                          value={product.name}
                          maxLength={80}
                          onChange={(event) =>
                            updating((previous) =>
                              updateLiveProduct(
                                previous,
                                product.id,
                                { name: event.target.value },
                                Date.now(),
                              ),
                            )
                          }
                        />
                      </div>
                      <div className="no996-studio__field">
                        <label
                          className="no996-studio__label"
                          htmlFor={`${uid}-product-${product.id}-note`}
                        >
                          顺序备注（可选）
                        </label>
                        <input
                          id={`${uid}-product-${product.id}-note`}
                          className="no996-studio__input"
                          type="text"
                          data-studio-live-product-note={product.id}
                          value={product.note}
                          maxLength={160}
                          onChange={(event) =>
                            updating((previous) =>
                              updateLiveProduct(
                                previous,
                                product.id,
                                { note: event.target.value },
                                Date.now(),
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="no996-studio__field" data-studio-live-segments-section="">
            <div className="no996-studio__contentToolbar">
              <strong>直播流程段落</strong>
              <button
                type="button"
                className="no996-studio__btn no996-studio__btn--small"
                data-studio-live-segment-add=""
                onClick={() => updating((previous) => addLiveSegment(previous, Date.now()))}
              >
                ＋ 添加流程段落
              </button>
            </div>
            <p className="no996-studio__hint">
              按开场、讲解、互动、转场和收尾组织；每条可独立调整顺序与内容，只写文字流程。
            </p>
            {state.segments.length === 0 ? (
              <div className="no996-studio__empty" data-studio-empty="">
                <strong>还没有流程段落</strong>
                <p>
                  点击「添加流程段落」手动写入，或把主题与草稿交给 AI 对话。内容只保存在本页内存，刷新或关闭后丢失。
                </p>
              </div>
            ) : (
              <ol className="no996-studio__contentBlocks" data-studio-live-segments="">
                {state.segments.map((segment, index) => (
                  <li
                    key={segment.id}
                    className="no996-studio__contentBlock"
                    data-studio-live-segment={segment.id}
                    data-studio-origin={segment.origin}
                  >
                    <div className="no996-studio__contentBlockHead">
                      <span className="no996-studio__contentBlockTitle">
                        <span>流程段落 {index + 1}</span>
                        <span
                          className={`no996-studio__origin${segment.origin === 'execution' ? ' is-execution' : ''}`}
                          data-studio-origin-badge={segment.origin}
                        >
                          {segment.origin === 'execution' ? '执行结果' : '手写'}
                        </span>
                      </span>
                      <span className="no996-studio__contentBlockActions">
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-live-segment-up={segment.id}
                          aria-label={`上移流程段落 ${index + 1}`}
                          disabled={index === 0}
                          onClick={() =>
                            updating((previous) => moveLiveSegment(previous, segment.id, -1))
                          }
                        >
                          上移
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-live-segment-down={segment.id}
                          aria-label={`下移流程段落 ${index + 1}`}
                          disabled={index === state.segments.length - 1}
                          onClick={() =>
                            updating((previous) => moveLiveSegment(previous, segment.id, 1))
                          }
                        >
                          下移
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-studio-live-segment-rewrite={segment.id}
                          disabled={studio.busy || !segment.text.trim()}
                          title={studio.busy ? '当前有请求正在进行' : '只针对这一段流程准备改写'}
                          onClick={() => {
                            void studio.startRewrite(segment.id)
                          }}
                        >
                          改写这一段
                        </button>
                        <button
                          type="button"
                          className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                          data-studio-live-segment-delete={segment.id}
                          aria-label={`删除流程段落 ${index + 1}`}
                          onClick={() => {
                            studio.noteBlockDeleted(segment.id)
                            updating((previous) => removeLiveSegment(previous, segment.id))
                          }}
                        >
                          删除
                        </button>
                      </span>
                    </div>
                    <div className="no996-studio__contentGrid2">
                      <div className="no996-studio__field">
                        <label
                          className="no996-studio__label"
                          htmlFor={`${uid}-segment-${segment.id}-stage`}
                        >
                          环节
                        </label>
                        <select
                          id={`${uid}-segment-${segment.id}-stage`}
                          className="no996-studio__select"
                          data-studio-live-segment-stage={segment.id}
                          value={segment.stage}
                          onChange={(event) =>
                            updating((previous) =>
                              updateLiveSegment(
                                previous,
                                segment.id,
                                { stage: event.target.value as typeof segment.stage },
                                Date.now(),
                              ),
                            )
                          }
                        >
                          {LIVE_STAGES.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="no996-studio__field">
                        <label
                          className="no996-studio__label"
                          htmlFor={`${uid}-segment-${segment.id}-minutes`}
                        >
                          时长（分钟）
                        </label>
                        <input
                          id={`${uid}-segment-${segment.id}-minutes`}
                          className="no996-studio__input no996-studio__contentNumber"
                          type="number"
                          min={0}
                          max={600}
                          step={1}
                          data-studio-live-segment-minutes={segment.id}
                          value={segment.minutes}
                          onChange={(event) => {
                            studio.noteBlockEdited(segment.id)
                            updating((previous) =>
                              updateLiveSegment(
                                previous,
                                segment.id,
                                { minutes: Number(event.target.value) },
                                Date.now(),
                              ),
                            )
                          }}
                        />
                      </div>
                    </div>
                    <div className="no996-studio__field">
                      <label
                        className="no996-studio__label"
                        htmlFor={`${uid}-segment-${segment.id}-heading`}
                      >
                        环节标题
                      </label>
                      <input
                        id={`${uid}-segment-${segment.id}-heading`}
                        className="no996-studio__input"
                        type="text"
                        data-studio-live-segment-heading={segment.id}
                        value={segment.heading}
                        maxLength={120}
                        placeholder="例如：开场问候与今晚主题"
                        onChange={(event) => {
                          studio.noteBlockEdited(segment.id)
                          updating((previous) =>
                            updateLiveSegment(
                              previous,
                              segment.id,
                              { heading: event.target.value },
                              Date.now(),
                            ),
                          )
                        }}
                      />
                    </div>
                    <div className="no996-studio__field">
                      <label
                        className="no996-studio__label"
                        htmlFor={`${uid}-segment-${segment.id}-text`}
                      >
                        流程要点 / 话术
                      </label>
                      <textarea
                        id={`${uid}-segment-${segment.id}-text`}
                        className="no996-studio__textarea"
                        data-studio-live-segment-text={segment.id}
                        value={segment.text}
                        rows={3}
                        maxLength={3000}
                        placeholder="写下这个环节要讲的内容、互动问题或转场提示"
                        onChange={(event) => {
                          studio.noteBlockEdited(segment.id)
                          updating((previous) =>
                            updateLiveSegment(
                              previous,
                              segment.id,
                              { text: event.target.value },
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
              version.data.pageId === 'live-script'
                ? `${version.data.segments.length} 个流程段落 · ${version.data.products.length} 个商品`
                : ''
            }
          />
        </ContentWorkspaceSection>
      </div>
    </StudioFrame>
  )
}
