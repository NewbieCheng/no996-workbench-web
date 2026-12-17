import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  AlignLeft,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eraser,
  FileText,
  History,
  LoaderCircle,
  Mic,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  X,
} from 'lucide-react'
import {
  ADVANCED_DEMO_TEXT,
  CLONE_NAME_SUGGESTIONS,
  CLONE_SAMPLE_LABEL,
  CLONE_STATUS_META,
  DEFAULT_TONE,
  DEMO_VOICE_ID,
  MAX_VOICES_PER_USER,
  TONE_PRESETS,
  TONE_PRESET_CUSTOM,
  TTS_DEMO_TEXT,
  TTS_INPUT_MAX,
  TTS_INSTRUCTION_MAX_LEN,
  TTS_PITCH,
  TTS_RATE,
  TTS_VOLUME,
  VOICE_ADVANCED_DOC_MAX,
  VOICE_DUB_MODES,
  VOICE_FIXTURE_NOTE,
  VOICE_INSTRUCTION_PRESETS,
  VOICE_LAYOUT_OPTIONS,
  VOICE_PREVIEW_TEXT,
  VOICE_VIEW_TABS,
  VOICE_WAVE_BARS,
  advancedHeaderFor,
  advancedStepStates,
  buildAdvancedHistoryItem,
  buildAdvancedPlan,
  buildDirectHistoryItem,
  cloneStatusLabel,
  cloneVoiceCount,
  createInitialHistory,
  createInitialVoices,
  findVoiceLabel,
  formatMmSs,
  historyKindLabel,
  historyMetaLine,
  historyStatusLabel,
  indentManuscript,
  instructionPillLabel,
  isInstructionOverLimit,
  isVoiceSelectable,
  manuscriptCountLabel,
  planDuration,
  rangePercent,
  removeBlankLines,
  sanitizeManuscript,
  selectableVoices,
  toneInstruction,
} from './model.ts'
import type {
  AdvancedPhase,
  AdvancedSegment,
  VoiceDubMode,
  VoiceHistoryItem,
  VoiceLayout,
  VoiceOption,
  VoiceParams,
  VoiceTonePreset,
  VoiceView,
} from './model.ts'
import './voice-reference.css'

type NoticeTone = 'info' | 'ok' | 'warn'
type NoticeState = { text: string; tone: NoticeTone }
type ModalState =
  | { kind: 'clone' }
  | { kind: 'rename'; voiceId: string }
  | { kind: 'delete'; voiceId: string }
  | null

export type VoiceReferencePageProps = {
  onNotice?: (message: string) => void
}

function rangeStyle(value: number, min: number, max: number): CSSProperties {
  return { '--vr-progress': `${rangePercent(value, min, max)}%` } as CSSProperties
}

export default function VoiceReferencePage({ onNotice }: VoiceReferencePageProps = {}) {
  const [view, setView] = useState<VoiceView>('work')
  const [dubMode, setDubMode] = useState<VoiceDubMode>('direct')
  const [voices, setVoices] = useState<VoiceOption[]>(() => createInitialVoices())
  const [selectedVoiceId, setSelectedVoiceId] = useState(DEMO_VOICE_ID)
  const [text, setText] = useState(TTS_DEMO_TEXT)
  const [advancedText, setAdvancedText] = useState(ADVANCED_DEMO_TEXT)
  const [undoStack, setUndoStack] = useState<string[]>([])
  const [tone, setTone] = useState<VoiceTonePreset>(DEFAULT_TONE)
  const [params, setParams] = useState<VoiceParams>({
    rate: TTS_RATE.default,
    volume: TTS_VOLUME.default,
    pitch: TTS_PITCH.default,
    instruction: '',
  })
  const [settingsCollapsed, setSettingsCollapsed] = useState(false)
  const [skipConfirm, setSkipConfirm] = useState(false)
  const [history, setHistory] = useState<VoiceHistoryItem[]>(() => createInitialHistory())
  const [historyLayout, setHistoryLayout] = useState<VoiceLayout>('cards')
  const [directBusy, setDirectBusy] = useState(false)
  const [lastResult, setLastResult] = useState<VoiceHistoryItem | null>(null)
  const [lastResultPlaying, setLastResultPlaying] = useState(false)
  const [historyPlayingId, setHistoryPlayingId] = useState<string | null>(null)
  const [previewVoiceId, setPreviewVoiceId] = useState<string | null>(null)
  const [refreshingVoices, setRefreshingVoices] = useState(false)
  const [advancedPhase, setAdvancedPhase] = useState<AdvancedPhase>('input')
  const [advancedPlan, setAdvancedPlan] = useState<AdvancedSegment[]>([])
  const [advancedResult, setAdvancedResult] = useState<VoiceHistoryItem | null>(null)
  const [playingSegmentId, setPlayingSegmentId] = useState<string | null>(null)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [modal, setModal] = useState<ModalState>(null)
  const [cloneStep, setCloneStep] = useState<0 | 1>(0)
  const [cloneSampleSelected, setCloneSampleSelected] = useState(false)
  const [cloneAuthorized, setCloneAuthorized] = useState(false)
  const [cloneName, setCloneName] = useState('')
  const [renameInput, setRenameInput] = useState('')

  const timersRef = useRef<number[]>([])
  const previewRunRef = useRef(0)
  const directRunRef = useRef(0)
  const advancedRunRef = useRef(0)
  const historyPlayRunRef = useRef(0)
  const segmentPlayRunRef = useRef(0)
  const historySeqRef = useRef(0)
  const cloneSeqRef = useRef(0)

  const schedule = (callback: () => void, delay: number) => {
    const timerId = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((id) => id !== timerId)
      callback()
    }, delay)
    timersRef.current.push(timerId)
  }

  useEffect(
    () => () => {
      for (const timerId of timersRef.current) window.clearTimeout(timerId)
      timersRef.current = []
    },
    [],
  )

  useEffect(() => {
    if (!modal) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModal(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modal])

  const notify = (nextText: string, toneValue: NoticeTone = 'info') => {
    setNotice({ text: nextText, tone: toneValue })
    onNotice?.(nextText)
  }

  /* ------------------------------ 文稿与参数 ------------------------------ */

  const activeText = dubMode === 'advanced' ? advancedText : text
  const activeMaxChars = dubMode === 'advanced' ? VOICE_ADVANCED_DOC_MAX : TTS_INPUT_MAX

  const updateManuscript = (nextText: string, recordUndo = true) => {
    if (nextText === activeText) return
    if (recordUndo) setUndoStack((previous) => [...previous.slice(-19), activeText])
    if (dubMode === 'advanced') setAdvancedText(nextText)
    else setText(nextText)
  }

  const runManuscriptTool = (tool: 'fillSample' | 'upload' | 'indent' | 'removeBlank' | 'stripMarkdown' | 'undo' | 'clear') => {
    if (tool === 'fillSample') {
      updateManuscript(dubMode === 'advanced' ? ADVANCED_DEMO_TEXT : TTS_DEMO_TEXT)
      notify('UI 预览：已填入本地示例文稿。', 'info')
      return
    }
    if (tool === 'upload') {
      notify('UI 预览：文稿上传未连接，不会读取本机文件。', 'info')
      return
    }
    if (tool === 'undo') {
      const previousText = undoStack[undoStack.length - 1]
      if (previousText === undefined) return
      setUndoStack((stack) => stack.slice(0, -1))
      if (dubMode === 'advanced') setAdvancedText(previousText)
      else setText(previousText)
      notify('UI 预览：已撤销上一步文稿编辑。', 'info')
      return
    }
    if (tool === 'clear') {
      if (!activeText) return
      updateManuscript('')
      notify('UI 预览：已清空当前文稿。', 'info')
      return
    }
    if (!activeText.trim()) {
      notify('当前文稿为空，请先输入或填入示例。', 'warn')
      return
    }
    if (tool === 'indent') updateManuscript(indentManuscript(activeText))
    if (tool === 'removeBlank') updateManuscript(removeBlankLines(activeText))
    if (tool === 'stripMarkdown') updateManuscript(sanitizeManuscript(activeText))
    notify(`UI 预览：已对当前文稿执行「${tool === 'indent' ? '自动缩进' : tool === 'removeBlank' ? '去除空行' : '清理格式符号'}」。`, 'info')
  }

  const handleToneChange = (nextTone: VoiceTonePreset) => {
    setTone(nextTone)
    if (nextTone === TONE_PRESET_CUSTOM) return
    setParams((previous) => ({ ...previous, instruction: toneInstruction(nextTone) }))
    notify(`UI 预览：已切换语气底色为「${nextTone}」。`, 'info')
  }

  const handleCustomInstruction = (nextInstruction: string) => {
    setTone(TONE_PRESET_CUSTOM)
    setParams((previous) => ({ ...previous, instruction: nextInstruction }))
  }

  const setParam = (patch: Partial<VoiceParams>) => setParams((previous) => ({ ...previous, ...patch }))

  /* ------------------------------ 音色试听 / 选择 ------------------------------ */

  const handleSelectVoice = (voiceId: string) => {
    if (!isVoiceSelectable(voices, voiceId)) {
      notify('当前音色尚不可用，请换一个或等待审核通过。', 'warn')
      return
    }
    if (voiceId === selectedVoiceId) return
    setSelectedVoiceId(voiceId)
    notify(`UI 预览：已切换音色为「${findVoiceLabel(voices, voiceId)}」。`, 'info')
  }

  const handlePreview = (voiceId?: string) => {
    const targetId = voiceId ?? selectedVoiceId
    if (!isVoiceSelectable(voices, targetId)) {
      notify('当前音色尚不可用，请换一个或等待审核通过。', 'warn')
      return
    }
    if (previewVoiceId === targetId) {
      previewRunRef.current += 1
      setPreviewVoiceId(null)
      return
    }
    const run = (previewRunRef.current += 1)
    setPreviewVoiceId(targetId)
    notify(`UI 预览：正在模拟试听「${findVoiceLabel(voices, targetId)}」，不会播放真实音频。`, 'info')
    schedule(() => {
      if (previewRunRef.current !== run) return
      setPreviewVoiceId(null)
      notify(`UI 预览：已完成「${findVoiceLabel(voices, targetId)}」示例试听（未播放真实音频）。`, 'ok')
    }, 1100)
  }

  /* ------------------------------ 直配生成 ------------------------------ */

  const handleGenerate = () => {
    if (directBusy) return
    const speechText = sanitizeManuscript(text).trim()
    if (!speechText) {
      notify('文稿为空或仅含格式符号，请输入可朗读的正文。', 'warn')
      return
    }
    if (!isVoiceSelectable(voices, selectedVoiceId)) {
      notify('当前音色尚不可用，请换一个或等待审核通过。', 'warn')
      return
    }
    if (speechText !== text) setText(speechText)
    setDirectBusy(true)
    setLastResultPlaying(false)
    notify('UI 预览：正在模拟初级配音，不会调用真实语音合成。', 'info')
    const run = (directRunRef.current += 1)
    schedule(() => {
      if (directRunRef.current !== run) return
      const voiceLabel = findVoiceLabel(voices, selectedVoiceId) || '未命名音色'
      historySeqRef.current += 1
      const item = buildDirectHistoryItem({
        id: `history-local-${historySeqRef.current}`,
        text: speechText,
        voiceId: selectedVoiceId,
        voiceLabel,
        tone,
        params,
        createdAt: '刚刚',
      })
      setHistory((previous) => [item, ...previous])
      setLastResult(item)
      setDirectBusy(false)
      notify(`UI 预览：已生成一条示例配音（${formatMmSs(item.durationSeconds)}）并加入历史；未调用真实合成、未写入音频文件。`, 'ok')
    }, 650)
  }

  const toggleLastResultPlay = () => {
    if (!lastResult) return
    setLastResultPlaying((playing) => !playing)
    notify(lastResultPlaying ? 'UI 预览：已停止模拟试听。' : 'UI 预览：正在模拟试听最近结果，不会播放真实音频。', 'info')
  }

  /* ------------------------------ 高阶配音 ------------------------------ */

  const beginAdvancedSynth = (plan: AdvancedSegment[], run: number) => {
    setAdvancedPhase('synthesizing')
    notify('UI 预览：正在模拟逐段配音，不会调用真实语音合成。', 'info')
    schedule(() => {
      if (advancedRunRef.current !== run) return
      const voiceLabel = findVoiceLabel(voices, selectedVoiceId) || '未命名音色'
      historySeqRef.current += 1
      const item = buildAdvancedHistoryItem({
        id: `history-advanced-local-${historySeqRef.current}`,
        text: advancedText,
        voiceId: selectedVoiceId,
        voiceLabel,
        params,
        segments: plan,
        createdAt: '刚刚',
      })
      setHistory((previous) => [item, ...previous])
      setAdvancedResult(item)
      setAdvancedPhase('done')
      notify(`UI 预览：已生成 ${plan.length} 段示例高阶配音并加入历史；未调用真实合成、未写入音频文件。`, 'ok')
    }, 800)
  }

  const handleAdvancedPlan = () => {
    if (advancedPhase === 'planning' || advancedPhase === 'synthesizing') return
    const cleaned = sanitizeManuscript(advancedText).trim()
    if (!cleaned) {
      notify('文稿为空或仅含格式符号，请输入可朗读的正文。', 'warn')
      return
    }
    if (cleaned !== advancedText) setAdvancedText(cleaned)
    if (!isVoiceSelectable(voices, selectedVoiceId)) {
      notify('当前音色尚不可用，请换一个或等待审核通过。', 'warn')
      return
    }
    const run = (advancedRunRef.current += 1)
    setAdvancedPlan([])
    setAdvancedPhase('planning')
    setPlayingSegmentId(null)
    notify('UI 预览：正在模拟拆段规划，不会调用模型。', 'info')
    schedule(() => {
      if (advancedRunRef.current !== run) return
      const plan = buildAdvancedPlan(cleaned, `plan-${run}`)
      setAdvancedPlan(plan)
      if (skipConfirm) {
        beginAdvancedSynth(plan, run)
        return
      }
      setAdvancedPhase('confirm')
      notify(`UI 预览：已生成 ${plan.length} 段示例拆段方案，请检查分段与播读风格说明。`, 'ok')
    }, 650)
  }

  const handleConfirmAdvanced = () => {
    if (advancedPlan.length === 0) {
      notify('当前没有可合成的分段，请先重新拆段。', 'warn')
      return
    }
    if (advancedPlan.some((segment) => !segment.text.trim())) {
      notify('存在空白分段，请先补全本段朗读正文。', 'warn')
      return
    }
    const run = (advancedRunRef.current += 1)
    beginAdvancedSynth(advancedPlan, run)
  }

  const updateAdvancedSegment = (index: number, patch: Partial<AdvancedSegment>) => {
    setAdvancedPlan((previous) => previous.map((segment, itemIndex) => (itemIndex === index ? { ...segment, ...patch } : segment)))
  }

  const backToAdvancedInput = () => {
    advancedRunRef.current += 1
    setAdvancedPhase('input')
    setPlayingSegmentId(null)
    notify('UI 预览：已返回文稿编辑，可继续修改高阶配音文稿。', 'info')
  }

  const resetAdvancedRun = () => {
    advancedRunRef.current += 1
    setAdvancedPhase('input')
    setAdvancedPlan([])
    setAdvancedResult(null)
    setPlayingSegmentId(null)
    notify('UI 预览：已重置为新的高阶配音文稿输入。', 'info')
  }

  const toggleSegmentPlay = (segment: AdvancedSegment) => {
    if (playingSegmentId === segment.id) {
      segmentPlayRunRef.current += 1
      setPlayingSegmentId(null)
      return
    }
    const run = (segmentPlayRunRef.current += 1)
    setPlayingSegmentId(segment.id)
    notify(`UI 预览：正在模拟试听「${segment.title}」，不会播放真实音频。`, 'info')
    schedule(() => {
      if (segmentPlayRunRef.current !== run) return
      setPlayingSegmentId(null)
    }, 1100)
  }

  /* ------------------------------ 历史 ------------------------------ */

  const toggleHistoryPlay = (item: VoiceHistoryItem) => {
    if (item.status !== 'succeeded') {
      notify('这条示例记录没有可试听的音频（生成失败或已取消）。', 'warn')
      return
    }
    if (historyPlayingId === item.id) {
      historyPlayRunRef.current += 1
      setHistoryPlayingId(null)
      return
    }
    const run = (historyPlayRunRef.current += 1)
    setHistoryPlayingId(item.id)
    notify(`UI 预览：正在模拟试听「${item.title}」，不会播放真实音频。`, 'info')
    schedule(() => {
      if (historyPlayRunRef.current !== run) return
      setHistoryPlayingId(null)
    }, 1200)
  }

  const removeHistoryItem = (item: VoiceHistoryItem) => {
    setHistory((previous) => previous.filter((entry) => entry.id !== item.id))
    if (historyPlayingId === item.id) {
      historyPlayRunRef.current += 1
      setHistoryPlayingId(null)
    }
    notify(`UI 预览：已从当前页历史中移除「${item.title}」，未改动任何持久记录。`, 'info')
  }

  const previewHistoryDownload = () => {
    notify('UI 预览：下载未连接，不会生成或下载音频文件。', 'info')
  }

  const previewHistoryCopy = () => {
    notify('UI 预览：复制地址未连接，不会写入剪贴板。', 'info')
  }

  /* ------------------------------ 音色管理 ------------------------------ */

  const openCloneDialog = () => {
    setCloneStep(0)
    setCloneSampleSelected(false)
    setCloneAuthorized(false)
    setCloneName('')
    setModal({ kind: 'clone' })
  }

  const handleRefreshVoices = () => {
    if (refreshingVoices) return
    setRefreshingVoices(true)
    schedule(() => {
      setRefreshingVoices(false)
      notify('UI 预览：音色列表已刷新（本地示例数据，未请求服务）。', 'info')
    }, 450)
  }

  const openRename = (voice: VoiceOption) => {
    setRenameInput(voice.label)
    setModal({ kind: 'rename', voiceId: voice.id })
  }

  const confirmRename = () => {
    if (!modal || modal.kind !== 'rename') return
    const name = renameInput.trim()
    if (!name) {
      notify('音色名称不能为空。', 'warn')
      return
    }
    setVoices((previous) => previous.map((voice) => (voice.id === modal.voiceId ? { ...voice, label: name } : voice)))
    setModal(null)
    notify(`UI 预览：已将示例音色重命名为「${name}」。`, 'ok')
  }

  const confirmDeleteVoice = () => {
    if (!modal || modal.kind !== 'delete') return
    const target = voices.find((voice) => voice.id === modal.voiceId)
    setVoices((previous) => previous.filter((voice) => voice.id !== modal.voiceId))
    if (selectedVoiceId === modal.voiceId) setSelectedVoiceId(DEMO_VOICE_ID)
    if (previewVoiceId === modal.voiceId) {
      previewRunRef.current += 1
      setPreviewVoiceId(null)
    }
    setModal(null)
    notify(`UI 预览：已删除示例音色「${target?.label ?? '未命名音色'}」（仅当前页状态）。`, 'ok')
  }

  const confirmCreateClone = () => {
    const name = cloneName.trim()
    if (!name) {
      notify('请先为音色填写名称。', 'warn')
      return
    }
    if (cloneVoiceCount(voices) >= MAX_VOICES_PER_USER) {
      notify(`已达到人均音色上限（${MAX_VOICES_PER_USER}），请先删除旧音色。`, 'warn')
      return
    }
    cloneSeqRef.current += 1
    const nextVoice: VoiceOption = {
      id: `clone-local-${cloneSeqRef.current}`,
      label: name,
      tag: '我的音色',
      kind: 'clone',
      ready: false,
      status: 'deploying',
      createdAt: '刚刚',
    }
    setVoices((previous) => [...previous, nextVoice])
    setModal(null)
    setView('voices')
    notify(`UI 预览：已创建示例音色「${name}」（审核中），不会提交真实克隆任务。`, 'ok')
  }

  /* ------------------------------ 视图渲染 ------------------------------ */

  const historyBadge = history.length
  const selectedVoiceLabel = findVoiceLabel(voices, selectedVoiceId) || '未选音色'
  const isBusy = dubMode === 'advanced'
    ? advancedPhase === 'planning' || advancedPhase === 'synthesizing'
    : directBusy
  const ctaLabel = dubMode === 'advanced'
    ? advancedPhase === 'planning' || advancedPhase === 'synthesizing'
      ? '处理中…'
      : '开始拆段'
    : directBusy
      ? '处理中…'
      : '开始配音'
  const ctaDisabled = dubMode === 'advanced'
    ? !advancedText.trim() || advancedPhase === 'planning' || advancedPhase === 'synthesizing'
    : !text.trim() || directBusy

  const renderToneControl = () => (
    <div className="vr-tone-block">
      <div className="vr-field-head">
        <label htmlFor="vr-tone-select">语气底色</label>
        <span className="vr-muted">指令控制：情绪、语气、用途</span>
      </div>
      <select
        id="vr-tone-select"
        className="vr-select"
        aria-label="语气底色预设"
        value={tone}
        onChange={(event) => handleToneChange(event.target.value as VoiceTonePreset)}
      >
        {TONE_PRESETS.map((preset) => (
          <option key={preset.label} value={preset.label}>
            {preset.label}
          </option>
        ))}
      </select>
      {tone === TONE_PRESET_CUSTOM ? (
        <div className="vr-tone-custom">
          <input
            type="text"
            className="vr-input"
            aria-label="自定义语气描述"
            placeholder="输入自定义语气描述…"
            maxLength={TTS_INSTRUCTION_MAX_LEN}
            value={params.instruction}
            onChange={(event) => handleCustomInstruction(event.target.value)}
          />
          <div className="vr-chips" role="group" aria-label="语气预设">
            {VOICE_INSTRUCTION_PRESETS.filter((preset) => preset.value).map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="vr-chip"
                aria-pressed={params.instruction.trim() === preset.value}
                onClick={() => handleCustomInstruction(preset.value)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <span className="vr-counter">自定义语气 {params.instruction.length} / {TTS_INSTRUCTION_MAX_LEN}</span>
        </div>
      ) : null}
    </div>
  )

  const renderSliders = () => (
    <div className="vr-sliders">
      {dubMode === 'advanced' && tone !== TONE_PRESET_CUSTOM ? (
        <div className="vr-field-head">
          <span className="vr-field-label">语气底色</span>
          <span className="vr-muted">{tone} · {instructionPillLabel(params.instruction)}</span>
        </div>
      ) : null}
      <div className="vr-slider-row">
        <label htmlFor="vr-rate">语速</label>
        <input
          id="vr-rate"
          type="range"
          className="vr-range"
          aria-label="语速"
          min={TTS_RATE.min * 10}
          max={TTS_RATE.max * 10}
          step={TTS_RATE.step * 10}
          value={Math.round(params.rate * 10)}
          style={rangeStyle(params.rate * 10, TTS_RATE.min * 10, TTS_RATE.max * 10)}
          onChange={(event) => setParam({ rate: Number(event.target.value) / 10 })}
        />
        <output>{params.rate.toFixed(1)}×</output>
      </div>
      <div className="vr-slider-row">
        <label htmlFor="vr-volume">音量</label>
        <input
          id="vr-volume"
          type="range"
          className="vr-range"
          aria-label="音量"
          min={TTS_VOLUME.min}
          max={TTS_VOLUME.max}
          step={TTS_VOLUME.step}
          value={params.volume}
          style={rangeStyle(params.volume, TTS_VOLUME.min, TTS_VOLUME.max)}
          onChange={(event) => setParam({ volume: Number(event.target.value) })}
        />
        <output>{params.volume}</output>
      </div>
      <div className="vr-slider-row">
        <label htmlFor="vr-pitch">音调</label>
        <input
          id="vr-pitch"
          type="range"
          className="vr-range"
          aria-label="音调"
          min={TTS_PITCH.min * 10}
          max={TTS_PITCH.max * 10}
          step={TTS_PITCH.step * 10}
          value={Math.round(params.pitch * 10)}
          style={rangeStyle(params.pitch * 10, TTS_PITCH.min * 10, TTS_PITCH.max * 10)}
          onChange={(event) => setParam({ pitch: Number(event.target.value) / 10 })}
        />
        <output>{params.pitch.toFixed(1)}×</output>
      </div>
    </div>
  )

  const renderVoicePicker = (title: string) => (
    <section className="vr-picker" aria-label={title}>
      <div className="vr-section-head">
        <h3>{title}</h3>
        <div className="vr-section-actions">
          <button
            type="button"
            className="vr-icon-text-btn"
            disabled={previewVoiceId === selectedVoiceId}
            onClick={() => handlePreview()}
          >
            {previewVoiceId === selectedVoiceId ? <LoaderCircle size={14} className="vr-spin" /> : <Volume2 size={14} />}
            <span>试听</span>
          </button>
          <button type="button" className="vr-clone-entry" onClick={openCloneDialog}>
            <Mic size={13} />
            <span>克隆</span>
          </button>
        </div>
      </div>
      <div className="vr-voice-list" role="radiogroup" aria-label="音色列表">
        {selectableVoices(voices).map((voice) => {
          const selected = voice.id === selectedVoiceId
          const previewing = previewVoiceId === voice.id
          return (
            <div key={voice.id} className={`vr-voice${selected ? ' is-selected' : ''}`} data-kind={voice.kind}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                className="vr-voice-main"
                onClick={() => handleSelectVoice(voice.id)}
              >
                <span className="vr-wave" aria-hidden="true">
                  {VOICE_WAVE_BARS.map((height, index) => (
                    <i key={`${voice.id}-${index}`} style={{ height: `${height}%` }} />
                  ))}
                </span>
                <span className="vr-voice-info">
                  <b>{voice.label}</b>
                  <small>{voice.tag}</small>
                </span>
              </button>
              <button
                type="button"
                className="vr-mini-play"
                aria-label={`试听 ${voice.label}`}
                aria-busy={previewing}
                onClick={() => handlePreview(voice.id)}
              >
                {previewing ? <LoaderCircle size={13} className="vr-spin" /> : <Play size={13} />}
              </button>
            </div>
          )
        })}
      </div>
      {voices.some((voice) => voice.kind === 'clone' && !voice.ready) ? (
        <p className="vr-picker-hint">审核中的音色可在「音色管理」查看进度。</p>
      ) : null}
    </section>
  )

  const renderDock = () => (
    <aside className="vr-dock" aria-label="配音设置">
      <div className="vr-mode-tabs" role="tablist" aria-label="配音方式">
        {VOICE_DUB_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            role="tab"
            aria-selected={dubMode === mode.id}
            className={`vr-mode-tab${dubMode === mode.id ? ' is-active' : ''}`}
            onClick={() => setDubMode(mode.id)}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <div className="vr-dock-body">
        {renderVoicePicker(dubMode === 'advanced' ? '全局音色' : '音色选择')}
        <section className={`vr-settings${settingsCollapsed ? ' is-collapsed' : ''}`} aria-label="高级设置">
          <div className="vr-settings-head">
            <h3>高级设置</h3>
            <button
              type="button"
              className="vr-icon-btn"
              aria-expanded={!settingsCollapsed}
              aria-controls="vr-settings-body"
              aria-label={settingsCollapsed ? '展开高级设置' : '收起高级设置'}
              onClick={() => setSettingsCollapsed((collapsed) => !collapsed)}
            >
              {settingsCollapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>
          <div id="vr-settings-body" className="vr-settings-body">
            {dubMode === 'direct' ? renderToneControl() : null}
            {renderSliders()}
            {dubMode === 'advanced' ? (
              <label className="vr-toggle">
                <input
                  type="checkbox"
                  checked={skipConfirm}
                  onChange={(event) => setSkipConfirm(event.target.checked)}
                />
                <span>拆段后自动合成</span>
              </label>
            ) : null}
          </div>
        </section>
      </div>
      <div className="vr-dock-foot">
        <button
          type="button"
          className="vr-cta"
          disabled={ctaDisabled}
          onClick={() => {
            if (dubMode === 'advanced') handleAdvancedPlan()
            else handleGenerate()
          }}
        >
          {isBusy ? <LoaderCircle size={16} className="vr-spin" /> : null}
          <span>{ctaLabel}</span>
        </button>
        <p className="vr-dock-note">仅页内预览 · 不会产生真实音频或费用</p>
      </div>
    </aside>
  )

  const renderManuscript = () => (
    <section className="vr-card vr-manuscript" aria-label="文稿编辑">
      <div className="vr-section-head">
        <h3>文稿</h3>
        <span className="vr-pill">{dubMode === 'advanced' ? '高阶长文稿' : '初级配音'}</span>
      </div>
      <textarea
        className="vr-textarea"
        aria-label="配音文稿"
        value={activeText}
        maxLength={activeMaxChars}
        placeholder={dubMode === 'advanced'
          ? '请在此输入或粘贴整篇文稿；UI 预览不会自动拆段或调用模型。'
          : '请在这里输入朗读文稿，或使用「文稿工具」填入示例。'}
        onChange={(event) => updateManuscript(event.target.value)}
      />
      <div className="vr-ms-bar">
        <div className="vr-tools">
          <details>
            <summary className="vr-tool-trigger">
              <AlignLeft size={14} />
              <span>文稿工具</span>
              <ChevronDown size={13} />
            </summary>
            <div className="vr-tool-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => runManuscriptTool('fillSample')}>
                <FileText size={14} /><span>填入示例</span>
              </button>
              <button type="button" role="menuitem" onClick={() => runManuscriptTool('upload')}>
                <Upload size={14} /><span>上传文稿</span>
              </button>
              <hr />
              <button type="button" role="menuitem" onClick={() => runManuscriptTool('indent')}>
                <AlignLeft size={14} /><span>自动缩进</span>
              </button>
              <button type="button" role="menuitem" onClick={() => runManuscriptTool('removeBlank')}>
                <Eraser size={14} /><span>去除空行</span>
              </button>
              <button type="button" role="menuitem" onClick={() => runManuscriptTool('stripMarkdown')}>
                <Eraser size={14} /><span>清理 # / Markdown 符号</span>
              </button>
              <button type="button" role="menuitem" disabled={undoStack.length === 0} onClick={() => runManuscriptTool('undo')}>
                <Undo2 size={14} /><span>撤销上一步</span>
              </button>
              <hr />
              <button type="button" role="menuitem" disabled={!activeText} className="is-danger" onClick={() => runManuscriptTool('clear')}>
                <Trash2 size={14} /><span>清空文稿</span>
              </button>
            </div>
          </details>
        </div>
        <span className="vr-ms-count">{manuscriptCountLabel(activeText, activeMaxChars, params.rate)}</span>
      </div>
      <div className="vr-ms-foot">
        <span className="vr-muted">
          {dubMode === 'advanced'
            ? '高阶配音会按口播结构拆段；本页仅展示示例拆段与确认流程。'
            : '文稿会按当前语速估算时长；留白、空行与格式符号可一键清理。'}
        </span>
        <button
          type="button"
          className="vr-ghost-btn"
          onClick={() => {
            setText(TTS_DEMO_TEXT)
            setAdvancedText(ADVANCED_DEMO_TEXT)
            setUndoStack((previous) => [...previous.slice(-19), activeText])
            notify('UI 预览：已恢复为示例文稿。', 'info')
          }}
        >
          恢复示例文稿
        </button>
      </div>
    </section>
  )

  const renderDirectResult = () => {
    if (!lastResult) return null
    return (
      <section className="vr-card vr-last-result" aria-label="最近结果">
        <div className="vr-section-head">
          <h3>最近结果</h3>
          <span className={`vr-status is-${lastResult.status}`}>{historyStatusLabel(lastResult.status)}</span>
        </div>
        <p className="vr-result-title">{lastResult.title}</p>
        <p className="vr-result-text">{lastResult.text}</p>
        <small className="vr-result-meta">{historyMetaLine(lastResult)}</small>
        <div className="vr-result-actions">
          <button type="button" className="vr-primary-btn" onClick={toggleLastResultPlay}>
            {lastResultPlaying ? <Pause size={14} /> : <Play size={14} />}
            <span>{lastResultPlaying ? '停止模拟试听' : '试听示例'}</span>
          </button>
          <button type="button" className="vr-ghost-btn" onClick={() => setView('history')}>
            <History size={14} />
            <span>查看历史</span>
          </button>
        </div>
      </section>
    )
  }

  const renderAdvancedWorkflow = () => {
    const header = advancedHeaderFor(advancedPhase)
    const steps = advancedStepStates(advancedPhase)
    const working = advancedPhase === 'planning' || advancedPhase === 'synthesizing'
    const totalDuration = planDuration(advancedPlan)
    return (
      <div className="vr-advanced">
        <div className="vr-flow-summary">
          <div className="vr-flow-summary-main">
            <h2>高阶配音流程</h2>
            <p>共 {advancedText.length} 字 · 音色：{selectedVoiceLabel} · 仅 UI 预览</p>
          </div>
          <button type="button" className="vr-ghost-btn" onClick={backToAdvancedInput}>
            <ArrowLeft size={14} />
            <span>修改文案</span>
          </button>
        </div>
        <div className="vr-card vr-steps-card">
          <div className="vr-steps" aria-label="高阶配音流程步骤">
            {steps.map((step, index) => (
              <div key={step.label} className={`vr-step is-${step.state}`}>
                <span className="vr-step-index">{index + 1}</span>
                <span>{step.label}</span>
              </div>
            ))}
          </div>
          <div className="vr-ribbon" aria-hidden="true">
            {advancedPlan.length === 0
              ? Array.from({ length: 12 }).map((_, index) => (
                  <i key={`placeholder-${index}`} style={{ height: `${30 + ((index * 17) % 55)}%` }} />
                ))
              : advancedPlan.map((segment, index) => (
                  <i
                    key={segment.id}
                    className={advancedPhase === 'confirm' && index === 0 ? 'is-active' : ''}
                    style={{ flexGrow: Math.max(1, segment.text.length), height: `${42 + ((index * 19) % 42)}%` }}
                  />
                ))}
          </div>
          {advancedPhase === 'done' ? (
            <div className="vr-player-bar">
              <button type="button" className="vr-play-btn" aria-label="试听高阶配音成片" disabled={!advancedResult} onClick={() => advancedResult && notify('UI 预览：示例成片仅用于展示，不会播放真实音频。', 'info')}>
                <Play size={14} />
              </button>
              <div className="vr-player-main">
                <b>{advancedResult?.title ?? '高阶配音成片'}</b>
                <small>{advancedPlan.length} 段 · 约 {formatMmSs(totalDuration)} · 本地示例</small>
              </div>
            </div>
          ) : null}
        </div>
        <div className="vr-card vr-segments-card">
          <div className="vr-section-head">
            <div>
              <h3>{header.title}</h3>
              <p className="vr-muted">{header.sub}</p>
            </div>
            {advancedPhase === 'confirm' ? <span className="vr-pill">可编辑分段</span> : null}
          </div>

          {advancedPhase === 'planning' ? (
            <div className="vr-plan-skeleton" aria-label="正在规划分段">
              {[0, 1, 2].map((index) => (
                <div key={index} className="vr-plan-skeleton-row">
                  <span className="vr-skeleton-line is-short" />
                  <span className="vr-skeleton-line" />
                </div>
              ))}
              <p className="vr-muted">正在规划分段，请稍候…（示例流程，不会调用模型）</p>
            </div>
          ) : null}

          {advancedPhase === 'confirm' ? (
            <p className="vr-tip">
              播读风格说明建议不超过 {TTS_INSTRUCTION_MAX_LEN} 字符；超过后会以橙色标注。本页不会真正提交或合成。
            </p>
          ) : null}

          {(advancedPhase === 'confirm' || advancedPhase === 'synthesizing' || advancedPhase === 'done') && advancedPlan.length > 0 ? (
            <div className="vr-segment-list">
              {advancedPlan.map((segment, index) => {
                const over = isInstructionOverLimit(segment.instruction)
                const playing = playingSegmentId === segment.id
                return (
                  <article key={segment.id} className={`vr-seg-row${over && advancedPhase === 'confirm' ? ' has-warning' : ''}`}>
                    <div className="vr-seg-head">
                      <div>
                        <h4>{segment.title}</h4>
                        <small>约 {segment.estimatedSeconds} 秒</small>
                      </div>
                      {advancedPhase === 'done' ? (
                        <button
                          type="button"
                          className="vr-mini-play is-large"
                          aria-label={`试听 ${segment.title}`}
                          onClick={() => toggleSegmentPlay(segment)}
                        >
                          {playing ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                      ) : advancedPhase === 'synthesizing' ? (
                        <span className="vr-seg-status is-running">
                          {index === 0 ? <LoaderCircle size={12} className="vr-spin" /> : null}
                          {index === 0 ? '合成中…' : '排队中'}
                        </span>
                      ) : (
                        <span className="vr-seg-status">待确认</span>
                      )}
                    </div>
                    {advancedPhase === 'confirm' ? (
                      <>
                        <textarea
                          className="vr-seg-textarea"
                          aria-label={`${segment.title} 朗读正文`}
                          rows={2}
                          value={segment.text}
                          placeholder="本段朗读正文（请核对与原文一致）"
                          onChange={(event) => updateAdvancedSegment(index, { text: event.target.value })}
                        />
                        <div className="vr-seg-instruction">
                          <Mic size={13} aria-hidden="true" />
                          <input
                            type="text"
                            className="vr-seg-input"
                            aria-label={`${segment.title} 播读风格说明`}
                            value={segment.instruction}
                            placeholder="播读风格：情绪、语速、重音与停顿"
                            onChange={(event) => updateAdvancedSegment(index, { instruction: event.target.value })}
                          />
                        </div>
                        <div className="vr-seg-meta">
                          <span>{over ? '超过 100 字符，将被截断' : '播读风格说明'}</span>
                          <span>{segment.instruction.length}/{TTS_INSTRUCTION_MAX_LEN}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="vr-seg-text">{segment.text}</p>
                        <small className="vr-seg-inst">{segment.instruction || '自然语调'}</small>
                      </>
                    )}
                  </article>
                )
              })}
            </div>
          ) : null}

          {advancedPhase === 'done' && advancedPlan.length > 0 ? (
            <div className="vr-segments-foot">
              <button type="button" className="vr-ghost-btn" onClick={resetAdvancedRun}>
                <RotateCcw size={14} />
                <span>再做一条</span>
              </button>
              <button type="button" className="vr-primary-btn" onClick={previewHistoryDownload}>
                <Download size={14} />
                <span>下载成片 WAV</span>
              </button>
            </div>
          ) : null}

          {advancedPhase === 'confirm' ? (
            <div className="vr-segments-foot">
              <button type="button" className="vr-ghost-btn" onClick={handleAdvancedPlan}>
                <RotateCcw size={14} />
                <span>重新拆段</span>
              </button>
              <button type="button" className="vr-primary-btn" onClick={handleConfirmAdvanced}>
                <Sparkles size={14} />
                <span>开始配音</span>
              </button>
            </div>
          ) : null}
          {working ? <p className="vr-working-line" role="status">UI 预览：正在模拟处理，不会调用真实模型或语音服务。</p> : null}
        </div>
      </div>
    )
  }

  const renderWork = () => (
    <>
      {dubMode === 'direct' || advancedPhase === 'input' ? (
        <div className="vr-workspace">
          <div className="vr-editor-col">
            {renderManuscript()}
            {dubMode === 'direct' ? renderDirectResult() : (
              <div className="vr-card vr-advanced-hint">
                <div className="vr-section-head">
                  <h3>高阶配音说明</h3>
                  <span className="vr-pill">示例流程</span>
                </div>
                <p>开始拆段后，本页会依次展示「AI 拆段预览 → 检查分段 → 合成进度 → 分段试听」四个示例状态，可逐段检查正文与播读风格说明。</p>
                <p className="vr-muted">拆段与合成均为界面预览，不调用模型、不产生真实音频。</p>
              </div>
            )}
          </div>
          {renderDock()}
        </div>
      ) : (
        renderAdvancedWorkflow()
      )}
    </>
  )

  const renderHistoryCard = (item: VoiceHistoryItem) => {
    const playing = historyPlayingId === item.id
    return (
      <article key={item.id} className="vr-history-card">
        <div className="vr-history-top">
          <button
            type="button"
            className="vr-play-btn"
            aria-label={`模拟试听 ${item.title}`}
            disabled={item.status !== 'succeeded'}
            onClick={() => toggleHistoryPlay(item)}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <div className="vr-history-main">
            <div className="vr-history-title-row">
              <b>{item.title}</b>
              <span className={`vr-status is-${item.status}`}>{historyStatusLabel(item.status)}</span>
              <span className="vr-pill">{historyKindLabel(item.kind)}</span>
            </div>
            <p className="vr-history-text">{item.text}</p>
            <small className="vr-result-meta">{historyMetaLine(item)}</small>
            {item.error ? <p className="vr-history-error">{item.error}</p> : null}
          </div>
        </div>
        <div className="vr-history-foot">
          <span className="vr-history-time">{item.createdAt}</span>
          <div className="vr-history-actions">
            <button type="button" className="vr-chip" disabled={item.status !== 'succeeded'} onClick={previewHistoryDownload}>
              <Download size={12} /><span>下载</span>
            </button>
            <button type="button" className="vr-chip" onClick={previewHistoryCopy}>
              <Copy size={12} /><span>复制地址</span>
            </button>
            <button type="button" className="vr-chip is-danger" onClick={() => removeHistoryItem(item)}>
              <Trash2 size={12} /><span>删除</span>
            </button>
          </div>
        </div>
      </article>
    )
  }

  const renderHistory = () => (
    <section className="vr-history" aria-label="生成历史">
      <div className="vr-history-head">
        <div>
          <h2>生成历史</h2>
          <p className="vr-muted">本地虚构样例记录；删除只影响当前页面，不读写本机存储。</p>
        </div>
        <div className="vr-layout-tabs" role="group" aria-label="历史展示方式">
          {VOICE_LAYOUT_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`vr-layout-tab${historyLayout === option.id ? ' is-active' : ''}`}
              aria-pressed={historyLayout === option.id}
              onClick={() => setHistoryLayout(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {history.length === 0 ? (
        <div className="vr-empty">
          <History size={26} />
          <p>生成完成后的语音会出现在这里。</p>
          <span>这是 UI 预览：回到「创作」点击「开始配音」会模拟生成一条历史记录。</span>
          <button type="button" className="vr-primary-btn" onClick={() => setView('work')}>返回创作</button>
        </div>
      ) : historyLayout === 'cards' ? (
        <div className="vr-history-list">{history.map(renderHistoryCard)}</div>
      ) : (
        <div className="vr-table-wrap">
          <table className="vr-history-table">
            <thead>
              <tr>
                <th>试听</th>
                <th>文稿</th>
                <th>类型</th>
                <th>参数</th>
                <th>状态</th>
                <th>时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.id}>
                  <td>
                    <button
                      type="button"
                      className="vr-mini-play"
                      aria-label={`模拟试听 ${item.title}`}
                      disabled={item.status !== 'succeeded'}
                      onClick={() => toggleHistoryPlay(item)}
                    >
                      {historyPlayingId === item.id ? <Pause size={13} /> : <Play size={13} />}
                    </button>
                  </td>
                  <td><span className="vr-table-text">{item.text}</span></td>
                  <td>{historyKindLabel(item.kind)}</td>
                  <td className="vr-table-meta">{historyMetaLine(item)}</td>
                  <td><span className={`vr-status is-${item.status}`}>{historyStatusLabel(item.status)}</span></td>
                  <td>{item.createdAt}</td>
                  <td>
                    <div className="vr-table-actions">
                      <button type="button" className="vr-chip" disabled={item.status !== 'succeeded'} onClick={previewHistoryDownload}>
                        <Download size={12} /><span>下载</span>
                      </button>
                      <button type="button" className="vr-chip is-danger" onClick={() => removeHistoryItem(item)}>
                        <Trash2 size={12} /><span>删除</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )

  const renderVoices = () => {
    const ownVoices = voices.filter((voice) => voice.kind === 'clone')
    return (
      <section className="vr-manage" aria-label="我的音色">
        <div className="vr-history-head">
          <div>
            <h2>我的音色</h2>
            <p className="vr-muted">在此试听、重命名或删除已复刻的示例音色。平台预设音色不在此列表，配音页可直接选用。</p>
          </div>
          <div className="vr-manage-aside">
            <span className="vr-quota">已用 <strong>{cloneVoiceCount(voices)} / {MAX_VOICES_PER_USER}</strong></span>
            <button type="button" className="vr-ghost-btn" disabled={refreshingVoices} onClick={handleRefreshVoices}>
              <RefreshCw size={14} className={refreshingVoices ? 'vr-spin' : undefined} />
              <span>刷新</span>
            </button>
          </div>
        </div>
        {ownVoices.length === 0 ? (
          <div className="vr-empty">
            <Mic size={26} />
            <p>还没有自己的音色。</p>
            <button type="button" className="vr-primary-btn" onClick={openCloneDialog}>去克隆声音</button>
          </div>
        ) : (
          <ul className="vr-voice-manage-list">
            {ownVoices.map((voice, index) => {
              const meta = CLONE_STATUS_META[voice.status]
              return (
                <li key={voice.id} className="vr-manage-row">
                  <span className={`vr-avatar vr-avatar-${index % 4}`} aria-hidden="true">
                    {VOICE_WAVE_BARS.slice(0, 4).map((height, barIndex) => (
                      <i key={barIndex} style={{ height: `${height}%` }} />
                    ))}
                  </span>
                  <div className="vr-manage-meta">
                    <b>{voice.label}</b>
                    <small>{meta.detail}</small>
                    <span className="vr-muted">创建于 {voice.createdAt ?? '示例时间'}</span>
                  </div>
                  <span className={`vr-status is-${voice.status === 'ready' ? 'succeeded' : voice.status === 'failed' ? 'failed' : 'pending'}`}>
                    {cloneStatusLabel(voice)}
                  </span>
                  <div className="vr-manage-actions">
                    <button
                      type="button"
                      className="vr-chip"
                      disabled={!voice.ready || previewVoiceId === voice.id}
                      onClick={() => handlePreview(voice.id)}
                    >
                      {previewVoiceId === voice.id ? <LoaderCircle size={12} className="vr-spin" /> : <Play size={12} />}
                      <span>{previewVoiceId === voice.id ? '试听中…' : '试听'}</span>
                    </button>
                    <button type="button" className="vr-chip" onClick={() => openRename(voice)}>
                      <Pencil size={12} /><span>重命名</span>
                    </button>
                    <button type="button" className="vr-chip is-danger" onClick={() => setModal({ kind: 'delete', voiceId: voice.id })}>
                      <Trash2 size={12} /><span>删除</span>
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    )
  }

  const renderModal = () => {
    if (!modal) return null
    if (modal.kind === 'clone') {
      const target = modal
      return (
        <div className="vr-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null) }}>
          <div className="vr-modal" role="dialog" aria-modal="true" aria-labelledby="vr-clone-title" data-modal={target.kind}>
            <div className="vr-modal-head">
              <div>
                <h2 id="vr-clone-title">声音克隆</h2>
                <p className="vr-muted">录制或上传样本，创建专属音色用于配音。本页仅展示本地示例流程。</p>
              </div>
              <button type="button" className="vr-icon-btn" aria-label="关闭声音克隆" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="vr-clone-steps" aria-label="克隆步骤">
              <span className={cloneStep === 0 ? 'is-active' : 'is-done'}>1 准备样本</span>
              <i aria-hidden="true" />
              <span className={cloneStep === 1 ? 'is-active' : ''}>2 命名并创建</span>
            </div>
            {cloneStep === 0 ? (
              <div className="vr-modal-body">
                <h3>录入你的声音</h3>
                <p className="vr-muted">朗读一段文案，10–20 秒就够了。点击下方按钮只会选中示例样本，不会真正录音或读取文件。</p>
                <button
                  type="button"
                  className={`vr-clone-sample${cloneSampleSelected ? ' is-selected' : ''}`}
                  onClick={() => setCloneSampleSelected((selected) => !selected)}
                >
                  <Mic size={18} />
                  <span>{cloneSampleSelected ? CLONE_SAMPLE_LABEL : '点击开始录音（示例）'}</span>
                </button>
                <button
                  type="button"
                  className="vr-ghost-btn"
                  onClick={() => setCloneSampleSelected(true)}
                >
                  <Upload size={14} /><span>改为上传示例音频</span>
                </button>
                <label className="vr-check-row">
                  <input
                    type="checkbox"
                    checked={cloneAuthorized}
                    onChange={(event) => setCloneAuthorized(event.target.checked)}
                  />
                  <span>这是我本人的声音，或已获得声音所有者的明确授权。</span>
                </label>
                <p className="vr-muted">支持示例格式：MP3、WAV、M4A。仅作界面演示，不读取真实文件。</p>
              </div>
            ) : (
              <div className="vr-modal-body">
                <h3>给音色起个名字</h3>
                <p className="vr-muted">确认声音归你所有，创建后将扣除积分并开始审核（示例：不会真实扣费）。</p>
                <label className="vr-field">
                  <span>音色名称</span>
                  <input
                    type="text"
                    className="vr-input"
                    aria-label="音色名称"
                    placeholder="例如：我的主播音"
                    maxLength={20}
                    value={cloneName}
                    onChange={(event) => setCloneName(event.target.value)}
                  />
                </label>
                <small className="vr-muted">起一个好认的名字，配音时更容易选到它。</small>
                <div className="vr-chips" role="group" aria-label="名称建议">
                  {CLONE_NAME_SUGGESTIONS.map((suggestion) => (
                    <button key={suggestion} type="button" className="vr-chip" onClick={() => setCloneName(suggestion)}>
                      {suggestion}
                    </button>
                  ))}
                </div>
                <div className="vr-billing-box">
                  <span>本次将扣除</span>
                  <strong>示例积分 25</strong>
                  <small>创建失败不扣费 · 审核通过后可用来配音 · 仅 UI 预览</small>
                </div>
              </div>
            )}
            <div className="vr-modal-foot">
              <button type="button" className="vr-ghost-btn" onClick={() => setModal(null)}>取消</button>
              {cloneStep === 0 ? (
                <>
                  <span className="vr-muted vr-modal-hint">{!cloneSampleSelected ? '录制或上传样本后，才能进入下一步。' : !cloneAuthorized ? '请先勾选声音授权。' : '样本与授权已就绪。'}</span>
                  <button
                    type="button"
                    className="vr-primary-btn"
                    disabled={!cloneSampleSelected || !cloneAuthorized}
                    onClick={() => setCloneStep(1)}
                  >
                    下一步：命名并创建
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="vr-ghost-btn" onClick={() => setCloneStep(0)}>上一步</button>
                  <button type="button" className="vr-primary-btn" disabled={!cloneName.trim()} onClick={confirmCreateClone}>创建音色</button>
                </>
              )}
            </div>
          </div>
        </div>
      )
    }
    if (modal.kind === 'rename') {
      const targetVoice = voices.find((voice) => voice.id === modal.voiceId)
      return (
        <div className="vr-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null) }}>
          <div className="vr-modal vr-modal--small" role="dialog" aria-modal="true" aria-labelledby="vr-rename-title">
            <div className="vr-modal-head">
              <h2 id="vr-rename-title">重命名音色</h2>
              <button type="button" className="vr-icon-btn" aria-label="关闭重命名" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="vr-modal-body">
              <p className="vr-muted">修改显示名称，配音页与数字人等处的示例名称会同步显示新名称。</p>
              <label className="vr-field">
                <span>音色名称</span>
                <input
                  type="text"
                  className="vr-input"
                  aria-label="新的音色名称"
                  placeholder="例如：我的主播音"
                  maxLength={20}
                  value={renameInput}
                  onChange={(event) => setRenameInput(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter') confirmRename() }}
                />
              </label>
              <small className="vr-muted">当前名称：{targetVoice?.label ?? '未命名音色'}</small>
            </div>
            <div className="vr-modal-foot">
              <button type="button" className="vr-ghost-btn" onClick={() => setModal(null)}>取消</button>
              <button type="button" className="vr-primary-btn" disabled={!renameInput.trim()} onClick={confirmRename}>保存</button>
            </div>
          </div>
        </div>
      )
    }
    const targetVoice = voices.find((voice) => voice.id === modal.voiceId)
    return (
      <div className="vr-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null) }}>
        <div className="vr-modal vr-modal--small" role="dialog" aria-modal="true" aria-labelledby="vr-delete-title">
          <div className="vr-modal-head">
            <h2 id="vr-delete-title">删除音色</h2>
            <button type="button" className="vr-icon-btn" aria-label="关闭删除确认" onClick={() => setModal(null)}><X size={16} /></button>
          </div>
          <div className="vr-modal-body">
            <p>确定删除「{targetVoice?.label ?? '未命名音色'}」？</p>
            <p className="vr-muted">本页仅删除当前页面状态中的示例音色，不会调用真实删除接口，也不会影响其他数据。</p>
          </div>
          <div className="vr-modal-foot">
            <button type="button" className="vr-ghost-btn" onClick={() => setModal(null)}>取消</button>
            <button type="button" className="vr-danger-btn" onClick={confirmDeleteVoice}>确认删除</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="vr-page">
      <header className="vr-head">
        <div className="vr-head-copy">
          <span className="vr-eyebrow">配音工坊 · UI 参考</span>
          <div className="vr-title-row">
            <h1>配音工坊</h1>
            <span className="vr-pill vr-pill--accent">{VOICE_FIXTURE_NOTE}</span>
          </div>
          <p className="vr-lead">中间写稿，右侧选音色、调参数；点「克隆」可查看专属音色的示例流程。</p>
        </div>
        <nav className="vr-tabs" aria-label="配音页视图">
          {VOICE_VIEW_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`vr-tab${view === tab.id ? ' is-active' : ''}`}
              aria-pressed={view === tab.id}
              onClick={() => setView(tab.id)}
            >
              {tab.label}
              {tab.id === 'history' && historyBadge > 0 ? <span className="vr-tab-badge">{historyBadge}</span> : null}
            </button>
          ))}
        </nav>
      </header>

      {notice ? (
        <div className={`vr-notice is-${notice.tone}`} role="status" aria-live="polite">
          <span>{notice.text}</span>
          <button type="button" className="vr-icon-btn" aria-label="关闭提示" onClick={() => setNotice(null)}><X size={14} /></button>
        </div>
      ) : null}

      {view === 'work' ? renderWork() : null}
      {view === 'history' ? renderHistory() : null}
      {view === 'voices' ? renderVoices() : null}

      {renderModal()}

      <footer className="vr-foot">
        <span>UI 预览 · {VOICE_PREVIEW_TEXT}</span>
        <span>所有交互只改变当前页面状态：不请求接口、不调用真实语音合成、不播放或下载真实音频、不写入本机存储；刷新后回到确定的示例状态。</span>
      </footer>
    </div>
  )
}
