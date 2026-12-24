import { useState, type CSSProperties, type ReactNode } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  FileText,
  Mic,
  Play,
  Sparkles,
  UserRound,
  Video,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  DIGITAL_HUMAN_BACKDROPS,
  DIGITAL_HUMAN_DEFAULT_SCRIPT,
  DIGITAL_HUMAN_LOOKS,
  DIGITAL_HUMAN_RATIOS,
  DIGITAL_HUMAN_STEPS,
  DIGITAL_HUMAN_VOICES,
  type DigitalHumanBackdropId,
  type DigitalHumanRatio,
} from './data.ts'
import {
  buildDigitalHumanChecklist,
  estimateVoiceSeconds,
  firstScriptLine,
  formatRate,
  formatVoiceDuration,
  rangePercent,
  voiceChars,
} from './model.ts'
import { DigitalAvatar } from './art.tsx'
import { CardHead, Field, GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'
import { Input, Pressable, Segmented, TextArea } from '../../../../shared/workbench-ui/client/ui.tsx'

const STEP_ICONS: Readonly<Record<string, ReactNode>> = {
  look: <UserRound size={15} aria-hidden="true" />,
  voice: <Mic size={15} aria-hidden="true" />,
  script: <FileText size={15} aria-hidden="true" />,
  check: <CheckCircle2 size={15} aria-hidden="true" />,
}

const RATE_MIN = 0.8
const RATE_MAX = 1.5

export function DigitalHumanPage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(props.notify)
  const [step, setStep] = useState(0)
  const [lookId, setLookId] = useState(DIGITAL_HUMAN_LOOKS[0].id)
  const [voiceId, setVoiceId] = useState(DIGITAL_HUMAN_VOICES[0].id)
  const [rate, setRate] = useState(1)
  const [script, setScript] = useState(DIGITAL_HUMAN_DEFAULT_SCRIPT)
  const [ratio, setRatio] = useState<DigitalHumanRatio>('portrait')
  const [backdropId, setBackdropId] = useState<DigitalHumanBackdropId>('morning')
  const [checked, setChecked] = useState(false)

  const currentStep = DIGITAL_HUMAN_STEPS[step] ?? DIGITAL_HUMAN_STEPS[0]
  const look = DIGITAL_HUMAN_LOOKS.find((item) => item.id === lookId) ?? DIGITAL_HUMAN_LOOKS[0]
  const voice = DIGITAL_HUMAN_VOICES.find((item) => item.id === voiceId) ?? DIGITAL_HUMAN_VOICES[0]
  const ratioInfo = DIGITAL_HUMAN_RATIOS.find((item) => item.id === ratio) ?? DIGITAL_HUMAN_RATIOS[0]
  const backdrop = DIGITAL_HUMAN_BACKDROPS.find((item) => item.id === backdropId) ?? DIGITAL_HUMAN_BACKDROPS[0]
  const chars = voiceChars(script)
  const duration = formatVoiceDuration(estimateVoiceSeconds(script, rate))
  const caption = firstScriptLine(script)
  const checklist = buildDigitalHumanChecklist({ lookId, voiceId, script, rate, checked })
  const okCount = checklist.filter((item) => item.state === 'ok').length

  const goStep = (next: number) => {
    const bounded = Math.max(0, Math.min(DIGITAL_HUMAN_STEPS.length - 1, next))
    const info = DIGITAL_HUMAN_STEPS[bounded]
    setStep(bounded)
    say(`已切换到第 ${bounded + 1} 步「${info.label}」：${info.hint}（仅页内步骤切换）。`, 'info')
  }

  const pickLook = (id: string, name: string) => {
    setLookId(id)
    setChecked(false)
    say(`示例数字形象已切换为「${name}」，右侧画面即时更新（SVG 自绘，不使用真人照片）。`, 'ok')
  }

  const pickVoice = (id: string, name: string) => {
    setVoiceId(id)
    setChecked(false)
    say(`示例配音已切换为「${name}」，仅作为页内标注，不合成或播放音频。`, 'ok')
  }

  const previewSpeech = () => {
    say(
      `UI 预览：不会播放真实数字人口播或合成视频；当前仅展示页内示例画面（${look.name} · ${voice.name} · 语速 ${formatRate(rate)} · ${ratioInfo.label}）。`,
      'info',
    )
  }

  const runCheck = () => {
    setChecked(true)
    say(
      `UI 预览：页内配置检查已标记完成（${chars} 字 · 约 ${duration}），未调用模型、未生成视频或音频。`,
      'ok',
    )
  }

  return (
    <PageFrame
      pageId="digital-human"
      label="数字人"
      tagline="分四步准备一段口播示例：选形象、配声音、写口播、查配置；右侧示例画面随选择即时变化，不合成真实视频。"
      appearance={props.appearance}
      status={status}
      actions={<span className="media-studios-count-pill">第 {step + 1} / {DIGITAL_HUMAN_STEPS.length} 步</span>}
    >
      <ol className="media-studios-dh-steps" aria-label="数字人口播制作步骤">
        {DIGITAL_HUMAN_STEPS.map((item, index) => (
          <li key={item.id}>
            <Pressable
              type="button"
              className={`media-studios-dh-step${index === step ? ' is-active' : ''}${index < step ? ' is-done' : ''}`}
              aria-current={index === step ? 'step' : undefined}
              data-media-studios-dh-step={item.id}
              onClick={() => goStep(index)}
            >
              <span className="media-studios-dh-step-num" aria-hidden="true">
                {index < step ? <CheckCircle2 size={16} /> : STEP_ICONS[item.id] ?? index + 1}
              </span>
              <span className="media-studios-dh-step-text">
                <b>{index + 1}. {item.label}</b>
                <small>{item.hint}</small>
              </span>
            </Pressable>
          </li>
        ))}
      </ol>

      <div className="media-studios-layout">
        <div className="media-studios-main">
          <section className="media-studios-card media-studios-dh-card">
            <CardHead
              icon={<Sparkles size={17} />}
              title={`${currentStep.badge} · ${currentStep.label}`}
              sub={currentStep.hint}
              extra={<span className="media-studios-tag media-studios-tag--accent">口播示例 · 未合成</span>}
            />

            <div className="media-studios-dh-panel" hidden={step !== 0} data-media-studios-dh-panel="look">
              <p className="media-studios-panel-lede">挑一个页内自绘的示例形象。形象只用于预览气质与构图，不使用真人照片、不做真人克隆。</p>
              <div className="media-studios-look-grid" role="group" aria-label="选择数字人示例形象">
                {DIGITAL_HUMAN_LOOKS.map((item) => {
                  const active = item.id === look.id
                  return (
                    <Pressable
                      key={item.id}
                      type="button"
                      className="media-studios-look-card"
                      aria-pressed={active}
                      data-media-studios-look={item.id}
                      onClick={() => pickLook(item.id, item.name)}
                    >
                      <span className={`media-studios-look-art media-studios-dh-backdrop--${item.palette}`} aria-hidden="true">
                        <DigitalAvatar look={item} />
                      </span>
                      <span className="media-studios-look-meta">
                        <b>{item.name}</b>
                        <small>{item.tag}</small>
                      </span>
                      <span className="media-studios-look-check" aria-hidden="true">
                        {active ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                      </span>
                    </Pressable>
                  )
                })}
              </div>
            </div>

            <div className="media-studios-dh-panel" hidden={step !== 1} data-media-studios-dh-panel="voice">
              <p className="media-studios-panel-lede">选择一个示例音色并调整语速；这些只改变右侧标注和预计时长，不合成、不播放真实音频。</p>
              <div className="media-studios-choice-grid" role="group" aria-label="选择数字人示例配音">
                {DIGITAL_HUMAN_VOICES.map((item) => {
                  const active = item.id === voice.id
                  return (
                    <Pressable
                      key={item.id}
                      type="button"
                      className="media-studios-choice-card"
                      aria-pressed={active}
                      data-media-studios-dh-voice={item.id}
                      onClick={() => pickVoice(item.id, item.name)}
                    >
                      <span className="media-studios-choice-ico" aria-hidden="true"><Mic size={15} /></span>
                      <span className="media-studios-choice-copy"><b>{item.name}</b><small>{item.tag}</small></span>
                      <span className="media-studios-choice-check" aria-hidden="true">{active ? <CheckCircle2 size={16} /> : <Circle size={16} />}</span>
                    </Pressable>
                  )
                })}
              </div>
              <label className="media-studios-range-row media-studios-range-row--wide" htmlFor="media-studios-dh-rate">
                <span>语速</span>
                <Input
                  id="media-studios-dh-rate"
                  type="range"
                  className="media-studios-range-shell"
                  min={RATE_MIN}
                  max={RATE_MAX}
                  step="0.1"
                  value={rate}
                  aria-label="数字人示例语速"
                  style={{ '--p': `${rangePercent(rate, RATE_MIN, RATE_MAX)}%` } as CSSProperties}
                  onChange={(event) => {
                    setRate(Number(event.target.value))
                    setChecked(false)
                  }}
                  onPointerUp={() => say(`数字人示例语速已调整为 ${formatRate(rate)}，预计时长随之更新（仅页内参数，不合成音频）。`, 'info')}
                  onKeyUp={() => say(`数字人示例语速已调整为 ${formatRate(rate)}，预计时长随之更新（仅页内参数，不合成音频）。`, 'info')}
                />
                <output htmlFor="media-studios-dh-rate" data-media-studios-dh-rate-value>{formatRate(rate)}</output>
              </label>
              <p className="media-studios-panel-meta">预计口播时长：约 {duration}（按 {formatRate(rate)} 语速与当前文稿估算，仅供预览）</p>
            </div>

            <div className="media-studios-dh-panel" hidden={step !== 2} data-media-studios-dh-panel="script">
              <p className="media-studios-panel-lede">写下这段示例口播，再选择画面比例与背景色调；右侧预览会即时使用第一句作为字幕。</p>
              <Field label="口播文稿" hint={`${chars} / 160 字 · 约 ${duration}`}>
                <TextArea
                  className="media-studios-textarea-shell"
                  textareaClassName="media-studios-textarea"
                  rows={5}
                  value={script}
                  maxLength={160}
                  aria-label="数字人口播文稿"
                  onChange={(event) => {
                    setScript(event.target.value)
                    setChecked(false)
                  }}
                />
              </Field>
              <Field label="画面比例" hint={ratioInfo.hint}>
                <Segmented
                  ariaLabel="数字人画面比例"
                  className="media-studios-seg"
                  value={ratio}
                  options={DIGITAL_HUMAN_RATIOS.map((item) => ({
                    value: item.id,
                    label: item.label,
                    data: { 'data-media-studios-seg': item.id },
                  }))}
                  onChange={(value) => {
                    setRatio(value)
                    setChecked(false)
                    const info = DIGITAL_HUMAN_RATIOS.find((item) => item.id === value)
                    say(`示例画面比例已切换为「${info?.label}」，右侧预览即时缩放（仅页内样式）。`, 'info')
                  }}
                />
              </Field>
              <Field label="背景色调" hint="页内渐变示意">
                <div className="media-studios-chip-row" role="group" aria-label="数字人背景色调">
                  {DIGITAL_HUMAN_BACKDROPS.map((item) => (
                    <Pressable
                      key={item.id}
                      type="button"
                      className="media-studios-chip"
                      aria-pressed={backdrop.id === item.id}
                      data-media-studios-dh-backdrop={item.id}
                      onClick={() => {
                        setBackdropId(item.id)
                        setChecked(false)
                        say(`示例背景已切换为「${item.label}」（仅页内渐变，不生成或替换视频背景）。`, 'info')
                      }}
                    >
                      {item.label}
                    </Pressable>
                  ))}
                </div>
              </Field>
            </div>

            <div className="media-studios-dh-panel" hidden={step !== 3} data-media-studios-dh-panel="check">
              <p className="media-studios-panel-lede">核对本页配置。检查只读取页内状态，不调用口型模型、不合成视频；文稿与参数直到最后都还可以回到前面调整。</p>
              <ul className="media-studios-dh-checks" data-media-studios-dh-checks="true">
                {checklist.map((item) => (
                  <li key={item.id} className={`media-studios-dh-check is-${item.state}`} data-media-studios-dh-check={item.id}>
                    <span className="media-studios-dh-check-ico" aria-hidden="true">
                      {item.state === 'ok' ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                    </span>
                    <span className="media-studios-dh-check-copy"><b>{item.label}</b><small>{item.detail}</small></span>
                    <em>{item.state === 'ok' ? '通过（示例）' : item.state === 'attention' ? '需补全' : '待预览'}</em>
                  </li>
                ))}
              </ul>
              <div className="media-studios-detail-actions">
                <Pressable type="button" className="media-studios-ghost-btn" onClick={runCheck}>
                  <CheckCircle2 size={15} aria-hidden="true" /> 运行页内检查（仅提示）
                </Pressable>
                <span className="media-studios-panel-meta">已完成 {okCount} / {checklist.length} 项页内检查</span>
              </div>
            </div>

            <div className="media-studios-step-foot">
              <Pressable type="button" className="media-studios-ghost-btn" disabled={step === 0} onClick={() => goStep(step - 1)}>
                <ChevronLeft size={15} aria-hidden="true" /> 上一步
              </Pressable>
              {step < DIGITAL_HUMAN_STEPS.length - 1 ? (
                <Pressable type="button" className="media-studios-primary" onClick={() => goStep(step + 1)}>
                  下一步 <ChevronRight size={15} aria-hidden="true" />
                </Pressable>
              ) : (
                <Pressable type="button" className="media-studios-primary" onClick={previewSpeech}>
                  <Play size={14} aria-hidden="true" /> 预览合成（仅提示）
                </Pressable>
              )}
            </div>
            <GuardNote>形象、配音、文稿与口型检查全部是离线 UI 示例，不调用模型、不生成视频或音频。</GuardNote>
          </section>
        </div>

        <aside className="media-studios-aside" aria-label="数字人示例画面预览">
          <section className="media-studios-card media-studios-card--soft media-studios-dh-preview-card">
            <CardHead
              icon={<Video size={17} />}
              title="示例画面预览"
              sub="页内 SVG 自绘 · 未合成"
              extra={<span className="media-studios-tag">实时联动</span>}
            />
            <div className="media-studios-dh-stage-wrap">
              <div
                className={`media-studios-dh-stage media-studios-dh-backdrop--${backdrop.palette} media-studios-dh-ratio--${ratio}`}
                data-media-studios-dh-ratio={ratio}
                data-media-studios-dh-backdrop={backdrop.id}
                role="img"
                aria-label={`数字人口播示例画面：${look.name}，${backdrop.label}背景，${ratioInfo.label}。未合成视频。`}
              >
                <span className="media-studios-dh-stage-deco" aria-hidden="true"><i /><i /></span>
                <DigitalAvatar look={look} />
                <span className="media-studios-dh-stage-tag">示例画面 · 未合成</span>
                <Pressable type="button" className="media-studios-dh-preview-btn" onClick={previewSpeech}>
                  <Play size={12} aria-hidden="true" /> 预览口播（仅提示）
                </Pressable>
                <div className="media-studios-dh-caption">
                  <b>{caption || '（尚未填写口播稿）'}</b>
                  <small>字幕示例 · 第 1 句</small>
                </div>
              </div>
            </div>
            <dl className="media-studios-dh-facts">
              <div><dt>数字形象</dt><dd>{look.name}</dd></div>
              <div><dt>示例配音</dt><dd>{voice.name} · {formatRate(rate)}</dd></div>
              <div><dt>口播文稿</dt><dd>{chars} 字 · 约 {duration}</dd></div>
              <div><dt>画面设置</dt><dd>{ratioInfo.label} · {backdrop.label}</dd></div>
            </dl>
            <GuardNote>示例角色由 SVG 自绘，不生成真人视频；所有更改仅保存在当前页。</GuardNote>
          </section>
        </aside>
      </div>
    </PageFrame>
  )
}
