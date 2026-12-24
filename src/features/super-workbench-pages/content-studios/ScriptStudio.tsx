import { useId, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Clock3,
  FilePenLine,
  Film,
  Mic,
  Monitor,
  Radio,
  RotateCcw,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  Button,
  IconButton,
  Input,
  Pressable,
  Segmented,
  TextArea,
} from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  LIVE_PLATFORMS,
  LIVE_SCRIPT_SAMPLE,
  CONTENT_STUDIOS_MEMORY_REFS,
  VIDEO_PLATFORMS,
  VIDEO_RATIOS,
  VIDEO_SCRIPT_SAMPLE,
  buildLiveScriptDraft,
  buildTimeline,
  buildVideoScriptDraft,
  formatShotCode,
  formatTimecode,
  sanitizeDuration,
  type LivePlatform,
  type LiveScriptData,
  type VideoPlatform,
  type VideoRatio,
  type VideoScriptData,
  type VideoShot,
} from './content-data.ts'
import {
  ActionNote,
  AsideCard,
  ConfirmButton,
  DraftReferenceCard,
  MemoryReferences,
  PageShell,
  citeBlock,
  useContentStudiosFeedback,
} from './shared.tsx'

/* ------------------------------------------------------------------ */
/* 视频脚本                                                            */
/* ------------------------------------------------------------------ */

function VideoScriptStudio(props: SuperPageProps) {
  const [data, setData] = useState<VideoScriptData>(VIDEO_SCRIPT_SAMPLE)
  const [platform, setPlatform] = useState<VideoPlatform>('小红书视频')
  const [ratio, setRatio] = useState<VideoRatio>('9:16')
  const [active, setActive] = useState(0)
  const { feedback, announce } = useContentStudiosFeedback(props.notify)
  const idBase = useId()

  const beats = buildTimeline(data.shots.map((shot) => shot.duration))
  const total = beats.length > 0 ? beats[beats.length - 1].end : 0
  const activeIndex = Math.min(active, Math.max(0, data.shots.length - 1))
  const activeShot: VideoShot = data.shots[activeIndex]
  const activeBeat = beats[activeIndex] ?? { index: 1, start: 0, end: 0, duration: 0 }
  const progress = total > 0 ? Math.round((activeBeat.start / total) * 100) : 0

  function patchShot(id: string, patch: Partial<VideoShot>) {
    setData((previous) => ({
      ...previous,
      shots: previous.shots.map((shot) => (shot.id === id ? { ...shot, ...patch } : shot)),
    }))
  }

  function previewShot(index: number) {
    const clamped = Math.min(Math.max(index, 0), data.shots.length - 1)
    setActive(clamped)
    const shot = data.shots[clamped]
    if (shot) {
      announce(`预览已切到镜头 ${formatShotCode(clamped)}「${shot.title.trim() || '未命名镜头'}」，只显示稿纸文字，不生成视频。`)
    }
  }

  function choosePlatform(next: VideoPlatform) {
    setPlatform(next)
    announce(`平台条件已设为「${next}」，只影响引用草稿里的平台标注与预览说明，不会发布到任何平台。`)
  }

  function chooseRatio(next: VideoRatio) {
    setRatio(next)
    announce(`预览画幅已切换为 ${next}，只改变预览框比例；不会渲染、下载或上传真实视频。`)
  }

  function resetSample() {
    setData(VIDEO_SCRIPT_SAMPLE)
    setPlatform('小红书视频')
    setRatio('9:16')
    setActive(0)
    announce('已恢复视频脚本示例内容与成片条件，本页手动修改被清除。')
  }

  function citeDraft() {
    citeBlock(props, announce, buildVideoScriptDraft(data, { platform, ratio }), '视频脚本')
  }

  const actions = (
    <>
      <ConfirmButton
        className="content-studios-btn content-studios-btn-ghost"
        confirmLabel="再点一次确认重置"
        icon={<RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />}
        onArm={() => announce('再次点击将恢复示例脚本与成片条件，本页手动修改会被清除。')}
        onConfirm={resetSample}
      >
        重置示例
      </ConfirmButton>
      <Button
        className="content-studios-btn content-studios-btn-primary"
        icon={<FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" />}
        onClick={citeDraft}
      >
        引用到草稿
      </Button>
    </>
  )

  const aside = (
    <>
      <AsideCard
        title="成片条件"
        badge="条件"
        hint="用于标注方案与切换预览框比例；不连接真实剪辑、配音、字幕或发布服务。"
      >
        <div className="content-studios-aside-field">
          <span className="content-studios-field-label"><span>发布平台</span><em>标注用</em></span>
          <Segmented
            ariaLabel="发布平台"
            value={platform}
            onChange={choosePlatform}
            options={VIDEO_PLATFORMS.map((item) => ({ value: item, label: item }))}
            size="sm"
            className="content-studios-segmented content-studios-segmented-sm"
          />
        </div>
        <div className="content-studios-aside-field">
          <span className="content-studios-field-label"><span>预览画幅</span><em>改变预览框比例</em></span>
          <Segmented
            ariaLabel="预览画幅"
            value={ratio}
            onChange={chooseRatio}
            options={VIDEO_RATIOS.map((item) => ({ value: item.id, label: item.id }))}
            size="sm"
            className="content-studios-segmented content-studios-segmented-sm"
          />
          <small className="content-studios-field-hint">当前：{VIDEO_RATIOS.find((item) => item.id === ratio)?.label}</small>
        </div>
        <p className="content-studios-aside-foot"><Clock3 size={13} strokeWidth={1.75} aria-hidden="true" /> 总时长 {formatTimecode(total)} · 共 {data.shots.length} 个镜头</p>
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={CONTENT_STUDIOS_MEMORY_REFS['video-script']} />
    </>
  )

  return (
    <PageShell
      pageId="video-script"
      variant="video"
      eyebrow="内容创作 · 短视频脚本"
      icon={Clapperboard}
      title="把每一秒拍什么、说什么，先落在稿纸上"
      description="六个镜头都能改名称、时长、画面、口播与字幕；时间码和右侧预览随输入实时更新。这里只做离线稿纸，不生成真实视频或配音。"
      actions={actions}
      feedback={feedback}
      aside={aside}
      asideLabel="视频脚本条件栏与记忆引用"
    >
      <section className="content-studios-card content-studios-script-meta">
        <div className="content-studios-form-grid">
          <Input
            containerClassName="content-studios-field content-studios-field-wide"
            label="脚本标题"
            className="content-studios-input"
            value={data.title}
            onChange={(event) => setData((previous) => ({ ...previous, title: event.target.value }))}
            placeholder="这支视频想让谁记住什么"
          />
          <TextArea
            containerClassName="content-studios-field content-studios-field-wide"
            label="本条目标"
            className="content-studios-textarea"
            value={data.goal}
            onChange={(event) => setData((previous) => ({ ...previous, goal: event.target.value }))}
            rows={2}
            placeholder="一句话写清目标人群与要记住的关键词"
          />
        </div>
      </section>

      <div className="content-studios-script-grid">
        <div className="content-studios-script-col">
          <div className="content-studios-col-head">
            <div>
              <span className="content-studios-kicker">分镜稿纸</span>
              <h3>逐镜编辑</h3>
            </div>
            <span className="content-studios-pill">{data.shots.length} 镜 · {formatTimecode(total)}</span>
          </div>

          <div className="content-studios-shot-list">
            {data.shots.map((shot, index) => {
              const beat = beats[index] ?? { index: index + 1, start: 0, end: 0, duration: 0 }
              const isActive = index === activeIndex
              return (
                <article
                  key={shot.id}
                  className={`content-studios-card content-studios-shot-card ${isActive ? 'is-active' : ''}`.trim()}
                  onFocusCapture={() => {
                    if (!isActive) setActive(index)
                  }}
                  onClick={() => {
                    if (!isActive) setActive(index)
                  }}
                >
                  <header className="content-studios-shot-head">
                    <Pressable
                      className="content-studios-shot-badge"
                      aria-label={`预览镜头 ${formatShotCode(index)}`}
                      aria-pressed={isActive}
                      onClick={(event) => {
                        event.stopPropagation()
                        previewShot(index)
                      }}
                    >
                      镜头 {formatShotCode(index)}
                    </Pressable>
                    <span className="content-studios-shot-time">{formatTimecode(beat.start)}–{formatTimecode(beat.end)}</span>
                    <span className="content-studios-pill content-studios-pill-soft">{beat.duration} 秒</span>
                  </header>

                  <div className="content-studios-form-grid">
                    <Input
                      containerClassName="content-studios-field"
                      label="镜头名称"
                      className="content-studios-input"
                      value={shot.title}
                      onChange={(event) => patchShot(shot.id, { title: event.target.value })}
                      placeholder="这一镜承担什么任务"
                    />
                    <div className="content-studios-field">
                      <label className="content-studios-field-label" htmlFor={`${idBase}-${shot.id}-duration`}>
                        <span>时长</span><em>秒</em>
                      </label>
                      <div className="content-studios-number-wrap">
                        <Input
                          id={`${idBase}-${shot.id}-duration`}
                          className="content-studios-input content-studios-number-input"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={600}
                          step={1}
                          value={shot.duration}
                          onChange={(event) => patchShot(shot.id, { duration: sanitizeDuration(Number(event.target.value)) })}
                        />
                        <span aria-hidden="true">秒</span>
                      </div>
                      <small className="content-studios-field-hint">改时长会重排后续镜头时间码</small>
                    </div>
                    <TextArea
                      containerClassName="content-studios-field content-studios-field-wide"
                      label="画面 / 动作"
                      className="content-studios-textarea"
                      value={shot.visual}
                      onChange={(event) => patchShot(shot.id, { visual: event.target.value })}
                      rows={2}
                      placeholder="镜头里看到什么、人物做什么、屏幕出现什么字"
                    />
                    <TextArea
                      containerClassName="content-studios-field content-studios-field-wide"
                      label="口播文案"
                      className="content-studios-textarea"
                      value={shot.line}
                      onChange={(event) => patchShot(shot.id, { line: event.target.value })}
                      rows={3}
                      placeholder="这一镜真正说出口的话"
                    />
                    <Input
                      containerClassName="content-studios-field content-studios-field-wide"
                      label="字幕关键词"
                      className="content-studios-input"
                      value={shot.subtitle}
                      onChange={(event) => patchShot(shot.id, { subtitle: event.target.value })}
                      placeholder="画面底部出现的短字幕"
                    />
                  </div>
                </article>
              )
            })}
          </div>
        </div>

        <div className="content-studios-script-col content-studios-script-preview-col">
          <div className="content-studios-col-head">
            <div>
              <span className="content-studios-kicker">稿纸预览</span>
              <h3>镜头 {formatShotCode(activeIndex)} / {formatShotCode(data.shots.length - 1)}</h3>
            </div>
            <div className="content-studios-preview-nav">
              <IconButton
                className="content-studios-icon-btn"
                label="上一镜"
                icon={<ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />}
                disabled={activeIndex <= 0}
                onClick={() => previewShot(activeIndex - 1)}
              />
              <IconButton
                className="content-studios-icon-btn"
                label="下一镜"
                icon={<ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />}
                disabled={activeIndex >= data.shots.length - 1}
                onClick={() => previewShot(activeIndex + 1)}
              />
            </div>
          </div>

          <div className="content-studios-video-stage" data-ratio={ratio}>
            <div className="content-studios-video-frame">
              <div className="content-studios-video-top">
                <span>镜头 {formatShotCode(activeIndex)} · {activeShot.title.trim() || '未命名镜头'}</span>
                <span>{formatTimecode(activeBeat.start)}–{formatTimecode(activeBeat.end)}</span>
              </div>
              <div className="content-studios-video-visual">
                <span className="content-studios-kicker">画面 / 动作</span>
                <p>{activeShot.visual.trim() || '画面描述待补充'}</p>
              </div>
              <div className="content-studios-video-subtitle">{activeShot.subtitle.trim() || '字幕关键词'}</div>
              <div className="content-studios-video-progress" aria-hidden="true">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>

          <div className="content-studios-teleprompter">
            <span className="content-studios-kicker">口播提词 · {activeShot.title.trim() || '未命名镜头'}</span>
            <p>{activeShot.line.trim() || '口播文案待补充'}</p>
          </div>

          <div className="content-studios-preview-meta">
            <span><Film size={13} strokeWidth={1.75} aria-hidden="true" /> {platform}</span>
            <span><Monitor size={13} strokeWidth={1.75} aria-hidden="true" /> {ratio}</span>
            <span><Clock3 size={13} strokeWidth={1.75} aria-hidden="true" /> 总时长 {formatTimecode(total)}</span>
          </div>

          <ActionNote>这是稿纸与镜头文字预览：不会生成真实视频、配音或字幕文件，也不会上传或发布到任何平台。</ActionNote>
        </div>
      </div>
    </PageShell>
  )
}

/* ------------------------------------------------------------------ */
/* 直播脚本                                                            */
/* ------------------------------------------------------------------ */

type PrompterSize = 'sm' | 'md' | 'lg'

const PROMPTER_SIZES: ReadonlyArray<{ value: PrompterSize; label: string }> = [
  { value: 'sm', label: '小号' },
  { value: 'md', label: '中号' },
  { value: 'lg', label: '大号' },
]

function LiveScriptStudio(props: SuperPageProps) {
  const [data, setData] = useState<LiveScriptData>(LIVE_SCRIPT_SAMPLE)
  const [platform, setPlatform] = useState<LivePlatform>('视频号')
  const [prompterSize, setPrompterSize] = useState<PrompterSize>('md')
  const [active, setActive] = useState(0)
  const { feedback, announce } = useContentStudiosFeedback(props.notify)
  const idBase = useId()

  const beats = buildTimeline(data.segments.map((segment) => segment.minutes))
  const totalMinutes = beats.length > 0 ? beats[beats.length - 1].end : 0
  const activeIndex = Math.min(active, Math.max(0, data.segments.length - 1))
  const activeSegment = data.segments[activeIndex]
  const activeBeat = beats[activeIndex] ?? { index: 1, start: 0, end: 0, duration: 0 }
  const progress = totalMinutes > 0 ? Math.round((activeBeat.start / totalMinutes) * 100) : 0

  function patchSegment(id: string, patch: Partial<LiveScriptData['segments'][number]>) {
    setData((previous) => ({
      ...previous,
      segments: previous.segments.map((segment) => (segment.id === id ? { ...segment, ...patch } : segment)),
    }))
  }

  function previewSegment(index: number) {
    const clamped = Math.min(Math.max(index, 0), data.segments.length - 1)
    setActive(clamped)
    const segment = data.segments[clamped]
    if (segment) {
      announce(`提词已切到第 ${formatShotCode(clamped)} 段「${segment.name.trim() || '未命名段落'}」，只显示稿纸文字，不会开播。`)
    }
  }

  function choosePlatform(next: LivePlatform) {
    setPlatform(next)
    announce(`直播平台条件已设为「${next}」，只影响参考标注，不会创建直播间或推流。`)
  }

  function choosePrompterSize(next: PrompterSize) {
    setPrompterSize(next)
    const label = PROMPTER_SIZES.find((item) => item.value === next)?.label ?? '中号'
    announce(`提词预览字号已切换为「${label}」，只改变本页预览排版。`)
  }

  function resetSample() {
    setData(LIVE_SCRIPT_SAMPLE)
    setPlatform('视频号')
    setPrompterSize('md')
    setActive(0)
    announce('已恢复直播脚本示例内容与提词条件，本页手动修改被清除。')
  }

  function citeDraft() {
    citeBlock(props, announce, buildLiveScriptDraft(data, { platform }), '直播脚本')
  }

  const actions = (
    <>
      <ConfirmButton
        className="content-studios-btn content-studios-btn-ghost"
        confirmLabel="再点一次确认重置"
        icon={<RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />}
        onArm={() => announce('再次点击将恢复示例直播稿与提词条件，本页手动修改会被清除。')}
        onConfirm={resetSample}
      >
        重置示例
      </ConfirmButton>
      <Button
        className="content-studios-btn content-studios-btn-primary"
        icon={<FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" />}
        onClick={citeDraft}
      >
        引用到草稿
      </Button>
    </>
  )

  const aside = (
    <>
      <AsideCard
        title="提词与平台"
        badge="条件"
        hint="平台仅作方案标注；提词字号只改变预览排版。不连接真实直播、推流、商品链接或互动后台。"
      >
        <div className="content-studios-aside-field">
          <span className="content-studios-field-label"><span>直播平台</span><em>标注用</em></span>
          <Segmented
            ariaLabel="直播平台"
            value={platform}
            onChange={choosePlatform}
            options={LIVE_PLATFORMS.map((item) => ({ value: item, label: item }))}
            size="sm"
            className="content-studios-segmented content-studios-segmented-sm"
          />
        </div>
        <div className="content-studios-aside-field">
          <span className="content-studios-field-label"><span>提词字号</span><em>改变预览字号</em></span>
          <Segmented
            ariaLabel="提词字号"
            value={prompterSize}
            onChange={choosePrompterSize}
            options={PROMPTER_SIZES.map((item) => ({ value: item.value, label: item.label }))}
            size="sm"
            className="content-studios-segmented content-studios-segmented-sm"
          />
        </div>
        <p className="content-studios-aside-foot"><Clock3 size={13} strokeWidth={1.75} aria-hidden="true" /> 总时长 {totalMinutes} 分钟 · 共 {data.segments.length} 个段落</p>
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={CONTENT_STUDIOS_MEMORY_REFS['live-script']} />
    </>
  )

  return (
    <PageShell
      pageId="live-script"
      variant="live"
      eyebrow="内容创作 · 直播脚本"
      icon={Radio}
      title="把四十分钟的直播，拆成一段段能执行的话"
      description="按时间线编排暖场、讲解、演示与答疑，每段的讲解文案、互动提示与时长都可修改；右侧提词预览随输入实时更新。仅作离线稿纸，不会开播。"
      actions={actions}
      feedback={feedback}
      aside={aside}
      asideLabel="直播脚本条件栏与记忆引用"
    >
      <section className="content-studios-card content-studios-script-meta">
        <div className="content-studios-form-grid">
          <Input
            containerClassName="content-studios-field content-studios-field-wide"
            label="直播主题"
            className="content-studios-input"
            value={data.title}
            onChange={(event) => setData((previous) => ({ ...previous, title: event.target.value }))}
            placeholder="这场直播叫什么、主要讲什么"
          />
          <TextArea
            containerClassName="content-studios-field content-studios-field-wide"
            label="本场目标"
            className="content-studios-textarea"
            value={data.goal}
            onChange={(event) => setData((previous) => ({ ...previous, goal: event.target.value }))}
            rows={2}
            placeholder="观众看完要记住什么、愿意做什么"
          />
        </div>
      </section>

      <div className="content-studios-script-grid">
        <div className="content-studios-script-col">
          <div className="content-studios-col-head">
            <div>
              <span className="content-studios-kicker">直播流程稿纸</span>
              <h3>逐段编辑</h3>
            </div>
            <span className="content-studios-pill">{data.segments.length} 段 · {totalMinutes} 分钟</span>
          </div>

          <div className="content-studios-shot-list">
            {data.segments.map((segment, index) => {
              const beat = beats[index] ?? { index: index + 1, start: 0, end: 0, duration: 0 }
              const isActive = index === activeIndex
              return (
                <article
                  key={segment.id}
                  className={`content-studios-card content-studios-shot-card ${isActive ? 'is-active' : ''}`.trim()}
                  onFocusCapture={() => {
                    if (!isActive) setActive(index)
                  }}
                  onClick={() => {
                    if (!isActive) setActive(index)
                  }}
                >
                  <header className="content-studios-shot-head">
                    <Pressable
                      className="content-studios-shot-badge"
                      aria-label={`提词预览第 ${formatShotCode(index)} 段`}
                      aria-pressed={isActive}
                      onClick={(event) => {
                        event.stopPropagation()
                        previewSegment(index)
                      }}
                    >
                      第 {formatShotCode(index)} 段
                    </Pressable>
                    <span className="content-studios-shot-time">{formatTimecode(beat.start * 60)}–{formatTimecode(beat.end * 60)}</span>
                    <span className="content-studios-pill content-studios-pill-soft">{beat.duration} 分钟</span>
                  </header>

                  <div className="content-studios-form-grid">
                    <Input
                      containerClassName="content-studios-field"
                      label="段落名称"
                      className="content-studios-input"
                      value={segment.name}
                      onChange={(event) => patchSegment(segment.id, { name: event.target.value })}
                      placeholder="这一段要完成什么"
                    />
                    <div className="content-studios-field">
                      <label className="content-studios-field-label" htmlFor={`${idBase}-${segment.id}-minutes`}>
                        <span>时长</span><em>分钟</em>
                      </label>
                      <div className="content-studios-number-wrap">
                        <Input
                          id={`${idBase}-${segment.id}-minutes`}
                          className="content-studios-input content-studios-number-input"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={240}
                          step={1}
                          value={segment.minutes}
                          onChange={(event) => patchSegment(segment.id, { minutes: sanitizeDuration(Number(event.target.value), 240) })}
                        />
                        <span aria-hidden="true">分钟</span>
                      </div>
                      <small className="content-studios-field-hint">改时长会重排后续时段</small>
                    </div>
                    <TextArea
                      containerClassName="content-studios-field content-studios-field-wide"
                      label="画面 / 动作"
                      className="content-studios-textarea"
                      value={segment.visual}
                      onChange={(event) => patchSegment(segment.id, { visual: event.target.value })}
                      rows={2}
                      placeholder="主播在做什么、镜头给到什么、画面出现什么字"
                    />
                    <TextArea
                      containerClassName="content-studios-field content-studios-field-wide"
                      label="讲解文案"
                      className="content-studios-textarea"
                      value={segment.talk}
                      onChange={(event) => patchSegment(segment.id, { talk: event.target.value })}
                      rows={4}
                      hint="按口语写，短句优先；这里只作提词稿，不会自动播报。"
                      placeholder="主播这一段真正说出口的话"
                    />
                    <TextArea
                      containerClassName="content-studios-field content-studios-field-wide"
                      label="互动提示"
                      className="content-studios-textarea"
                      value={segment.interaction}
                      onChange={(event) => patchSegment(segment.id, { interaction: event.target.value })}
                      rows={2}
                      placeholder="让观众回复数字或二选一的问题；不连接真实评论区"
                    />
                  </div>
                </article>
              )
            })}
          </div>
        </div>

        <div className="content-studios-script-col content-studios-script-preview-col">
          <div className="content-studios-col-head">
            <div>
              <span className="content-studios-kicker">提词预览</span>
              <h3>第 {formatShotCode(activeIndex)} 段 / {formatShotCode(data.segments.length - 1)}</h3>
            </div>
            <div className="content-studios-preview-nav">
              <IconButton
                className="content-studios-icon-btn"
                label="上一段"
                icon={<ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />}
                disabled={activeIndex <= 0}
                onClick={() => previewSegment(activeIndex - 1)}
              />
              <IconButton
                className="content-studios-icon-btn"
                label="下一段"
                icon={<ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />}
                disabled={activeIndex >= data.segments.length - 1}
                onClick={() => previewSegment(activeIndex + 1)}
              />
            </div>
          </div>

          <div className="content-studios-prompter" data-size={prompterSize}>
            <div className="content-studios-prompter-head">
              <span>第 {formatShotCode(activeIndex)} 段 · {formatTimecode(activeBeat.start * 60)}–{formatTimecode(activeBeat.end * 60)}</span>
              <span>{activeSegment.name.trim() || '未命名段落'}</span>
            </div>
            <div className="content-studios-video-progress" aria-hidden="true">
              <span style={{ width: `${progress}%` }} />
            </div>
            <span className="content-studios-kicker"><Mic size={13} strokeWidth={1.75} aria-hidden="true" /> 提词 · 讲解文案</span>
            <p className="content-studios-prompter-talk">{activeSegment.talk.trim() || '讲解文案待补充'}</p>
            <div className="content-studios-prompter-interact">
              <span>互动提示</span>
              <p>{activeSegment.interaction.trim() || '互动提示待补充'}</p>
            </div>
          </div>

          <ol className="content-studios-rundown" aria-label="直播流程时间线">
            {data.segments.map((segment, index) => {
              const beat = beats[index] ?? { index: index + 1, start: 0, end: 0, duration: 0 }
              const isActive = index === activeIndex
              return (
                <li key={segment.id}>
                  <Pressable
                    className={isActive ? 'is-active' : ''}
                    aria-pressed={isActive}
                    onClick={() => previewSegment(index)}
                  >
                    <span>{formatTimecode(beat.start * 60)}–{formatTimecode(beat.end * 60)}</span>
                    <b>{segment.name.trim() || '未命名段落'}</b>
                    <em>{beat.duration} 分钟</em>
                  </Pressable>
                </li>
              )
            })}
          </ol>

          <div className="content-studios-preview-meta">
            <span><Radio size={13} strokeWidth={1.75} aria-hidden="true" /> {platform}</span>
            <span><Clock3 size={13} strokeWidth={1.75} aria-hidden="true" /> 总时长 {totalMinutes} 分钟</span>
            <span><Mic size={13} strokeWidth={1.75} aria-hidden="true" /> 字号 {PROMPTER_SIZES.find((item) => item.value === prompterSize)?.label}</span>
          </div>

          <ActionNote>这是直播提词与流程的稿纸预览：不会开播、不录音、不向观众推送互动提示，也不会创建真实直播间或商品链接。</ActionNote>
        </div>
      </div>
    </PageShell>
  )
}

export { VideoScriptStudio, LiveScriptStudio }
