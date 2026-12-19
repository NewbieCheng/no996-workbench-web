import { useState, type CSSProperties } from 'react'
import {
  AudioLines,
  Check,
  Eraser,
  FileText,
  Info,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  VOICE_ADVANCED_OPTIONS,
  VOICE_DEFAULT_SETTINGS,
  VOICE_MODES,
  VOICE_OPTIONS,
  VOICE_RANGES,
  VOICE_SAMPLE_TEXT,
  VOICE_TONES,
  type VoiceAdvancedId,
  type VoiceMode,
  type VoiceOption,
} from './data.ts'
import {
  estimateVoiceSeconds,
  formatRate,
  formatVoiceDuration,
  indentFirstLines,
  rangePercent,
  tidyBlankLines,
  toggleFlag,
  voiceById,
  voiceChars,
} from './model.ts'
import { GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'

function initialAdvanced(): Record<string, boolean> {
  return { autoSplit: true, stress: false, pause: false }
}

export function VoicePage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(
    props.notify,
    '配音工坊为离线样例：左侧稿纸编辑、右侧音色与参数切换只在本页生效；试听只提示，不调用语音合成。',
  )
  const [picked, setPicked] = useState(false)
  const [mode, setMode] = useState<VoiceMode>(VOICE_DEFAULT_SETTINGS.mode)
  const [voiceId, setVoiceId] = useState(VOICE_DEFAULT_SETTINGS.voiceId)
  const [tone, setTone] = useState(VOICE_DEFAULT_SETTINGS.tone)
  const [rate, setRate] = useState(VOICE_DEFAULT_SETTINGS.rate)
  const [volume, setVolume] = useState(VOICE_DEFAULT_SETTINGS.volume)
  const [pitch, setPitch] = useState(VOICE_DEFAULT_SETTINGS.pitch)
  const [advanced, setAdvanced] = useState<Record<string, boolean>>(initialAdvanced)
  const [tried, setTried] = useState(false)

  /* 首次且草稿为空时展示示例文稿；一旦输入就与共享草稿保持一致，清空后不会回弹。 */
  const text = picked ? props.draft : (props.draft || VOICE_SAMPLE_TEXT)
  const voice = voiceById(voiceId)
  const chars = voiceChars(text)
  const seconds = estimateVoiceSeconds(text, rate)
  const duration = formatVoiceDuration(seconds)

  const rateP = rangePercent(rate, VOICE_RANGES.rate.min, VOICE_RANGES.rate.max)
  const volumeP = rangePercent(volume, VOICE_RANGES.volume.min, VOICE_RANGES.volume.max)
  const pitchP = rangePercent(pitch, VOICE_RANGES.pitch.min, VOICE_RANGES.pitch.max)

  const onText = (value: string) => {
    setPicked(true)
    props.setDraft(value)
  }

  const applyText = (next: string, message: string) => {
    setPicked(true)
    props.setDraft(next)
    say(message, 'ok')
  }

  const resetText = () => {
    applyText(VOICE_SAMPLE_TEXT, '已恢复为示例文稿（仅替换当前共享草稿，不会合成音频）。')
  }

  const resetAll = () => {
    setMode(VOICE_DEFAULT_SETTINGS.mode)
    setVoiceId(VOICE_DEFAULT_SETTINGS.voiceId)
    setTone(VOICE_DEFAULT_SETTINGS.tone)
    setRate(VOICE_DEFAULT_SETTINGS.rate)
    setVolume(VOICE_DEFAULT_SETTINGS.volume)
    setPitch(VOICE_DEFAULT_SETTINGS.pitch)
    setAdvanced(initialAdvanced())
    setTried(false)
    setPicked(true)
    props.setDraft(VOICE_SAMPLE_TEXT)
    say('已恢复示例文稿与默认配音设置（仅当前页与共享草稿，不合成音频）。', 'ok')
  }

  const pickMode = (next: VoiceMode) => {
    setMode(next)
    say(
      next === 'advanced'
        ? '已切换到高级配音：拆段、重音与停顿选项仅在页内展示，不会处理真实音频。'
        : '已切换到初级配音：整篇直出为示例说明，不会合成真实语音。',
      'info',
    )
  }

  const pickVoice = (next: VoiceOption) => {
    setVoiceId(next.id)
    say(`已选择示例音色「${next.name}」，左侧预计时长与音色标注即时更新（仅页内参数）。`, 'ok')
  }

  const pickTone = (next: string) => {
    setTone(next)
    say(`语气已切换为「${next}」（仅页内示例，不调整真实合成音色）。`, 'info')
  }

  const toggleAdvanced = (id: VoiceAdvancedId, label: string) => {
    const next = !advanced[id]
    setAdvanced((previous) => toggleFlag(previous, id))
    say(`高级选项「${label}」已${next ? '开启' : '关闭'}；仅页内示意，不会处理真实音频。`, 'info')
  }

  const previewVoice = (next: VoiceOption) => {
    say(`UI 预览：试听「${next.name}」仅作提示，不会播放真实音频或调用语音合成。`, 'info')
  }

  const startVoice = () => {
    setTried(true)
    say(
      `UI 预览：已记录试听意图（${voice.name} · ${tone} · 语速 ${formatRate(rate)} · 预计 ${duration}），不会调用真实语音合成、不会播放音频或产生费用。`,
      'ok',
    )
  }

  const confirmRange = (label: string, valueText: string) => {
    say(`${label}已调整为 ${valueText}，预计时长与参数显示即时更新（仅页内参数，不合成音频）。`, 'info')
  }

  return (
    <PageFrame
      pageId="voice"
      label="配音工坊"
      tagline="左侧横线稿纸直接编辑共享草稿，右侧选择音色、语气与参数；所有数值真实联动，但试听与配音只给提示。"
      appearance={props.appearance}
      status={status}
      actions={
        <div className="ui06-top-tools">
          <div className="ui06-tabs" role="group" aria-label="配音工坊视图（示例）">
            <button type="button" className="ui06-tab" aria-pressed={true} onClick={() => say('当前已在「创作」视图，稿纸与参数都在本页。', 'info')}>创作</button>
            <button type="button" className="ui06-tab" aria-pressed={false} onClick={() => say('UI 预览：历史记录为另一视图（4 条示例），本页不读取真实历史。', 'info')}>
              历史 <span className="ui06-count">4</span>
            </button>
            <button type="button" className="ui06-tab" aria-pressed={false} onClick={() => say('UI 预览：音色管理为另一视图（示例），本页仅提供 5 个示例音色选择。', 'info')}>音色管理</button>
          </div>
          <button type="button" className="ui06-ghost-btn" onClick={resetAll}>
            <RefreshCw size={14} aria-hidden="true" /> 恢复示例
          </button>
        </div>
      }
    >
      <div className="ui06-voice-grid">
        <section className="ui06-paper-card" aria-label="文稿编辑器">
          <div className="ui06-paper-head">
            <div className="ui06-card-head-main">
              <span className="ui06-card-ico" aria-hidden="true"><FileText size={17} /></span>
              <div>
                <h2>文稿编辑器</h2>
                <p>横线稿纸 · 与共享草稿同步</p>
              </div>
            </div>
            <div className="ui06-paper-tools">
              <span className="ui06-soft-pill"><Info size={12} aria-hidden="true" /> 仅页内输入</span>
              <button type="button" className="ui06-mini-btn" title="给每段首行加两个全角空格" onClick={() => applyText(indentFirstLines(text), '已为每段添加首行缩进（仅当前共享草稿）。')}>
                首行缩进
              </button>
              <button type="button" className="ui06-mini-btn" title="合并多余空行并去掉行尾空白" onClick={() => applyText(tidyBlankLines(text), '已整理空行与行尾空白（仅当前共享草稿）。')}>
                <Eraser size={12} aria-hidden="true" /> 整理空行
              </button>
              <button type="button" className="ui06-mini-btn" title="恢复示例文稿" onClick={resetText}>
                <RefreshCw size={12} aria-hidden="true" /> 示例
              </button>
            </div>
          </div>

          <div className="ui06-paper-wrap">
            <div className="ui06-paper">
              <textarea
                id="ui06-voice-text"
                className="ui06-paper-input"
                value={text}
                spellCheck={false}
                aria-label="配音文稿（可编辑，与共享草稿同步）"
                placeholder="把想说的写在这里，换行即可分段…"
                onChange={(event) => onText(event.target.value)}
              />
            </div>
          </div>

          <div className="ui06-paper-stats">
            <span data-ui06-voice-chars>{chars} 字</span>
            <span className="ui06-dot" aria-hidden="true" />
            <span>约 {duration}</span>
            <span className="ui06-dot" aria-hidden="true" />
            <span>示例音色：<b>{voice.name}</b></span>
          </div>

          <div
            className={`ui06-voice-result${tried ? ' is-hinted' : ''}`}
            role="status"
            aria-live="polite"
            data-ui06-voice-result={tried ? 'hinted' : 'idle'}
          >
            {tried ? (
              <>
                <button type="button" className="ui06-result-play" aria-label="试听仅提示，不会播放音频" onClick={startVoice}>
                  <Play size={13} aria-hidden="true" />
                </button>
                <span className="ui06-result-copy">
                  <b>试听提示 · 未合成</b>
                  <small>{voice.name} · {tone} · 约 {duration}（仅页内估算，未调用语音合成）</small>
                </span>
                <span className="ui06-wave" aria-hidden="true">
                  {Array.from({ length: 12 }, (_, index) => <i key={index} />)}
                </span>
              </>
            ) : (
              <>
                <AudioLines size={16} aria-hidden="true" />
                <span>试听只提示：点击右侧「开始配音」或音色旁按钮不会合成或播放真实音频。</span>
              </>
            )}
          </div>
        </section>

        <aside className="ui06-voice-panel" aria-label="音色与参数">
          <div className="ui06-mode-switch" role="group" aria-label="配音模式">
            {VOICE_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="ui06-mode-btn"
                aria-pressed={mode === item.id}
                data-ui06-voice-mode={item.id}
                onClick={() => pickMode(item.id)}
              >
                <b>{item.name}</b>
                <small>{item.desc}</small>
              </button>
            ))}
          </div>

          <div className="ui06-voice-panel-body">
            <div className="ui06-sec-head">
              <b>音色选择</b>
              <small>5 个示例音色 · 试听只提示</small>
              <span className="ui06-tag">离线</span>
            </div>
            <div className="ui06-voice-list" role="group" aria-label="示例音色列表">
              {VOICE_OPTIONS.map((item) => {
                const active = item.id === voiceId
                return (
                  <div key={item.id} className={`ui06-voice-row${active ? ' is-active' : ''}`}>
                    <button
                      type="button"
                      className="ui06-voice-main"
                      aria-pressed={active}
                      title={`选择 ${item.name}`}
                      data-ui06-voice={item.id}
                      onClick={() => pickVoice(item)}
                    >
                      <span className="ui06-voice-ico" aria-hidden="true"><AudioLines size={15} /></span>
                      <span className="ui06-voice-txt">
                        <b>{item.name}</b>
                        <small>{item.tag}</small>
                      </span>
                      <span className="ui06-voice-check" aria-hidden="true">{active ? <Check size={12} /> : null}</span>
                    </button>
                    <button
                      type="button"
                      className="ui06-voice-play"
                      aria-label={`试听 ${item.name}（仅提示，不播放音频）`}
                      title="试听仅提示"
                      onClick={() => previewVoice(item)}
                    >
                      <Play size={12} aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
            </div>

            {mode === 'advanced' ? (
              <div className="ui06-adv-box" data-ui06-voice-advanced="true">
                <div className="ui06-sec-head">
                  <b>高级设置</b>
                  <small>分段与重音 · 页内示意</small>
                </div>
                <div className="ui06-chip-row" role="group" aria-label="高级配音选项">
                  {VOICE_ADVANCED_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className="ui06-chip"
                      aria-pressed={Boolean(advanced[option.id])}
                      onClick={() => toggleAdvanced(option.id, option.label)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="ui06-sec-head">
              <b>语气与参数</b>
              <small>当前语气：{tone}</small>
            </div>
            <div className="ui06-tone-row" role="group" aria-label="语气底色">
              {VOICE_TONES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="ui06-tone-btn"
                  aria-pressed={tone === item}
                  data-ui06-tone={item}
                  onClick={() => pickTone(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <label className="ui06-range-row" htmlFor="ui06-voice-rate">
              <span>语速</span>
              <input
                id="ui06-voice-rate"
                type="range"
                min={VOICE_RANGES.rate.min}
                max={VOICE_RANGES.rate.max}
                step={VOICE_RANGES.rate.step}
                value={rate}
                aria-label="语速"
                style={{ '--p': `${rateP}%` } as CSSProperties}
                onChange={(event) => setRate(Number(event.target.value))}
                onPointerUp={() => confirmRange('语速', formatRate(rate))}
                onKeyUp={() => confirmRange('语速', formatRate(rate))}
              />
              <output htmlFor="ui06-voice-rate" data-ui06-rate-value>{formatRate(rate)}</output>
            </label>
            <label className="ui06-range-row" htmlFor="ui06-voice-volume">
              <span>音量</span>
              <input
                id="ui06-voice-volume"
                type="range"
                min={VOICE_RANGES.volume.min}
                max={VOICE_RANGES.volume.max}
                step={VOICE_RANGES.volume.step}
                value={volume}
                aria-label="音量"
                style={{ '--p': `${volumeP}%` } as CSSProperties}
                onChange={(event) => setVolume(Number(event.target.value))}
                onPointerUp={() => confirmRange('音量', `${Math.round(volume)}`)}
                onKeyUp={() => confirmRange('音量', `${Math.round(volume)}`)}
              />
              <output htmlFor="ui06-voice-volume" data-ui06-volume-value>{Math.round(volume)}</output>
            </label>
            <label className="ui06-range-row" htmlFor="ui06-voice-pitch">
              <span>音调</span>
              <input
                id="ui06-voice-pitch"
                type="range"
                min={VOICE_RANGES.pitch.min}
                max={VOICE_RANGES.pitch.max}
                step={VOICE_RANGES.pitch.step}
                value={pitch}
                aria-label="音调"
                style={{ '--p': `${pitchP}%` } as CSSProperties}
                onChange={(event) => setPitch(Number(event.target.value))}
                onPointerUp={() => confirmRange('音调', formatRate(pitch))}
                onKeyUp={() => confirmRange('音调', formatRate(pitch))}
              />
              <output htmlFor="ui06-voice-pitch" data-ui06-pitch-value>{formatRate(pitch)}</output>
            </label>

            <div className="ui06-voice-tip">
              <Sparkles size={15} aria-hidden="true" />
              <div>
                <b>让声音更有画面感</b>
                <small>短句加一点停顿会更自然；品牌名、规格与数字请逐字核对。预计时长按当前语速估算，仅供预览。</small>
              </div>
            </div>
          </div>

          <div className="ui06-voice-panel-foot">
            <div className="ui06-est-row">
              <span>预计时长</span>
              <b>约 {duration}</b>
              <span className="ui06-dot" aria-hidden="true" />
              <span>示例音色：<b>{voice.name}</b></span>
            </div>
            <button type="button" className="ui06-primary ui06-btn-block" onClick={startVoice}>
              <Sparkles size={15} aria-hidden="true" /> 开始配音（仅提示）
            </button>
            <p className="ui06-panel-note">
              <ShieldCheck size={13} aria-hidden="true" /> UI 预览，不会调用真实语音合成、播放音频或产生费用
            </p>
          </div>
        </aside>
      </div>
      <GuardNote>稿纸、音色与滑块都会真实改变页内状态与预计时长；这不是真实试听，也不会生成音频文件。品牌名与规格请以人工确认版本为准。</GuardNote>
    </PageFrame>
  )
}
