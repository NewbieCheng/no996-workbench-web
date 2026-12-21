/**
 * 配音工坊：主分支观感（官方 AI 文本执行 + 空间业务存储）。
 *
 * 保留 manuscript card、right dock、preview bar、workflow panel、history 等
 * 结构。主按钮通过 `context.execution.submit` 直接执行官方文本任务，只产出
 * 可编辑的口播文稿/拆段文本方案，不合成音频、不上传、不显示假试听；音频
 * 合成、参考音色、克隆与试听等未接入能力继续如实标注为「待接入」。
 * `handoffDraft` 仅作为次级显式「仅带到 AI 对话」入口保留。
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import type { StudioExecutionInput, StudioPageProps } from '../types.ts'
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
import {
  StudioHistoryView,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import sharedCss from './shared/restored.css'
import voiceCss from './voice.css'
import { submitStudioAction } from '../studio-action.ts'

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

interface VoiceDraft {
  readonly manuscript: string
  readonly dubMode: DubMode
  readonly tone: string
  readonly instruction: string
  readonly rate: number
  readonly volume: number
  readonly pitch: number
  readonly skipConfirm: boolean
}

type VoiceRunState = 'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'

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

function rangeFill(value: number, min: number, max: number): CSSProperties {
  const pct =
    max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0
  return { '--rv-range-fill': `${pct}%` } as CSSProperties
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback
}

function normalizeVoiceDraft(raw: unknown): VoiceDraft {
  const value = raw && typeof raw === 'object' ? (raw as Partial<VoiceDraft>) : {}
  const toneValue =
    typeof value.tone === 'string' &&
    (TONE_PRESETS.some((preset) => preset.label === value.tone) || value.tone === CUSTOM_TONE)
      ? value.tone
      : '自然'
  return {
    manuscript: typeof value.manuscript === 'string' ? value.manuscript.slice(0, TTS_INPUT_MAX) : '',
    dubMode: value.dubMode === 'advanced' ? 'advanced' : 'direct',
    tone: toneValue,
    instruction: typeof value.instruction === 'string' ? value.instruction.slice(0, 100) : '',
    rate: Math.round(clampNumber(value.rate, RATE.min, RATE.max, RATE.default) * 10) / 10,
    volume: Math.round(clampNumber(value.volume, VOLUME.min, VOLUME.max, VOLUME.default)),
    pitch: Math.round(clampNumber(value.pitch, PITCH.min, PITCH.max, PITCH.default) * 10) / 10,
    skipConfirm: Boolean(value.skipConfirm),
  }
}

function voiceTitleOf(data: VoiceDraft): string {
  const firstLine = data.manuscript
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean)
  return firstLine ? firstLine.slice(0, 30) : '配音文稿草稿'
}

function voiceSummaryOf(data: VoiceDraft): string {
  const toneText =
    data.tone === CUSTOM_TONE && data.instruction.trim()
      ? `自定义（${data.instruction.trim()}）`
      : data.tone
  return `${data.manuscript.length} 字 · ${data.dubMode === 'advanced' ? '高级配音' : '初级配音'} · ${toneText}`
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
  useStudioDeliveryHistoryFocus('voice', () => setPageView('history'))
  const history = useStudioHistory<VoiceDraft>(context, 'voice')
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
  const [handoffBusy, setHandoffBusy] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [runState, setRunState] = useState<VoiceRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [composing, setComposing] = useState(false)

  const canHandoff = typeof actions?.bringToConversation === 'function'
  const studioReady = context?.execution?.status().state === 'ready'
  const charCount = manuscript.length
  const estSeconds = estimateSpeechSeconds(charCount, rate)
  const projectLabel =
    context?.projectName?.trim() || (context?.projectId ? '已关联项目' : '未选择项目')
  const spaceLabel = context?.spaceId ? `空间 ${context.spaceId}` : '未指定空间'
  const personas = context?.personas ?? []
  const products = context?.products ?? []
  const materials = context?.materials ?? []

  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: VoiceDraft } | null>(null)
  historyRef.current = history

  const snapshot = useMemo<VoiceDraft>(() => ({
    manuscript,
    dubMode,
    tone,
    instruction,
    rate,
    volume,
    pitch,
    skipConfirm,
  }), [manuscript, dubMode, tone, instruction, rate, volume, pitch, skipConfirm])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestDraft = useRef(snapshotJson)
  latestDraft.current = snapshotJson
  const actionId = dubMode === 'advanced' ? 'voice:split' : 'voice:rewrite'
  const initialSnapshotJsonRef = useRef(snapshotJson)

  const applyDraft = useCallback((raw: unknown): VoiceDraft => {
    const next = normalizeVoiceDraft(raw)
    setManuscript(next.manuscript)
    setDubMode(next.dubMode)
    setTone(next.tone)
    setInstruction(next.instruction)
    setRate(next.rate)
    setVolume(next.volume)
    setPitch(next.pitch)
    setSkipConfirm(next.skipConfirm)
    setUndoStack([])
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (
    json: string,
    data: VoiceDraft,
    source?: StudioHistoryEntry<VoiceDraft>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          'voice:current',
          voiceTitleOf(currentData),
          currentData,
          voiceSummaryOf(currentData),
          source,
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
      }
      return allOk
    } finally {
      savePendingRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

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

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    if (!snapshot.manuscript.trim()) {
      notify(actions, '请先输入配音文稿再保存版本。', 'warning')
      return
    }
    const saved = await historyRef.current.save(
      voiceTitleOf(snapshot),
      snapshot,
      voiceSummaryOf(snapshot),
      { kind: 'manual' },
    )
    if (saved) {
      const note = context?.studioStorage
        ? '已保存当前文稿与参数到业务历史。'
        : '当前预览未连接业务存储，记录仅保留在本次会话内存中。'
      setStatusMessage(note)
      notify(actions, note, context?.studioStorage ? 'ok' : 'warning')
    } else {
      setStatusMessage('保存失败，当前文稿仍保留在页面，请稍后重试。')
      notify(actions, '保存失败，当前内容仍保留，请稍后重试。', 'error')
    }
  }, [actions, context?.studioStorage, snapshot])

  const restoreEntry = (entry: StudioHistoryEntry<VoiceDraft>): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setPageView('work')
    setStatusMessage('已恢复为当前页面副本；原历史版本保持不变。')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<VoiceDraft>): Promise<void> => {
    const adopted = normalizeVoiceDraft(entry.data)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      voiceTitleOf(adopted),
      adopted,
      `${voiceSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setPageView('work')
    setStatusMessage(ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<VoiceDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '配音工坊 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<VoiceDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeVoiceDraft(entry.data)
    const text = old.manuscript.trim()
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文稿内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选文稿放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选文稿，请在官方输入框粘贴后由你发送。'
          : '未能引用所选文稿，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  /* ---------- 官方 AI 直接执行（仅文本，不合成音频） ---------- */

  const handleRun = async (): Promise<void> => {
    if (runState === 'running') return
    if (!manuscript.trim()) {
      notify(actions, '请先输入配音文稿或要点。', 'warning')
      return
    }
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口，可先手写或仅带到对话。', 'warning')
      return
    }
    if (adapter.status().state !== 'ready') {
      notify(actions, adapter.status().reason || '当前空间尚未配置可用模型。', 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage(dubMode === 'advanced' ? '正在生成拆段文本方案…' : '正在改写口播文稿文本…')
    const topic =
      manuscript
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find(Boolean)
        ?.slice(0, 60) || '配音文稿'
    const productText = products
      .map((item) => `${item.label}${item.version ? `（${item.version}）` : ''}`)
      .join('、')
    const personaText = personas
      .map((item) => `${item.label}${item.version ? `（${item.version}）` : ''}`)
      .join('、')
    const params: Record<string, string> = {
      dubMode: dubMode === 'advanced' ? 'advanced' : 'direct',
      tone,
      instruction: instruction.trim(),
      rate: rate.toFixed(1),
      volume: String(volume),
      pitch: pitch.toFixed(1),
      skipConfirm: skipConfirm ? 'true' : 'false',
      materials: materials
        .map((item) => `${item.label}${item.version ? `（${item.version}）` : ''}`)
        .join('、'),
      projectName: context?.projectName?.trim() ?? '',
    }
    const goalLabelText =
      dubMode === 'advanced' ? '口播拆段规划（仅文本）' : '口播文稿改写（仅文本）'
    const form = {
      topic,
      productRefId: '',
      productText,
      personaRefId: '',
      personaText,
      goal: toneLabel(),
      platform: '文本文稿',
      params,
    }
    const input: StudioExecutionInput = {
      pageId: PAGE_ID,
      actionId,
      methodId: dubMode === 'advanced' ? 'voice-dub-advanced' : 'voice-tts-direct',
      mode: 'rewrite',
      form,
      product: null,
      persona: null,
      ...(materials.length > 0 ? { materials } : {}),
      goal: dubMode === 'advanced' ? 'split-script' : 'polish-script',
      goalLabel: goalLabelText,
      platform: '文本文稿',
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
      targetItemId: 'voice:manuscript',
      targetText: manuscript.trim(),
    }
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted || outcome.status === 'cancelled') {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有文稿保留。')
        notify(actions, '已取消本次执行。', 'info')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        setRunState('pending')
        const pendingMessage = outcome.message || outcome.error || '官方执行尚未完成回填，请稍后查看。'
        setRunMessage(pendingMessage)
        notify(actions, pendingMessage, 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const failure = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${failure}。现有文稿未改变。`)
        notify(actions, `执行失败：${failure}`, 'error')
        return
      }
      let resultText = typeof outcome.text === 'string' ? outcome.text.trim() : ''
      if (!resultText && Array.isArray(outcome.items)) {
        resultText = outcome.items
          .map((item) => (item && typeof item.text === 'string' ? item.text.trim() : ''))
          .filter(Boolean)
          .join('\n\n')
      }
      if (!resultText) {
        setRunState('error')
        setRunMessage('官方会话已完成，但没有可回填的有效文本；现有文稿未改变。')
        notify(actions, '没有可回填的有效文本，现有文稿未改变。', 'error')
        return
      }
      if (latestDraft.current!==snapshotJson || !window.confirm(`采用以下口播文本替换当前文稿？\n${resultText}`)) {
        setRunState('cancelled')
        setRunMessage('保留当前文稿，可在本次官方会话查看候选。')
        return
      }
      const bounded = resultText.slice(0, TTS_INPUT_MAX)
      setUndoStack((stack) => [...stack.slice(-19), manuscript])
      setManuscript(bounded)
      const nextSnapshot: VoiceDraft = { ...snapshot, manuscript: bounded }
      const source: StudioHistoryEntry<VoiceDraft>['source'] = {
        kind: 'ai',
        ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
        ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
        ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
        ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
      }
      const modeNote = dubMode === 'advanced' ? 'AI 拆段文本' : 'AI 改写文本'
      const draftOk = await historyRef.current.saveDraft(
        'voice:current',
        voiceTitleOf(nextSnapshot),
        nextSnapshot,
        `${voiceSummaryOf(nextSnapshot)} · ${modeNote}`,
        source,
      )
      if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextSnapshot)
      const saved = await historyRef.current.save(
        voiceTitleOf(nextSnapshot),
        nextSnapshot,
        `${voiceSummaryOf(nextSnapshot)} · ${modeNote}`,
        source,
      )
      const truncated = resultText.length > TTS_INPUT_MAX ? `（超出 ${TTS_INPUT_MAX} 字的部分已截断）` : ''
      const note = `已回填文本${truncated}；未合成音频。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${note}${savedNote}`)
      notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有文稿保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有文稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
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
    lines.push('说明：未连接音频合成，以上仅为用户在本页编辑的文稿与参数；带到对话也不代表已生成音频。')
    return lines.join('\n')
  }

  const handleHandoff = async (): Promise<void> => {
    if (!canHandoff) {
      notify(actions, '当前宿主未提供「仅带到 AI 对话」入口。', 'info')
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
        '仅已将配音草稿带到 AI 对话；请在官方对话中确认，不会自动发送或合成音频。',
      )
      notify(actions, '仅已带到 AI 对话，请确认后发送。', 'info')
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
  const flowStages =
    dubMode === 'advanced'
      ? [
          { id: 'check', label: '文稿校验', detail: '检查字数上限与空白，纯本地处理', state: 'local', stateLabel: '本地可用' },
          { id: 'plan', label: '拆段规划（仅文本）', detail: 'AI 生成可编辑的文本拆段方案，不合成音频', state: 'ai', stateLabel: '仅文本' },
          { id: 'tts', label: '分段配音', detail: '逐段语音合成与试听（待接入）', state: 'pending', stateLabel: '待接入' },
          { id: 'merge', label: '合并成片', detail: '拼接音频并导出（待接入）', state: 'pending', stateLabel: '待接入' },
        ]
      : [
          { id: 'check', label: '文稿校验', detail: '检查字数上限与空白，纯本地处理', state: 'local', stateLabel: '本地可用' },
          { id: 'script', label: '口播文稿（仅文本）', detail: 'AI 改写/润色可编辑文稿，不合成音频', state: 'ai', stateLabel: '仅文本' },
          { id: 'tts', label: '配音合成', detail: '按参考音色与参数合成（待接入）', state: 'pending', stateLabel: '待接入' },
          { id: 'export', label: '成片输出', detail: '试听与导出（待接入）', state: 'pending', stateLabel: '待接入' },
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
                {tab.id === 'history' && history.entries.length > 0 ? (
                  <span className="rv-tab-badge">{history.entries.length}</span>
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
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
        >
          {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
            <p role="alert" className="rv-notice" data-voice-persist-error="">
              草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
            </p>
          ) : null}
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
            <span className="rv-context__note">仅作草稿上下文，不上传素材、不自动注入资料</span>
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
                    onClick={() => void saveCurrentVersion()}
                    disabled={!manuscript.trim() || history.saving}
                    title={
                      !manuscript.trim()
                        ? '请先输入文稿'
                        : context?.studioStorage
                          ? '保存当前文稿与参数到当前空间的业务历史'
                          : '当前预览未连接业务存储，仅保存在本次会话内存'
                    }
                  >
                    <Glyph name="save" size={14} />
                    <span>{history.saving ? '正在保存…' : '保存版本'}</span>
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
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button
                      type="button"
                      className="rv-cta"
                      data-voice-primary=""
                      data-voice-run-state={runState}
                      disabled={!studioReady || runState === 'running' || !manuscript.trim()}
                      onClick={() => void handleRun()}
                      title={
                        !studioReady
                          ? context?.execution?.status().reason || '当前宿主未提供 AI 执行入口'
                          : !manuscript.trim()
                            ? '请先输入配音文稿或要点'
                            : '直接执行官方 AI 文本任务并回填文稿；不合成音频'
                      }
                    >
                      {runState === 'running' ? <Glyph name="wave" size={16} /> : null}
                      <span>
                        {runState === 'running'
                          ? '正在生成文本…'
                          : dubMode === 'advanced'
                            ? 'AI 生成拆段方案（仅文本）'
                            : 'AI 改写口播文稿（仅文本）'}
                      </span>
                    </button>
                    {runState === 'running' ? (
                      <button
                        type="button"
                        className="rv-btn-outline"
                        onClick={() => abortRef.current?.abort()}
                      >
                        取消执行
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="rv-btn-outline"
                      data-voice-handoff=""
                      disabled={!canHandoff || handoffBusy || runState === 'running' || !manuscript.trim()}
                      onClick={() => void handleHandoff()}
                      title="仅把当前文稿与参数草稿带到官方 AI 对话，不自动发送"
                    >
                      {handoffBusy ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                    </button>
                  </div>
                  <small className="rv-cta-hint">
                    {studioReady
                      ? 'AI 只生成/改写文本文稿，不合成音频、不上传、不自动发送'
                      : 'AI 执行未就绪，仍可手动编辑文稿或仅带到对话'}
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
                  流程：AI 仅产出文本，音频合成与试听未接入。
                </p>
              </div>
              <span className="rv-pill rv-pill--warn">未连接音频合成</span>
            </div>
            <ol className="rv-flow__track" aria-label="配音流程节点（文本可用，音频合成待接入）">
              {flowStages.map((stage, index) => (
                <li
                  key={stage.id}
                  className="rv-flow__node"
                  data-state={stage.state === 'pending' ? 'pending' : 'ready'}
                >
                  <span className="rv-flow__index" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="rv-flow__copy">
                    <b>{stage.label}</b>
                    <small>{stage.detail}</small>
                  </div>
                  <span className="rv-pill">{stage.stateLabel}</span>
                </li>
              ))}
            </ol>
          </section>

          {(runState !== 'idle' || !canHandoff || statusMessage) && (
            <div className="rv-foot">
              {runState !== 'idle' && runMessage ? (
                <p
                  className="rv-status"
                  role={runState === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                  data-voice-run-state={runState}
                >
                  {runMessage}
                </p>
              ) : null}
              {!canHandoff && <p className="rv-notice" data-handoff="unavailable">AI 对话暂不可用，仍可编辑文稿。</p>}
              {statusMessage && <p className="rv-status" role="status">{statusMessage}</p>}
            </div>
          )}
        </div>
      ) : null}

      {pageView === 'history' ? (
        <div
          className="rv-panel"
          role="tabpanel"
          id={`${uid}-panel-history`}
          aria-labelledby={`${uid}-tab-history`}
        >
          <StudioHistoryView
            pageLabel="配音工坊"
            entries={history.entries}
            status={history.status}
            error={history.error}
            saving={history.saving}
            conflict={history.conflict}
            onSaveCurrent={() => void saveCurrentVersion()}
            onRetry={() => void history.reload()}
            onRestore={restoreEntry}
            onAdopt={(entry) => void adoptEntry(entry)}
            onContinue={handleContinue}
            onReference={(entry) => void handleReference(entry)}
            onDelete={(id) => void handleDeleteEntry(id)}
            onClear={() => void handleClearHistory()}
          />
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
