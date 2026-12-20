/**
 * 配音工坊：主分支观感的本地草稿版。
 *
 * Phase 1 restores the main-branch layout — manuscript card, right dock with
 * voice picker / tone / sliders / CTA, preview bar, workflow panel, history
 * and versions area — without any audio synthesis, upload, network call or
 * persistence. Reference voices come from the host and are not available in
 * this phase, so the picker stays an honest empty state (no sample voices,
 * waveforms or audio).
 */
import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import type { StudioPageProps } from '../types.ts'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import sharedCss from './shared/restored.css'
import voiceCss from './voice.css'

const PAGE_ID = 'voice' as const
const TTS_INPUT_MAX = 10000
const RATE = { min: 0.5, max: 2, step: 0.1, default: 1 } as const
const VOLUME = { min: 0, max: 100, step: 1, default: 50 } as const
const PITCH = { min: 0.5, max: 2, step: 0.1, default: 1 } as const
const CUSTOM_TONE = '自定义'

const TONE_PRESETS = [
  { label: '自然', instruction: '' },
  { label: '热情', instruction: '热情洋溢，语调明快，富有亲和力与感染力' },
  { label: '沉稳', instruction: '沉稳从容，语速稍慢，重点突出，信任感强' },
  { label: '亲切', instruction: '亲切温暖，像朋友近距离交谈，语调柔和上扬' },
  { label: '开心轻松', instruction: '用开心、轻松的语气，语速稍快' },
  { label: '新闻播报', instruction: '吐字清晰精准，字正腔圆，严肃专业' },
] as const

const DEMO_MANUSCRIPT =
  '嗨，欢迎来到今天的运营分享。接下来我会用更好懂、更有画面感的方式，把一个实用方法讲清楚，咱们现在就开始吧。'

type PageView = 'work' | 'history' | 'voices'
type DubMode = 'direct' | 'advanced'

interface LocalVersion {
  readonly id: string
  readonly label: string
  readonly savedAt: number
  readonly manuscript: string
  readonly dubMode: DubMode
  readonly tone: string
  readonly instruction: string
  readonly rate: number
  readonly volume: number
  readonly pitch: number
}

type GlyphName =
  | 'mic'
  | 'play'
  | 'chevron-down'
  | 'chevron-up'
  | 'align-left'
  | 'eraser'
  | 'undo'
  | 'trash'
  | 'file'
  | 'volume'
  | 'sparkle'
  | 'history'
  | 'wave'
  | 'save'

const GLYPH_PATHS: Record<GlyphName, ReactNode> = {
  mic: (
    <>
      <rect x="7.5" y="3" width="5" height="8.5" rx="2.5" />
      <path d="M4.8 9.6a5.2 5.2 0 0 0 10.4 0M10 14.8V17M7.4 17h5.2" />
    </>
  ),
  play: <path d="M7 4.8 15 10l-8 5.2z" fill="currentColor" stroke="none" />,
  'chevron-down': <path d="m5.5 8 4.5 4.5L14.5 8" />,
  'chevron-up': <path d="m5.5 12 4.5-4.5L14.5 12" />,
  'align-left': <path d="M4 6h12M4 10h8M4 14h10" />,
  eraser: <path d="m4 11.5 6.5-6.5 4.5 4.5L9 16H5.5zM8 8l4.5 4.5" />,
  undo: <path d="M7 5 3.5 8.5 7 12M4 8.5h7.5a4 4 0 0 1 0 8H9" />,
  trash: <path d="M4.5 6h11M8 6V4.2h4V6M6 6l.7 10h6.6L14 6M8.3 9v4.2M11.7 9v4.2" />,
  file: (
    <path d="M5 3.5h6l3.5 3.5v9.5H5zM11 3.5V7h3.5M7.5 11h5M7.5 13.5h3.5" />
  ),
  volume: (
    <path d="M4 8h3l3.5-2.8v9.6L7 12H4zM13 7.5a3.5 3.5 0 0 1 0 5M15 5.5a6 6 0 0 1 0 9" />
  ),
  sparkle: (
    <path d="m10 3 .9 3.1L14 7l-3.1.9L10 11l-.9-3.1L6 7l3.1-.9zM15 12l.5 1.5L17 14l-1.5.5L15 16l-.5-1.5L13 14l1.5-.5z" />
  ),
  history: <path d="M4 10a6 6 0 1 0 1.8-4.3M4 4.5v3h3M10 7v3.2l2 1.3" />,
  wave: <path d="M3 10h1.2M6 7v6M9 4.5v11M12 7.5v5M15 6v8M17.5 9v2" />,
  save: (
    <path d="M4.5 4h8.2L16 7.3V16H4.5zM7 4v4h5V4M7 16v-4h6v4" />
  ),
}

function Glyph({ name, size = 16 }: { readonly name: GlyphName; readonly size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {GLYPH_PATHS[name]}
    </svg>
  )
}

function formatCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function estimateSpeechSeconds(charCount: number, rate: number): number {
  if (charCount <= 0) return 0
  return Math.max(0, Math.round(charCount / 4.5 / rate))
}

function formatMmSs(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function formatClock(timestamp: number): string {
  const date = new Date(timestamp)
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function rangeFill(value: number, min: number, max: number): CSSProperties {
  const pct =
    max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0
  return { '--rv-range-fill': `${pct}%` } as CSSProperties
}

function sanitizeMarkdown(input: string): string {
  return input
    .replace(/```[a-zA-Z0-9-]*\n?/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[*_~`]+/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function RestoredVoiceStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('voice', injectStyle ? `${sharedCss}\n${voiceCss}` : '')

  const uid = useId()
  const [pageView, setPageView] = useState<PageView>('work')
  const [dubMode, setDubMode] = useState<DubMode>('direct')
  const [manuscript, setManuscript] = useState('')
  const [undoStack, setUndoStack] = useState<string[]>([])
  const [tone, setTone] = useState<string>('自然')
  const [instruction, setInstruction] = useState('')
  const [rate, setRate] = useState<number>(RATE.default)
  const [volume, setVolume] = useState<number>(VOLUME.default)
  const [pitch, setPitch] = useState<number>(PITCH.default)
  const [skipConfirm, setSkipConfirm] = useState(false)
  const [settingsCollapsed, setSettingsCollapsed] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [versions, setVersions] = useState<LocalVersion[]>([])
  const [versionCounter, setVersionCounter] = useState(0)
  const [handoffBusy, setHandoffBusy] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  const canHandoff = typeof actions?.bringToConversation === 'function'
  const charCount = manuscript.length
  const estSeconds = estimateSpeechSeconds(charCount, rate)
  const projectLabel =
    context?.projectName?.trim() || (context?.projectId ? '已关联项目' : '未选择项目')
  const spaceLabel = context?.spaceId ? `空间 ${context.spaceId}` : '未指定空间'
  const personas = context?.personas ?? []
  const products = context?.products ?? []
  const materials = context?.materials ?? []

  const updateManuscript = (nextText: string): void => {
    const bounded = nextText.slice(0, TTS_INPUT_MAX)
    if (bounded === manuscript) return
    setUndoStack((stack) => [...stack.slice(-19), manuscript])
    setManuscript(bounded)
  }

  const undoManuscript = (): void => {
    if (undoStack.length === 0) return
    const previous = undoStack[undoStack.length - 1]
    setUndoStack((stack) => stack.slice(0, -1))
    setManuscript(previous ?? '')
  }

  const handleToneChange = (nextTone: string): void => {
    setTone(nextTone)
    if (nextTone === CUSTOM_TONE) return
    const preset = TONE_PRESETS.find((item) => item.label === nextTone)
    setInstruction(preset?.instruction ?? '')
  }

  const toneLabel = (): string => {
    if (tone === CUSTOM_TONE) {
      const custom = instruction.trim()
      return custom ? `自定义（${custom}）` : '自定义（未填写描述）'
    }
    return instruction.trim() ? `${tone}（${instruction.trim()}）` : tone
  }

  const saveVersion = (): void => {
    if (!manuscript.trim()) return
    const nextNumber = versionCounter + 1
    const version: LocalVersion = {
      id: `voice-local-${nextNumber}`,
      label: `版本 ${nextNumber}`,
      savedAt: Date.now(),
      manuscript,
      dubMode,
      tone,
      instruction,
      rate,
      volume,
      pitch,
    }
    setVersionCounter(nextNumber)
    setVersions((previous) => [version, ...previous])
    setStatusMessage(
      `已保存「${version.label}」到本次会话的本地版本（仅内存，刷新后丢失；不会生成音频或上传）。`,
    )
  }

  const restoreVersion = (version: LocalVersion): void => {
    setManuscript(version.manuscript)
    setUndoStack((stack) => [...stack.slice(-19), manuscript])
    setDubMode(version.dubMode)
    setTone(version.tone)
    setInstruction(version.instruction)
    setRate(version.rate)
    setVolume(version.volume)
    setPitch(version.pitch)
    setPageView('work')
    setStatusMessage(`已恢复「${version.label}」的本地文稿与参数；仍未连接音频合成服务。`)
    notify(actions, `已恢复本地版本「${version.label}」。`, 'info')
  }

  const removeVersion = (version: LocalVersion): void => {
    setVersions((previous) => previous.filter((item) => item.id !== version.id))
    setStatusMessage(`已删除本地版本「${version.label}」。`)
  }

  const buildDraftText = (): string => {
    const lines = [
      '【配音工坊 · 本地草稿】',
      `配音方式：${dubMode === 'advanced' ? '高级配音（拆段规划）' : '初级配音（直接合成）'}`,
      `参考音色：未指定（未连接音色目录）`,
      `语气底色：${toneLabel()}`,
      `语速：${rate.toFixed(1)}×`,
      `音量：${volume}`,
      `音调：${pitch.toFixed(1)}×`,
      `文稿（${charCount} 字，约 ${formatMmSs(estSeconds)}）：`,
      manuscript.trim(),
    ]
    if (dubMode === 'advanced') {
      lines.push(`拆段后自动合成（本地偏好）：${skipConfirm ? '是' : '否'}`)
    }
    if (context?.projectName) lines.push(`项目：${context.projectName}`)
    if (context?.spaceId) lines.push(`空间：${context.spaceId}`)
    if (personas.length) lines.push(`关联人设：${personas.map((item) => item.label).join('、')}`)
    if (products.length) lines.push(`关联产品：${products.map((item) => item.label).join('、')}`)
    lines.push('说明：第一阶段未连接音频合成，以上仅为用户在本页编辑的草稿与本地参数。')
    return lines.join('\n')
  }

  const handleStart = async (): Promise<void> => {
    if (!canHandoff) {
      notify(actions, '当前宿主未提供「带到 AI 对话」入口，待接入 AI 对话。', 'info')
      return
    }
    if (!manuscript.trim()) {
      setStatusMessage('文稿为空：请先输入需要配音的文稿，再带到 AI 对话。')
      notify(actions, '请先输入配音文稿。', 'error')
      return
    }
    setHandoffBusy(true)
    setStatusMessage('正在把配音草稿带到 AI 对话…')
    const ok = await handoffDraft(actions, {
      pageId: PAGE_ID,
      methodId: dubMode === 'advanced' ? 'voice-dub-advanced' : 'voice-tts-direct',
      title: dubMode === 'advanced' ? '配音工坊 · 高级配音草稿' : '配音工坊 · 初级配音草稿',
      draftText: buildDraftText(),
      context,
      mode: 'generate',
    })
    setHandoffBusy(false)
    if (ok) {
      setStatusMessage(
        '已将配音草稿带到 AI 对话；请在官方对话中确认，不会自动发送或合成音频。',
      )
      notify(actions, '已带到 AI 对话，请确认后发送。', 'info')
    } else {
      setStatusMessage('未能带到 AI 对话：交接入口不可用或被拒绝，草稿仍保留在本页。')
      notify(actions, '未能带到 AI 对话，请稍后重试。', 'error')
    }
  }

  const tabs: readonly { readonly id: PageView; readonly label: string }[] = [
    { id: 'work', label: '创作' },
    { id: 'history', label: '历史' },
    { id: 'voices', label: '音色管理' },
  ]
  const actionLabel = dubMode === 'advanced' ? '开始拆段' : '开始配音'
  const ctaLabel = canHandoff
    ? `${actionLabel} · 带到 AI 对话`
    : `${actionLabel}（待接入 AI 对话）`
  const ctaTitle = !canHandoff
    ? '待接入 AI 对话：当前宿主未提供带到对话入口'
    : !manuscript.trim()
      ? '请先输入配音文稿'
      : '把当前配音草稿带到 AI 对话确认'
  const flowStages =
    dubMode === 'advanced'
      ? [
          { id: 'check', label: '文稿校验', detail: '检查字数上限与空白，不做模型调用' },
          { id: 'plan', label: '智能拆段', detail: '按口播结构规划分段（待接入）' },
          { id: 'tts', label: '分段配音', detail: '逐段合成与试听（待接入）' },
          { id: 'merge', label: '合并成片', detail: '拼接音频并导出（待接入）' },
        ]
      : [
          { id: 'check', label: '文稿校验', detail: '检查字数上限与空白，不做模型调用' },
          { id: 'tts', label: '配音合成', detail: '按参考音色与参数合成（待接入）' },
          { id: 'export', label: '成片输出', detail: '试听与导出（待接入）' },
        ]

  return (
    <RestoredRoot pageId={PAGE_ID} className="rv-root">
      <RestoredHeader
        title="配音工坊"
        onBack={actions?.onBack}
        leading={
          <div className="rv-view-tabs no996-topbarSeg" role="tablist" aria-label="配音页视图">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`${uid}-tab-${tab.id}`}
                aria-selected={pageView === tab.id}
                aria-controls={`${uid}-panel-${tab.id}`}
                className="rv-view-tab"
                data-active={pageView === tab.id ? 'true' : undefined}
                onClick={() => setPageView(tab.id)}
              >
                <span>{tab.label}</span>
                {tab.id === 'history' && versions.length > 0 ? (
                  <span className="rv-tab-badge">{versions.length}</span>
                ) : null}
              </button>
            ))}
          </div>
        }
        compact={
          <RestoredSelect
            variant="topbar"
            ariaLabel="配音页视图"
            value={pageView}
            options={tabs.map((tab) => ({ value: tab.id, label: tab.label }))}
            onChange={(value) => setPageView(value as PageView)}
          />
        }
      />

      <RestoredBody defaultWidth={1360} minWidth={840}>
      {pageView === 'work' ? (
        <div
          className="rv-panel"
          role="tabpanel"
          id={`${uid}-panel-work`}
          aria-labelledby={`${uid}-tab-work`}
        >
          <div className="rv-context" aria-label="本页上下文">
            <span className="rv-context__label">本页上下文</span>
            <span className="rv-chip">项目：{projectLabel}</span>
            <span className="rv-chip">{spaceLabel}</span>
            <span className="rv-chip">
              人设：{personas.length ? personas.map((item) => item.label).join('、') : '未关联'}
            </span>
            <span className="rv-chip">
              产品：{products.length ? products.map((item) => item.label).join('、') : '未关联'}
            </span>
            <span className="rv-chip">
              素材：{materials.length ? materials.map((item) => item.label).join('、') : '未关联'}
            </span>
            <span className="rv-context__note">仅本地引用，不上传、不写入</span>
          </div>

          <div className="rv-workspace">
            <div className="rv-editor-col">
              <section className="rv-card rv-ms-card" aria-label="配音文稿">
                <div className="rv-ms-editor-wrap">
                  <textarea
                    id={`${uid}-manuscript`}
                    className="rv-ms-textarea"
                    value={manuscript}
                    onChange={(event) => updateManuscript(event.target.value)}
                    maxLength={TTS_INPUT_MAX}
                    placeholder="请在这里输入朗读文稿或粘贴文稿。"
                    aria-label="配音文稿"
                    aria-describedby={`${uid}-count`}
                    spellCheck={false}
                  />
                </div>

                {toolsOpen ? (
                  <div
                    id={`${uid}-tools`}
                    className="rv-ms-tools"
                    role="group"
                    aria-label="文稿工具（仅本地处理）"
                  >
                    <button
                      type="button"
                      className="rv-tool-btn"
                      onClick={() => updateManuscript(DEMO_MANUSCRIPT)}
                    >
                      <Glyph name="sparkle" size={14} />
                      <span>填入示例文稿</span>
                    </button>
                    <button
                      type="button"
                      className="rv-tool-btn"
                      onClick={() =>
                        updateManuscript(
                          manuscript.replace(/^(?=[^\r\n]*\S)[ \t\u3000]*/gm, '　　'),
                        )
                      }
                      disabled={!manuscript.trim()}
                    >
                      <Glyph name="align-left" size={14} />
                      <span>自动缩进</span>
                    </button>
                    <button
                      type="button"
                      className="rv-tool-btn"
                      onClick={() =>
                        updateManuscript(
                          manuscript
                            .split(/\r\n|\n|\r/)
                            .filter((line) => line.trim())
                            .join('\n'),
                        )
                      }
                      disabled={!manuscript.trim()}
                    >
                      <Glyph name="eraser" size={14} />
                      <span>去除空行</span>
                    </button>
                    <button
                      type="button"
                      className="rv-tool-btn"
                      onClick={() => updateManuscript(sanitizeMarkdown(manuscript))}
                      disabled={!manuscript.trim()}
                    >
                      <Glyph name="file" size={14} />
                      <span>清理 Markdown 符号</span>
                    </button>
                    <button
                      type="button"
                      className="rv-tool-btn"
                      onClick={undoManuscript}
                      disabled={undoStack.length === 0}
                    >
                      <Glyph name="undo" size={14} />
                      <span>撤销上一步</span>
                    </button>
                    <button
                      type="button"
                      className="rv-tool-btn rv-tool-btn--danger"
                      onClick={() => updateManuscript('')}
                      disabled={!manuscript}
                    >
                      <Glyph name="trash" size={14} />
                      <span>清空文稿</span>
                    </button>
                  </div>
                ) : null}

                <div className="rv-ms-bar">
                  <button
                    type="button"
                    className="rv-ms-btn"
                    aria-expanded={toolsOpen}
                    aria-controls={`${uid}-tools`}
                    onClick={() => setToolsOpen((open) => !open)}
                  >
                    <Glyph name="align-left" size={14} />
                    <span>文稿工具</span>
                    <Glyph name={toolsOpen ? 'chevron-up' : 'chevron-down'} size={14} />
                  </button>
                  <button
                    type="button"
                    className="rv-ms-btn"
                    onClick={saveVersion}
                    disabled={!manuscript.trim()}
                    title={
                      manuscript.trim()
                        ? '保存到本次会话的本地版本（仅内存）'
                        : '请先输入文稿'
                    }
                  >
                    <Glyph name="save" size={14} />
                    <span>保存本地版本</span>
                  </button>
                  <span className="rv-ms-spacer" />
                  <span className="rv-ms-count" id={`${uid}-count`}>
                    {formatCount(charCount)} / {formatCount(TTS_INPUT_MAX)} 字 · 约{' '}
                    {formatMmSs(estSeconds)}
                  </span>
                </div>

                <div
                  className="rv-player-bar"
                  role="group"
                  aria-label="试听预览：未连接音频合成服务"
                  data-no-audio="true"
                >
                  <button
                    type="button"
                    className="rv-player-play"
                    disabled
                    aria-label="试听（待接入音频合成）"
                    title="未连接音频合成服务，无法试听或播放"
                  >
                    <Glyph name="play" size={18} />
                  </button>
                  <div className="rv-player-meta">
                    <b>试听预览</b>
                    <small>未连接音频合成 · 暂无音频（视觉占位）</small>
                  </div>
                  <div className="rv-player-time">
                    <span>--:--</span> / <span>--:--</span>
                  </div>
                </div>
              </section>
            </div>

            <RestoredColumnDivider
              className="rv-dock-divider"
              label="调整配音文稿与设置栏宽度"
              previewSelector=".rv-dock"
              widthVariable="--rv-dock-width"
              defaultWidth={320}
              minWidth={280}
              maxWidth={420}
              minMainWidth={480}
              invert
            />

            <aside className="rv-card rv-dock" aria-label="配音设置">
              <div className="rv-dock-tabs no996-seg no996-seg--fill" role="tablist" aria-label="配音方式">
                <button
                  type="button"
                  role="tab"
                  aria-selected={dubMode === 'direct'}
                  aria-controls={`${uid}-dock-body`}
                  className="rv-dock-tab"
                  data-active={dubMode === 'direct' ? 'true' : undefined}
                  onClick={() => setDubMode('direct')}
                >
                  初级配音
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={dubMode === 'advanced'}
                  aria-controls={`${uid}-dock-body`}
                  className="rv-dock-tab"
                  data-active={dubMode === 'advanced' ? 'true' : undefined}
                  onClick={() => setDubMode('advanced')}
                >
                  高级配音
                </button>
              </div>

              <div className="rv-dock-body" id={`${uid}-dock-body`} role="tabpanel">
                <div className="rv-picker">
                  <div className="rv-picker-head">
                    <h3>{dubMode === 'advanced' ? '全局音色' : '音色选择'}</h3>
                    <button
                      type="button"
                      className="rv-clone-entry"
                      disabled
                      title="克隆我的声音（待接入）：第一阶段不录音、不上传、不创建音色"
                    >
                      <span className="rv-hot" aria-hidden="true">
                        HOT
                      </span>
                      <Glyph name="mic" size={13} />
                      <span>克隆我的声音</span>
                    </button>
                  </div>
                  <div
                    className="rv-picker-empty"
                    role="group"
                    aria-label="音色列表"
                    aria-describedby={`${uid}-voice-empty`}
                  >
                    <div className="rv-picker-empty__icon" aria-hidden="true">
                      <Glyph name="volume" size={18} />
                    </div>
                    <div>
                      <b id={`${uid}-voice-empty`}>暂无可用参考音色</b>
                      <small>
                        未连接音色目录：平台音色与克隆音色均不可用，不能试听或选择音色。
                      </small>
                    </div>
                  </div>
                </div>

                <section
                  className={`rv-settings${settingsCollapsed ? ' is-collapsed' : ''}`}
                  aria-label="高级设置"
                >
                  <div className="rv-settings-head">
                    <h3>高级设置</h3>
                    <button
                      type="button"
                      className="rv-collapse-btn"
                      aria-expanded={!settingsCollapsed}
                      aria-controls={`${uid}-settings-body`}
                      aria-label={settingsCollapsed ? '展开高级设置' : '收起高级设置'}
                      title={settingsCollapsed ? '展开高级设置' : '收起高级设置'}
                      onClick={() => setSettingsCollapsed((collapsed) => !collapsed)}
                    >
                      <Glyph name={settingsCollapsed ? 'chevron-up' : 'chevron-down'} size={16} />
                    </button>
                  </div>
                  <div className="rv-settings-body" id={`${uid}-settings-body`}>
                    {dubMode === 'direct' ? (
                      <div className="rv-field">
                        <label htmlFor={`${uid}-tone`}>语气底色</label>
                        <RestoredSelect
                          variant="field"
                          id={`${uid}-tone`}
                          ariaLabel="语气底色"
                          value={tone}
                          options={[
                            ...TONE_PRESETS.map((preset) => ({
                              value: preset.label,
                              label: preset.label,
                            })),
                            { value: CUSTOM_TONE, label: CUSTOM_TONE },
                          ]}
                          onChange={handleToneChange}
                        />
                        {tone === CUSTOM_TONE ? (
                          <input
                            type="text"
                            className="rv-input"
                            value={instruction}
                            maxLength={100}
                            aria-label="自定义语气描述"
                            placeholder="输入自定义语气描述…"
                            onChange={(event) => {
                              setTone(CUSTOM_TONE)
                              setInstruction(event.target.value)
                            }}
                          />
                        ) : (
                          <small className="rv-field-hint">
                            本地语气底色：{instruction || '默认自然语气'}；仅随草稿记录。
                          </small>
                        )}
                      </div>
                    ) : null}

                    <div className="rv-sliders">
                      <div className="rv-slider-item">
                        <label htmlFor={`${uid}-rate`}>语速</label>
                        <input
                          id={`${uid}-rate`}
                          type="range"
                          min={RATE.min}
                          max={RATE.max}
                          step={RATE.step}
                          value={rate}
                          style={rangeFill(rate, RATE.min, RATE.max)}
                          onChange={(event) => setRate(Number(event.target.value))}
                        />
                        <output htmlFor={`${uid}-rate`}>{rate.toFixed(1)}×</output>
                      </div>
                      <div className="rv-slider-item">
                        <label htmlFor={`${uid}-volume`}>音量</label>
                        <input
                          id={`${uid}-volume`}
                          type="range"
                          min={VOLUME.min}
                          max={VOLUME.max}
                          step={VOLUME.step}
                          value={volume}
                          style={rangeFill(volume, VOLUME.min, VOLUME.max)}
                          onChange={(event) => setVolume(Number(event.target.value))}
                        />
                        <output htmlFor={`${uid}-volume`}>{volume}</output>
                      </div>
                      <div className="rv-slider-item">
                        <label htmlFor={`${uid}-pitch`}>音调</label>
                        <input
                          id={`${uid}-pitch`}
                          type="range"
                          min={PITCH.min}
                          max={PITCH.max}
                          step={PITCH.step}
                          value={pitch}
                          style={rangeFill(pitch, PITCH.min, PITCH.max)}
                          onChange={(event) => setPitch(Number(event.target.value))}
                        />
                        <output htmlFor={`${uid}-pitch`}>{pitch.toFixed(1)}×</output>
                      </div>
                    </div>

                    {dubMode === 'advanced' ? (
                      <div className="rv-toggle-row">
                        <span id={`${uid}-skip-label`}>拆段后自动合成</span>
                        <div
                          className="rv-capsule"
                          role="group"
                          aria-labelledby={`${uid}-skip-label`}
                        >
                          <button
                            type="button"
                            className="rv-capsule__btn"
                            data-active={!skipConfirm ? 'true' : undefined}
                            aria-pressed={!skipConfirm}
                            onClick={() => setSkipConfirm(false)}
                          >
                            否
                          </button>
                          <button
                            type="button"
                            className="rv-capsule__btn"
                            data-active={skipConfirm ? 'true' : undefined}
                            aria-pressed={skipConfirm}
                            onClick={() => setSkipConfirm(true)}
                          >
                            是
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </section>

                <div className="rv-dock-footer">
                  <button
                    type="button"
                    className="rv-cta"
                    disabled={!canHandoff || handoffBusy || !manuscript.trim()}
                    onClick={() => void handleStart()}
                    title={ctaTitle}
                  >
                    {handoffBusy ? <Glyph name="wave" size={16} /> : null}
                    <span>{handoffBusy ? '正在带到 AI 对话…' : ctaLabel}</span>
                  </button>
                  <small className="rv-cta-hint">
                    {canHandoff
                      ? '只带到官方对话确认，不自动发送、不生成音频'
                      : '执行按钮已停用：待接入 AI 对话'}
                  </small>
                </div>
              </div>
            </aside>
          </div>

          <section className="rv-card rv-flow" aria-labelledby={`${uid}-flow-title`}>
            <div className="rv-flow__head">
              <div>
                <h3 id={`${uid}-flow-title`}>配音流程</h3>
                <p>
                  当前为{dubMode === 'advanced' ? '高级配音' : '初级配音'}
                  的流程结构；所有节点均未执行，仅作本地草稿预览。
                </p>
              </div>
              <span className="rv-pill rv-pill--warn">未连接 · 待接入</span>
            </div>
            <ol className="rv-flow__track" aria-label="配音流程节点（全部待接入）">
              {flowStages.map((stage, index) => (
                <li key={stage.id} className="rv-flow__node" data-state="pending">
                  <span className="rv-flow__index" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="rv-flow__copy">
                    <b>{stage.label}</b>
                    <small>{stage.detail}</small>
                  </div>
                  <span className="rv-pill">待接入</span>
                </li>
              ))}
            </ol>
          </section>

          <div className="rv-foot">
            <p className="rv-notice" data-handoff={canHandoff ? 'ready' : 'unavailable'}>
              {canHandoff
                ? '已提供「带到 AI 对话」：点击执行按钮只会把当前文稿与参数草稿交给官方对话确认，不会自动发送或合成音频。'
                : '当前宿主未提供「带到 AI 对话」入口：执行按钮已停用（待接入 AI 对话），仍可编辑文稿、调整本地参数并保存本地版本。'}
            </p>
            <p
              className="rv-status"
              role="status"
              aria-live="polite"
              data-empty={statusMessage ? 'false' : 'true'}
            >
              {statusMessage || '尚无操作提示。'}
            </p>
          </div>
        </div>
      ) : null}

      {pageView === 'history' ? (
        <div
          className="rv-panel"
          role="tabpanel"
          id={`${uid}-panel-history`}
          aria-labelledby={`${uid}-tab-history`}
        >
          <section className="rv-card rv-history-card" aria-labelledby={`${uid}-history-title`}>
            <div className="rv-section-head">
              <div>
                <h2 id={`${uid}-history-title`}>生成历史</h2>
                <p>
                  主分支会在本机浏览器保存生成记录；当前阶段未连接音频合成与任务服务，不保存或伪造真实生成记录。
                </p>
              </div>
              <button
                type="button"
                className="rv-btn-outline"
                onClick={() => setPageView('work')}
              >
                返回创作
              </button>
            </div>
            <div className="rv-empty">
              <div className="rv-empty__icon" aria-hidden="true">
                <Glyph name="history" size={22} />
              </div>
              <h3>暂无真实生成记录</h3>
              <p>
                生成完成后的语音会出现在这里；当前未连接音频合成服务，不会显示示例音频、进度或下载。
              </p>
            </div>
          </section>

          <section className="rv-card rv-history-card" aria-labelledby={`${uid}-versions-title`}>
            <div className="rv-section-head">
              <div>
                <h2 id={`${uid}-versions-title`}>本地版本（仅本次会话）</h2>
                <p>
                  保存的是文稿、语气与参数快照，仅存内存；刷新或关闭后丢失，不会保存音频或上传。
                </p>
              </div>
              <span className="rv-pill">{versions.length} 个版本</span>
            </div>
            {versions.length === 0 ? (
              <div className="rv-empty rv-empty--compact">
                <h3>还没有保存本地版本</h3>
                <p>
                  在「创作」页编辑文稿后点击「保存本地版本」；每个版本只记录本地文稿与参数。
                </p>
                <div className="rv-empty__actions">
                  <button
                    type="button"
                    className="rv-btn-outline"
                    onClick={() => setPageView('work')}
                  >
                    去创作页编辑
                  </button>
                </div>
              </div>
            ) : (
              <ul className="rv-versions">
                {versions.map((version) => (
                  <li key={version.id} className="rv-version">
                    <div className="rv-version__meta">
                      <div>
                        <b>{version.label}</b>
                        <span className="rv-pill">
                          {version.dubMode === 'advanced' ? '高级配音' : '初级配音'}
                        </span>
                      </div>
                      <small>
                        {formatClock(version.savedAt)} · {version.manuscript.length} 字 ·{' '}
                        {version.tone === CUSTOM_TONE && version.instruction.trim()
                          ? `自定义（${version.instruction.trim()}）`
                          : version.tone}
                        {' · '}语速 {version.rate.toFixed(1)}× · 音量 {version.volume} · 音调{' '}
                        {version.pitch.toFixed(1)}×
                      </small>
                    </div>
                    <p className="rv-version__text">
                      {version.manuscript.trim() || '（空文稿）'}
                    </p>
                    <div className="rv-version__ops">
                      <button
                        type="button"
                        className="rv-btn-outline"
                        aria-label={`恢复${version.label}`}
                        onClick={() => restoreVersion(version)}
                      >
                        恢复此版本
                      </button>
                      <button
                        type="button"
                        className="rv-btn-ghost"
                        aria-label={`删除${version.label}`}
                        onClick={() => removeVersion(version)}
                      >
                        删除
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {pageView === 'voices' ? (
        <div
          className="rv-panel"
          role="tabpanel"
          id={`${uid}-panel-voices`}
          aria-labelledby={`${uid}-tab-voices`}
        >
          <section className="rv-card rv-voices-card" aria-labelledby={`${uid}-voices-title`}>
            <div className="rv-section-head">
              <div>
                <h2 id={`${uid}-voices-title`}>我的音色</h2>
                <p>
                  在此试听、重命名或删除已复刻的音色。平台预设音色不在此列表，配音页可直接选用。
                </p>
              </div>
              <button
                type="button"
                className="rv-btn-outline"
                disabled
                title="待接入：未连接音色目录，无法刷新音色列表"
              >
                刷新列表（待接入）
              </button>
            </div>
            <div className="rv-empty">
              <div className="rv-empty__icon" aria-hidden="true">
                <Glyph name="mic" size={22} />
              </div>
              <h3>未连接音色目录</h3>
              <p>
                当前没有可用的参考音色或克隆音色；本页不会显示示例音色、虚构声音样本或试听音频。
              </p>
              <div className="rv-empty__actions">
                <button
                  type="button"
                  className="rv-btn-outline"
                  disabled
                  title="待接入：第一阶段不录音、不上传、不创建音色"
                >
                  去克隆声音（待接入）
                </button>
                <button
                  type="button"
                  className="rv-btn-ghost"
                  onClick={() => setPageView('work')}
                >
                  返回创作
                </button>
              </div>
            </div>
            <div className="rv-voices-ref">
              <h3>参考音色</h3>
              <p>
                参考音色由宿主提供；当前宿主未连接音色目录，列表为空，试听与选择均不可用。
              </p>
            </div>
          </section>
        </div>
      ) : null}
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredVoiceStudio
