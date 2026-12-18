/**
 * 短视频脚本 / 直播脚本 · 独立 UI 参考页。
 *
 * 页面内所有产品、素材、参考稿、结果和历史都是本地虚构样例，只在当前组件的 state 中切换。
 * 不导入旧 ScriptLabPage 的 components / agent / services，不发请求、不读写浏览器存储、
 * 不读取本机文件、不写入剪贴板、不创建或下载文件，也不使用 HTML 字符串注入。
 */
import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileCode,
  Flame,
  Link2,
  Maximize2,
  Mic,
  Network,
  PanelLeftClose,
  Paperclip,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings2,
  Sparkles,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { createPreviewNotice, demoProductList, previewFooterNote } from '../../../local/ui-reference/index.ts'
import {
  ADVANCED_SAMPLE_NOTE,
  FIELD_PRESETS,
  FLOW_SUMMARY_TEXT,
  GOAL_HINTS,
  GOAL_LABELS,
  HISTORY_EMPTY_TEXT,
  LIVE_GOALS,
  LIVE_STRUCTURE_PRESETS,
  MAX_CUSTOM_SEGMENTS,
  PLATFORM_HINTS,
  QUICK_REPLICA_LENGTH_OPTIONS,
  QUICK_RESULT_NOTE,
  QUICK_SAMPLE_FILE,
  QUICK_SAMPLE_VOICE_TEXT,
  QUICK_VIDEO_FRAMEWORKS,
  QUICK_VIDEO_PURPOSES,
  QUICK_WORK_EMPTY_TEXT,
  SAMPLE_PERSONA_NAME,
  SAMPLE_REFERENCE_TEXT,
  SCRIPT_PURPOSES,
  SCRIPT_WORKFLOW_STAGES,
  activeLivePresetId,
  alternateSpoken,
  analyzeReplicaText,
  buildQuickDraft,
  buildSampleResult,
  commitCustomSegments,
  configurationSignature,
  countFilledOptionalFields,
  createDefaultConfig,
  createInitialHistory,
  createPresetSampleConfig,
  createQuickWork,
  defaultCustomLabelsFor,
  durationOptionsFor,
  durationPartsFor,
  fillSampleDetails,
  formatTimecode,
  formatWordList,
  isHookSegment,
  materialsForPurpose,
  parseCustomSegments,
  parseWordList,
  pickQuickIdea,
  platformOptionsFor,
  previewSegmentsFor,
  purposeById,
  purposeStructureById,
  quickFrameworkById,
  quickFrameworkStructureText,
  quickPurposeById,
  quickSegmentsFor,
  quickStructureById,
  resolveStructureSegments,
  selectPurpose,
  selectStructurePreset,
  strengthLabel,
  validateAdvancedRequest,
  validateQuickRequest,
  videoTargetChars,
} from './model.ts'
import type {
  QuickDraft,
  QuickMaterial,
  QuickWork,
  ReferenceReviewItem,
  ReferenceScriptConfig,
  ReferenceScriptResult,
  ReferenceScriptSegment,
  ReplicaBreakdown,
  ReplicaLength,
  ScriptHistoryRecord,
  ScriptReferenceMode,
  VideoPurposeId,
} from './model.ts'
import './script-lab-reference.css'

/* ------------------------------------------------------------------ */
/* 页面本地只读选项（来自共享虚构样例，不修改共享对象）                     */
/* ------------------------------------------------------------------ */

type QuickProductOption = {
  id: string
  name: string
  ready: boolean
  description: string
  sellingPoints: string
}

const QUICK_PRODUCTS: QuickProductOption[] = demoProductList.map((product) => ({
  id: product.id,
  name: product.name,
  ready: product.status === 'ready',
  description: product.description,
  sellingPoints: product.sellingPoints.join('；'),
}))

const DEFAULT_QUICK_PRODUCT_ID = QUICK_PRODUCTS[0]?.id ?? ''

const EXAMPLE_PRODUCTS: Record<ScriptReferenceMode, string[]> = {
  video: ['AI超级助理', '山茶护手霜', '便携投影仪'],
  live: ['AI超级助理 · 企业版', '山茶护手霜礼盒', '云端颈椎靠枕'],
}

const STEP_META: Record<
  ScriptReferenceMode,
  Array<{ id: string; label: string; title: string; lead: string }>
> = {
  video: [
    {
      id: 'product',
      label: '写产品',
      title: '先写下要推的产品',
      lead: '只要一个名字就能开始，规格与结构在下一步。',
    },
    {
      id: 'spec',
      label: '定时长',
      title: '这条视频怎么拍？',
      lead: '已按常见短视频设好默认值，不改也能直接生成。人群和卖点可在下一步补充。',
    },
    {
      id: 'more',
      label: '补细节',
      title: '再补点信息，脚本更像你',
      lead: '以下均为选填。留空的内容由示例助手推断，已填写内容不会被覆盖。',
    },
  ],
  live: [
    {
      id: 'product',
      label: '写产品',
      title: '先写下要卖的产品',
      lead: '只要一个名字就能开始，场次与控场在下一步。',
    },
    {
      id: 'spec',
      label: '定场次',
      title: '这场直播怎么控？',
      lead: '时长与平台决定节奏；可使用固定五章，也可换直播模板或自定义环节。',
    },
    {
      id: 'more',
      label: '补控场',
      title: '再补点信息，脚本更像你',
      lead: '以下均为选填。留空的内容由示例助手推断，已填写内容不会被覆盖。',
    },
  ],
}

function omitKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record }
  delete next[key]
  return next
}

export default function ScriptLabReferencePage({ mode }: { mode: ScriptReferenceMode }) {
  return <ScriptLabReferenceInner key={mode} mode={mode} />
}

function ScriptLabReferenceInner({ mode }: { mode: ScriptReferenceMode }) {
  const isVideo = mode === 'video'
  const [view, setView] = useState<'work' | 'history'>('work')
  const [quickMode, setQuickMode] = useState(mode === 'video')
  const [historyLayout, setHistoryLayout] = useState<'cards' | 'list'>('cards')
  const [history, setHistory] = useState<ScriptHistoryRecord[]>(() => createInitialHistory(mode))

  const [config, setConfig] = useState<ReferenceScriptConfig>(() => createDefaultConfig(mode))
  const [result, setResult] = useState<ReferenceScriptResult | null>(null)
  const [resultKey, setResultKey] = useState(0)
  const [resultPersonaUsed, setResultPersonaUsed] = useState(false)
  const [edited, setEdited] = useState<Record<string, string>>({})
  const [altText, setAltText] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [step, setStep] = useState(0)
  const [previewCollapsed, setPreviewCollapsed] = useState(false)
  const [inputCollapsed, setInputCollapsed] = useState(false)
  const [personaId, setPersonaId] = useState<'none' | 'sample'>('none')
  const [prompterOpen, setPrompterOpen] = useState(false)
  const [canvasOpen, setCanvasOpen] = useState(false)
  const [customSegmentInput, setCustomSegmentInput] = useState('')
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [referenceItems, setReferenceItems] = useState<string[]>([])

  const [quickProductId, setQuickProductId] = useState(DEFAULT_QUICK_PRODUCT_ID)
  const [quickInput, setQuickInput] = useState('')
  const [quickMaterials, setQuickMaterials] = useState<QuickMaterial[]>([])
  const [quickLinkOpen, setQuickLinkOpen] = useState(false)
  const [quickLinkValue, setQuickLinkValue] = useState('')
  const [quickPurposeId, setQuickPurposeId] = useState<VideoPurposeId | ''>('')
  const [quickStructureId, setQuickStructureId] = useState('')
  const [quickFrameworkId, setQuickFrameworkId] = useState('')
  const [quickReplicaOpen, setQuickReplicaOpen] = useState(false)
  const [quickReplicaText, setQuickReplicaText] = useState('')
  const [quickReplicaLength, setQuickReplicaLength] = useState<ReplicaLength>('auto')
  const [quickBreakdown, setQuickBreakdown] = useState<ReplicaBreakdown | null>(null)
  const [quickDraft, setQuickDraft] = useState<QuickDraft | null>(null)
  const [quickError, setQuickError] = useState('')
  const [quickWorks, setQuickWorks] = useState<QuickWork[]>([])
  const [pickRound, setPickRound] = useState(0)
  const quickTextRef = useRef<HTMLTextAreaElement | null>(null)
  const quickSeqRef = useRef(1)
  const materialSeqRef = useRef(1)

  /* --------------------------- 派生值 --------------------------- */

  const activePurpose = purposeById(config.purpose)
  const activeStructures = isVideo && config.purpose ? purposeById(config.purpose)?.structures ?? [] : []
  const structureTileItems = isVideo
    ? activeStructures.map((structure) => ({
        id: structure.id,
        name: structure.name,
        summary: structure.summary,
        labels: structure.segments.map((segment) => segment.name),
        shares: structure.segments.map((segment) => segment.share),
        recommended: false,
      }))
    : LIVE_STRUCTURE_PRESETS.map((preset) => ({
        id: preset.id,
        name: preset.name,
        summary: '',
        labels: preset.segmentLabels,
        shares: preset.shares,
        recommended: Boolean(preset.recommended),
      }))
  const resolvedSegments = resolveStructureSegments(config)
  const previewSegments = previewSegmentsFor(config)
  const optionalFields = countFilledOptionalFields(config)
  const activeCustomLabels = config.structure.kind === 'custom' ? parseCustomSegments(config.structure.text) : []
  const activeLivePreset = activeLivePresetId(config)
  const stale = Boolean(result) && configurationSignature(config) !== configurationSignature(result.config)
  const hasBottomContent = Boolean(result)
  const liveOfferWarning =
    !isVideo &&
    !config.offer.trim() &&
    resolvedSegments.some((segment) => /福利|优惠|赠品|秒杀|限量/.test(segment.name))
  const activeStep = STEP_META[mode][step] ?? STEP_META[mode][0]
  const durations = durationOptionsFor(mode)
  const platforms = platformOptionsFor(mode)
  const platformHint = PLATFORM_HINTS[mode][config.platform]
  const durationLabel = durationPartsFor(config.durationSec, mode)
  const personaActive = personaId === 'sample'

  const quickProduct = QUICK_PRODUCTS.find((product) => product.id === quickProductId) ?? null
  const selectedQuickPurpose = quickPurposeById(quickPurposeId || undefined)
  const selectedQuickBuildPurpose = purposeById(quickPurposeId || undefined)
  const selectedQuickStructure = quickStructureById(quickPurposeId || undefined, quickStructureId)
  const selectedQuickBuildStructure = purposeStructureById(
    quickPurposeId || undefined,
    quickStructureId,
  )
  const selectedQuickFramework = quickFrameworkById(quickFrameworkId)

  const finalRound = result ? result.rounds.at(-1) : undefined
  const metricItems = result
    ? [
        {
          label: '预估平均留存',
          value: finalRound ? `${finalRound.averageRetention}%` : '—',
          hint: finalRound ? '目标 ≥ 70%' : '评审未返回',
        },
        { label: '转化力', value: finalRound ? `${finalRound.conversion}` : '—', hint: '0–100' },
        { label: '综合分', value: finalRound ? `${finalRound.composite}` : '—', hint: '留存与转化力各占一半' },
        {
          label: '字数',
          value: `${result.hardCheck.charCount}`,
          hint: isVideo ? `目标约 ${videoTargetChars(result.config.durationSec)} 字` : '口播总字数',
        },
        { label: '打磨轮次', value: `${result.rounds.length}`, hint: '示例流程只展示 1 轮' },
      ]
    : []

  /* --------------------------- 通用提示 --------------------------- */

  function announce(label: string, target?: string, effect?: string) {
    setNotice(
      createPreviewNotice(label, {
        ...(target ? { target } : {}),
        ...(effect ? { effect } : {}),
      }).text,
    )
  }

  /* --------------------------- 原版高级向导 --------------------------- */

  function patchConfig(patch: Partial<ReferenceScriptConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }))
  }

  function handleStepChange(next: number) {
    setStep(next)
    setError('')
  }

  function handleSelectPurpose(purposeId: VideoPurposeId) {
    if (!isVideo) return
    setConfig((prev) => selectPurpose(prev, purposeId))
    setError('')
  }

  function handleSelectStructure(presetId: string) {
    setConfig((prev) => selectStructurePreset(prev, presetId))
    setError('')
  }

  function handleSelectCustomStructure() {
    const labels =
      resolvedSegments.length >= 2 ? resolvedSegments.map((segment) => segment.name) : defaultCustomLabelsFor(mode)
    const next = commitCustomSegments(config, labels)
    setConfig(next)
    setError('')
  }

  function handleCommitCustom(labels: string[]) {
    const next = commitCustomSegments(config, labels)
    if (next === config) return
    setConfig(next)
    setError('')
  }

  function handleAddCustomSegment() {
    const value = customSegmentInput.trim()
    if (!value) return
    if (activeCustomLabels.includes(value) || activeCustomLabels.length >= MAX_CUSTOM_SEGMENTS[mode]) return
    handleCommitCustom([...activeCustomLabels, value])
    setCustomSegmentInput('')
  }

  function handleBackToTemplates() {
    if (isVideo) {
      const fallbackId = activeStructures[0]?.id
      if (fallbackId) handleSelectStructure(fallbackId)
      else patchConfig({ structure: { kind: 'auto' } })
      return
    }
    handleSelectStructure('live-five-chapter')
  }

  function handleUsePreset(field: 'intro' | 'audience' | 'sellingPoints' | 'pain', value: string) {
    if (field === 'intro') patchConfig({ intro: value })
    else if (field === 'audience') patchConfig({ audience: value })
    else if (field === 'sellingPoints') patchConfig({ sellingPoints: value })
    else patchConfig({ pain: value })
    setError('')
  }

  function renderFieldPresets(field: 'intro' | 'audience' | 'sellingPoints' | 'pain') {
    return (
      <span className="slr-presets">
        {FIELD_PRESETS[field].map((value, index) => (
          <button
            key={`${field}-${index}`}
            type="button"
            className="slr-preset"
            title={value}
            onClick={() => handleUsePreset(field, value)}
          >
            示例 {index + 1}
          </button>
        ))}
      </span>
    )
  }

  function handleFillSampleDetails() {
    setConfig(fillSampleDetails(config))
    setError('')
    announce('填入本步示例', config.product.trim() || undefined, '仅填入本地虚构样例，可继续修改。')
  }

  function handleAddReference() {
    const label = `示例参考资料 ${referenceItems.length + 1} · 产品资料摘录（虚构）.md`
    setReferenceItems((prev) => [...prev, label])
    announce('添加示例参考资料', label, '仅加入本地示例条目，未读取本机文件。')
  }

  function handleStartAdvanced() {
    const check = validateAdvancedRequest(config)
    if (!check.ok) {
      setError(check.message ?? '请检查输入后再试。')
      setStep(check.step ?? 1)
      return
    }
    const sample = buildSampleResult(config)
    setResult(sample)
    setResultKey((value) => value + 1)
    setResultPersonaUsed(personaActive)
    setEdited({})
    setAltText({})
    setError('')
    setInputCollapsed(true)
    setPrompterOpen(false)
    setCanvasOpen(false)
    announce('生成示例脚本', config.product.trim(), '已切换到本地示例结果，未调用模型。')
  }

  function handleResetAdvanced() {
    setConfig(createDefaultConfig(mode))
    setResult(null)
    setResultPersonaUsed(false)
    setEdited({})
    setAltText({})
    setError('')
    setStep(0)
    setPreviewCollapsed(false)
    setInputCollapsed(false)
    setPersonaId('none')
    setPrompterOpen(false)
    setCanvasOpen(false)
    setReferenceItems([])
    setCustomSegmentInput('')
    setDragFrom(null)
    setNotice('')
  }

  function spokenOf(segment: ReferenceScriptSegment): string {
    return edited[segment.id] ?? altText[segment.id] ?? segment.spoken
  }

  function handleEditSegment(id: string, next: string) {
    setEdited((prev) => ({ ...prev, [id]: next }))
  }

  function handleAlternate(segment: ReferenceScriptSegment) {
    setAltText((prev) => ({ ...prev, [segment.id]: alternateSpoken(segment) }))
    setEdited((prev) => omitKey(prev, segment.id))
    announce('换一版', segment.name, '已切换到本地示例备选口播，未调用模型。')
  }

  function handlePersonaChange(value: string) {
    setPersonaId(value === 'sample' ? 'sample' : 'none')
    if (quickDraft) setQuickDraft(null)
    if (quickBreakdown && quickReplicaOpen) {
      setQuickBreakdown(null)
      setQuickError('')
    }
  }

  function handleCopyText() {
    announce('复制文案', undefined, '仅做界面预览，未写入系统剪贴板。')
  }

  function loadSampleResult() {
    const sampleConfig = createPresetSampleConfig(mode, 0)
    const sample = buildSampleResult(sampleConfig)
    setConfig(sample.config)
    setResult(sample)
    setResultKey((value) => value + 1)
    setResultPersonaUsed(false)
    setEdited({})
    setAltText({})
    setError('')
    setStep(0)
    setInputCollapsed(true)
    setQuickMode(false)
    setView('work')
    setPrompterOpen(false)
    setCanvasOpen(false)
    announce('查看示例结果', sampleConfig.product, '已切换到本地示例结果，未调用模型。')
  }

  /* --------------------------- 历史视图 --------------------------- */

  function openHistory(record: ScriptHistoryRecord) {
    const sample = buildSampleResult(record.config)
    setConfig(sample.config)
    setResult(sample)
    setResultKey((value) => value + 1)
    setResultPersonaUsed(false)
    setEdited({})
    setAltText({})
    setError('')
    setStep(0)
    setInputCollapsed(true)
    setQuickMode(false)
    setView('work')
    setPrompterOpen(false)
    setCanvasOpen(false)
    announce('打开历史示例', record.title, '已载入为本地示例结果，未读取真实任务或存储。')
  }

  function removeHistory(id: string) {
    setHistory((prev) => prev.filter((item) => item.id !== id))
    announce('删除历史示例', undefined, '仅从当前页面移除示例记录，不涉及真实存储。')
  }

  function clearHistory() {
    setHistory([])
    announce('清空历史示例', undefined, '仅清空当前页面的示例列表。')
  }

  /* --------------------------- 快捷创作 --------------------------- */

  function nextMaterialId(): string {
    const id = `quick-material-${materialSeqRef.current}`
    materialSeqRef.current += 1
    return id
  }

  function handleQuickProductChange(value: string) {
    setQuickProductId(value)
    setQuickDraft(null)
    setQuickBreakdown(null)
    setQuickError('')
    setPickRound(0)
  }

  function handleQuickInputChange(value: string) {
    setQuickInput(value)
    if (quickDraft) setQuickDraft(null)
    if (quickError) setQuickError('')
  }

  function handleQuickToolVoice() {
    setQuickInput((prev) => (prev.trim() ? `${prev.trim()} ${QUICK_SAMPLE_VOICE_TEXT}` : QUICK_SAMPLE_VOICE_TEXT))
    if (quickDraft) setQuickDraft(null)
    setQuickError('')
    announce('语音输入示例', undefined, '未连接语音识别，已把示例口述填入文字框，可继续修改。')
  }

  function handleQuickToolUpload() {
    if (quickMaterials.some((item) => item.label === QUICK_SAMPLE_FILE.label)) {
      announce('示例素材已添加', QUICK_SAMPLE_FILE.label, '同一份本地示例素材已经在列表中。')
      return
    }
    setQuickMaterials((prev) => [
      ...prev,
      {
        id: nextMaterialId(),
        kind: 'file',
        label: QUICK_SAMPLE_FILE.label,
        content: QUICK_SAMPLE_FILE.content,
      },
    ])
    if (quickDraft) setQuickDraft(null)
    setQuickError('')
    announce('添加示例素材', QUICK_SAMPLE_FILE.label, '未读取本机文件，只加入本地虚构素材。')
  }

  function handleQuickAddLink() {
    const value = quickLinkValue.trim()
    if (!value) {
      setQuickError('请先粘贴参考链接，或改用文字素材')
      return
    }
    setQuickMaterials((prev) => [
      ...prev,
      { id: nextMaterialId(), kind: 'link', label: value.slice(0, 80) },
    ])
    setQuickLinkValue('')
    setQuickLinkOpen(false)
    setQuickDraft(null)
    setQuickError('')
    announce('添加链接素材', undefined, '链接正文不会联网读取，仅作为本地示例素材条目。')
  }

  function handleQuickRemoveMaterial(id: string) {
    setQuickMaterials((prev) => prev.filter((item) => item.id !== id))
    if (quickDraft) setQuickDraft(null)
    setQuickError('')
  }

  function handleQuickPickIdea() {
    const idea = pickQuickIdea({
      productName: quickProduct?.name ?? '',
      purposeId: quickPurposeId,
      frameworkId: quickFrameworkId,
      round: pickRound,
    })
    setPickRound((value) => value + 1)
    setQuickInput(idea)
    if (quickDraft) setQuickDraft(null)
    setQuickError('')
    announce('填入示例方向', quickProduct?.name, '已填入本地示例方向，可继续修改。')
    quickTextRef.current?.focus()
  }

  function handleQuickPurposeClick(purposeId: VideoPurposeId | '') {
    setQuickPurposeId(purposeId)
    setQuickStructureId('')
    setQuickFrameworkId('')
    setQuickDraft(null)
    setQuickError('')
  }

  function handleQuickStructureClick(structureId: string) {
    setQuickStructureId(structureId)
    setQuickDraft(null)
    setQuickError('')
  }

  function handleQuickFrameworkClick(frameworkId: string) {
    setQuickFrameworkId(frameworkId)
    setQuickDraft(null)
    setQuickError('')
  }

  function handleQuickToggleReplica() {
    setQuickReplicaOpen((prev) => !prev)
    setQuickBreakdown(null)
    setQuickDraft(null)
    setQuickError('')
  }

  function handleQuickReplicaText(value: string) {
    setQuickReplicaText(value)
    setQuickBreakdown(null)
    setQuickDraft(null)
    setQuickError('')
  }

  function handleQuickReplicaLength(value: ReplicaLength) {
    setQuickReplicaLength(value)
    setQuickBreakdown(null)
    setQuickDraft(null)
    setQuickError('')
  }

  function handleQuickUseSampleReference() {
    setQuickReplicaText(SAMPLE_REFERENCE_TEXT)
    setQuickBreakdown(null)
    setQuickDraft(null)
    setQuickError('')
    announce('填入示例参考稿', undefined, '已填入一篇本地虚构参考口播，可继续修改。')
  }

  function handleQuickGenerate() {
    const check = validateQuickRequest({
      replicaOpen: quickReplicaOpen,
      replicaText: quickReplicaText,
      breakdown: quickBreakdown,
      input: quickInput,
      materials: quickMaterials,
      purposeId: quickPurposeId,
      structureId: quickStructureId,
    })
    if (!check.ok) {
      setQuickError(check.message ?? '请检查输入后再试。')
      if (check.field === 'input') quickTextRef.current?.focus()
      return
    }
    setQuickError('')
    if (quickReplicaOpen && !quickBreakdown) {
      const breakdown = analyzeReplicaText(quickReplicaText)
      if (!breakdown) {
        setQuickError('示例拆解需要至少两句参考口播，请补充后再试。')
        return
      }
      setQuickBreakdown(breakdown)
      setQuickDraft(null)
      announce('拆解参考口播稿', undefined, '已展示本地规则拆解，未调用模型。')
      return
    }
    const draft = buildQuickDraft({
      productName: quickProduct?.name ?? '',
      productLabel: quickProduct ? `${quickProduct.name}（本地示例）` : '未关联产品资料',
      input: quickInput,
      purposeId: quickPurposeId,
      structureId: quickStructureId,
      frameworkId: quickFrameworkId,
      replicaOpen: quickReplicaOpen,
      replicaLength: quickReplicaLength,
      breakdown: quickBreakdown,
      personaUsed: personaActive,
      personaName: SAMPLE_PERSONA_NAME,
      materialCount: quickMaterials.length,
      materialLabels: quickMaterials.map((item) => item.label),
    })
    setQuickDraft(draft)
    announce(
      quickReplicaOpen ? '按示例拆解生成口播稿' : '生成示例口播稿',
      quickProduct?.name ?? '自由创作',
      '已切换到本地示例结果，未调用模型。',
    )
  }

  function handleSaveQuickWork() {
    if (!quickDraft) return
    const sequence = quickSeqRef.current
    quickSeqRef.current += 1
    setQuickWorks((prev) => [createQuickWork(quickDraft, sequence), ...prev])
    announce('存为作品', quickDraft.productName, '已加入当前页面的「最近存的作品」，刷新后不会保留。')
  }

  function handleRemoveQuickWork(id: string) {
    setQuickWorks((prev) => prev.filter((item) => item.id !== id))
    announce('删除示例作品', undefined, '仅从当前页面的作品列表移除。')
  }

  /* --------------------------- 渲染 --------------------------- */

  return (
    <div className="slr-page" data-mode={mode}>
      <header className="slr-page-head">
        <div className="slr-page-heading">
          <p className="slr-eyebrow">UI 参考 · {isVideo ? '短视频与爆款复刻' : '直播脚本导播台'}</p>
          <h1>{isVideo ? '短视频脚本' : '直播脚本'}</h1>
          <p className="slr-page-desc">
            {isVideo
              ? '原版三步向导与快捷创作并列：写下一个产品或想法，在页内切换示例脚本、分镜预览、爆款复刻与历史。'
              : '原版三步直播向导与导播台预览：时长、平台、目标、结构、控场清单都在页内展示。'}
          </p>
        </div>
        <span className="slr-head-badge">{isVideo ? '视频脚本' : '直播脚本'}</span>
      </header>

      <div className="slr-toolbar">
        <div className="slr-view-tabs" role="tablist" aria-label="页面视图">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'work'}
            className={`slr-tab${view === 'work' ? ' slr-tab--on' : ''}`}
            onClick={() => setView('work')}
          >
            创作
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'history'}
            className={`slr-tab${view === 'history' ? ' slr-tab--on' : ''}`}
            onClick={() => setView('history')}
          >
            历史{history.length ? ` (${history.length})` : ''}
          </button>
        </div>

        <div className="slr-toolbar-actions">
          {view === 'work' ? (
            <>
              {isVideo ? (
                quickMode ? (
                  <button
                    type="button"
                    className="slr-btn slr-btn--ghost"
                    onClick={() => {
                      setQuickMode(false)
                      setError('')
                    }}
                  >
                    <Settings2 size={14} aria-hidden="true" /> 高级设置（原短视频脚本向导）
                  </button>
                ) : (
                  <button
                    type="button"
                    className="slr-btn slr-btn--ghost"
                    onClick={() => {
                      setQuickMode(true)
                      setError('')
                    }}
                  >
                    <Sparkles size={14} aria-hidden="true" /> 快捷创作
                  </button>
                )
              ) : null}
              {!quickMode && previewCollapsed && !inputCollapsed ? (
                <button
                  type="button"
                  className="slr-btn slr-btn--ghost"
                  onClick={() => setPreviewCollapsed(false)}
                >
                  脚本预览
                </button>
              ) : null}
              {!quickMode && hasBottomContent ? (
                <button
                  type="button"
                  className="slr-btn slr-btn--ghost"
                  onClick={() => setInputCollapsed((value) => !value)}
                >
                  {inputCollapsed ? '展开输入配置' : '收起输入配置'}
                </button>
              ) : null}
              <button type="button" className="slr-btn" onClick={loadSampleResult}>
                <Sparkles size={14} aria-hidden="true" /> 示例结果
              </button>
              <label className="slr-persona-pick">
                <span>人设</span>
                <select
                  aria-label="选择示例人设"
                  value={personaId}
                  onChange={(event) => handlePersonaChange(event.target.value)}
                >
                  <option value="none">不使用人设卡</option>
                  <option value="sample">{SAMPLE_PERSONA_NAME}</option>
                </select>
              </label>
            </>
          ) : (
            <div className="slr-layout-tabs" role="group" aria-label="历史记录布局">
              <button
                type="button"
                aria-pressed={historyLayout === 'cards'}
                className={`slr-tab${historyLayout === 'cards' ? ' slr-tab--on' : ''}`}
                onClick={() => setHistoryLayout('cards')}
              >
                卡片
              </button>
              <button
                type="button"
                aria-pressed={historyLayout === 'list'}
                className={`slr-tab${historyLayout === 'list' ? ' slr-tab--on' : ''}`}
                onClick={() => setHistoryLayout('list')}
              >
                列表
              </button>
            </div>
          )}
        </div>
      </div>

      {notice ? (
        <div className="slr-notice" role="status" aria-live="polite">
          {notice}
        </div>
      ) : null}

      {view === 'history' ? (
        <section className="slr-history" aria-label="历史记录">
          <div className="slr-history-head">
            <div>
              <h2>历史记录（{history.length}）</h2>
              <p>原版历史面板的本地样例：卡片 / 列表两种布局，点开即载入示例结果，不读取真实任务。</p>
            </div>
            <button
              type="button"
              className="slr-btn"
              onClick={clearHistory}
              disabled={history.length === 0}
            >
              <Trash2 size={14} aria-hidden="true" /> 清空示例记录
            </button>
          </div>
          {history.length === 0 ? (
            <div className="slr-empty" role="status">
              <strong>暂无历史示例</strong>
              <p>{HISTORY_EMPTY_TEXT}</p>
            </div>
          ) : (
            <div className={`slr-history-grid slr-history-grid--${historyLayout}`}>
              {history.map((record) => (
                <article key={record.id} className="slr-history-card">
                  <button type="button" className="slr-history-open" onClick={() => openHistory(record)}>
                    <span className="slr-history-kicker">
                      {record.mode === 'video' ? '视频脚本' : '直播脚本'} · 示例成稿
                    </span>
                    <strong>{record.title}</strong>
                    <span className="slr-history-summary">{record.summary}</span>
                    <span className="slr-history-time">{record.createdAtLabel}</span>
                  </button>
                  <button
                    type="button"
                    className="slr-icon-btn"
                    aria-label={`删除 ${record.title}`}
                    onClick={() => removeHistory(record.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : isVideo && quickMode ? (
        <section className="slr-quick" aria-label="短视频快捷创作">
          <div className="slr-quick-top">
            <div className="slr-quick-row">
              <span className="slr-quick-label">产品记忆</span>
              <select
                className="slr-quick-select"
                aria-label="选择产品"
                value={quickProductId}
                onChange={(event) => handleQuickProductChange(event.target.value)}
              >
                <option value="">不使用产品资料（本次不关联产品）</option>
                {QUICK_PRODUCTS.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
              <span className="slr-chip-auto">{quickProduct ? '自动匹配' : '已关闭'}</span>
              {quickProduct && !quickProduct.ready ? (
                <span className="slr-quick-warn-text">该产品还没生成母文档，建议先去产品中心生成</span>
              ) : null}
            </div>
            <div className="slr-quick-row">
              <span className="slr-quick-label">人设</span>
              <span className="slr-quick-hint">
                {personaActive ? SAMPLE_PERSONA_NAME : '未选择人设卡（可在右上角切换）'}
              </span>
            </div>
          </div>

          <div className="slr-quick-input-box">
            <textarea
              ref={quickTextRef}
              className="slr-quick-textarea"
              value={quickInput}
              rows={5}
              aria-label="本次短视频创作想法"
              placeholder="今天想讲什么？写下一个观点、一个卖点或当天素材，都可以直接生成短视频口播。"
              onChange={(event) => handleQuickInputChange(event.target.value)}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault()
                  handleQuickGenerate()
                }
              }}
            />

            {quickMaterials.length > 0 ? (
              <ul className="slr-quick-materials" aria-label="已添加素材">
                {quickMaterials.map((item) => (
                  <li key={item.id} className="slr-quick-material">
                    <span className="slr-quick-material-kind">
                      {item.kind === 'link' ? '链接' : item.kind === 'voice' ? '语音' : '文件'}
                    </span>
                    <span className="slr-quick-material-label" title={item.content ?? item.label}>
                      {item.label}
                    </span>
                    <button
                      type="button"
                      aria-label={`移除${item.label}`}
                      onClick={() => handleQuickRemoveMaterial(item.id)}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {quickLinkOpen ? (
              <div className="slr-quick-link-row">
                <input
                  className="slr-quick-link-input"
                  value={quickLinkValue}
                  aria-label="参考链接"
                  placeholder="粘贴参考链接（仅作为本地条目，不读取正文）"
                  onChange={(event) => setQuickLinkValue(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      handleQuickAddLink()
                    }
                  }}
                />
                <button type="button" className="slr-btn slr-btn--tiny" onClick={handleQuickAddLink}>
                  添加链接
                </button>
              </div>
            ) : null}

            <div className="slr-quick-extra">
              <div className="slr-quick-fw-row">
                <span className="slr-quick-label">创作目的</span>
                <div className="slr-quick-chips" role="radiogroup" aria-label="短视频创作目的">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={quickPurposeId === ''}
                    className={`slr-chip${quickPurposeId === '' ? ' slr-chip--on' : ''}`}
                    onClick={() => handleQuickPurposeClick('')}
                  >
                    通用口播
                  </button>
                  {QUICK_VIDEO_PURPOSES.map((purpose) => (
                    <button
                      key={purpose.id}
                      type="button"
                      role="radio"
                      aria-checked={quickPurposeId === purpose.id}
                      className={`slr-chip${quickPurposeId === purpose.id ? ' slr-chip--on' : ''}`}
                      onClick={() => handleQuickPurposeClick(purpose.id)}
                    >
                      {purpose.name}
                    </button>
                  ))}
                </div>
              </div>

              {selectedQuickPurpose ? (
                <>
                  <div className="slr-quick-fw-row">
                    <span className="slr-quick-label">叙事结构</span>
                    <div className="slr-quick-chips" role="radiogroup" aria-label="短视频叙事结构">
                      {selectedQuickPurpose.structures.map((structure) => (
                        <button
                          key={structure.id}
                          type="button"
                          role="radio"
                          aria-checked={quickStructureId === structure.id}
                          className={`slr-chip${quickStructureId === structure.id ? ' slr-chip--on' : ''}`}
                          onClick={() => handleQuickStructureClick(structure.id)}
                        >
                          {structure.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="slr-quick-framework-desc">
                    {selectedQuickStructure && selectedQuickBuildStructure ? (
                      <>
                        <span>
                          {selectedQuickBuildPurpose?.summary} · {selectedQuickBuildStructure.summary}
                        </span>
                        <span className="slr-quick-steps">
                          {selectedQuickBuildStructure.segments.map((segment) => segment.name).join(' → ')}
                        </span>
                      </>
                    ) : (
                      <span>{selectedQuickBuildPurpose?.summary}。请选择一个叙事结构后再生成。</span>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="slr-quick-fw-row">
                    <span className="slr-quick-label">内容框架</span>
                    <div className="slr-quick-chips" role="radiogroup" aria-label="短视频内容框架">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={quickFrameworkId === ''}
                        className={`slr-chip${quickFrameworkId === '' ? ' slr-chip--on' : ''}`}
                        onClick={() => handleQuickFrameworkClick('')}
                      >
                        不指定
                      </button>
                      {QUICK_VIDEO_FRAMEWORKS.map((framework) => (
                        <button
                          key={framework.id}
                          type="button"
                          role="radio"
                          aria-checked={quickFrameworkId === framework.id}
                          className={`slr-chip${quickFrameworkId === framework.id ? ' slr-chip--on' : ''}`}
                          onClick={() => handleQuickFrameworkClick(framework.id)}
                        >
                          {framework.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  {selectedQuickFramework ? (
                    <div className="slr-quick-framework-desc">
                      <span>{selectedQuickFramework.suitableFor}</span>
                      <span className="slr-quick-steps">{quickFrameworkStructureText(selectedQuickFramework)}</span>
                    </div>
                  ) : null}
                </>
              )}

              <div className="slr-quick-replica">
                <button
                  type="button"
                  className={`slr-quick-replica-toggle${quickReplicaOpen ? ' slr-quick-replica-toggle--open' : ''}`}
                  aria-expanded={quickReplicaOpen}
                  onClick={handleQuickToggleReplica}
                >
                  <Flame size={14} aria-hidden="true" /> 爆款复刻：贴入别人的爆款口播文案
                </button>
                {quickReplicaOpen ? (
                  <>
                    <textarea
                      className="slr-quick-replica-text"
                      rows={4}
                      value={quickReplicaText}
                      aria-label="参考口播稿全文"
                      placeholder="粘贴参考口播全文。把你自己的观点、案例或口述放在上方素材框里。"
                      onChange={(event) => handleQuickReplicaText(event.target.value)}
                    />
                    <div className="slr-quick-replica-row">
                      <button type="button" className="slr-link" onClick={handleQuickUseSampleReference}>
                        填入示例参考稿
                      </button>
                      <label>
                        成稿篇幅{' '}
                        <select
                          value={quickReplicaLength}
                          onChange={(event) => handleQuickReplicaLength(event.target.value as ReplicaLength)}
                        >
                          {QUICK_REPLICA_LENGTH_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </>
                ) : null}
              </div>
            </div>

            <div className="slr-quick-toolbar">
              <div className="slr-quick-tools">
                <button
                  type="button"
                  className="slr-quick-tool"
                  onClick={() => quickTextRef.current?.focus()}
                >
                  文字
                </button>
                <button type="button" className="slr-quick-tool" onClick={handleQuickToolVoice}>
                  <Mic size={14} aria-hidden="true" /> 语音
                </button>
                <button type="button" className="slr-quick-tool" onClick={handleQuickToolUpload}>
                  <Paperclip size={14} aria-hidden="true" /> 上传
                </button>
                <button
                  type="button"
                  className="slr-quick-tool"
                  onClick={() => setQuickLinkOpen((value) => !value)}
                >
                  <Link2 size={14} aria-hidden="true" /> 链接
                </button>
              </div>
              <button type="button" className="slr-quick-idea" onClick={handleQuickPickIdea}>
                <Sparkles size={14} aria-hidden="true" /> 没有想法？让 AI 帮我选
              </button>
            </div>
          </div>

          <div className="slr-quick-submit-row">
            <button type="button" className="slr-btn slr-btn--primary" onClick={handleQuickGenerate}>
              {quickReplicaOpen
                ? quickBreakdown
                  ? '按拆解生成口播稿'
                  : '拆解参考稿'
                : '生成短视频文案'}
            </button>
            <button
              type="button"
              className="slr-link slr-quick-advanced"
              onClick={() => {
                setQuickMode(false)
                setError('')
              }}
            >
              <Settings2 size={14} aria-hidden="true" /> 高级设置（原短视频脚本向导）
            </button>
          </div>
          <p className="slr-quick-hint">
            UI 预览：不会发送或上传人设、产品资料和本次素材，也不会调用模型。请使用虚构样例。
          </p>
          {quickError ? (
            <p className="slr-error" role="alert">
              {quickError}
            </p>
          ) : null}

          {quickReplicaOpen && quickBreakdown ? <ReplicaBreakdownCard breakdown={quickBreakdown} /> : null}

          {quickDraft ? (
            <div className="slr-quick-result" aria-live="polite">
              <div className="slr-quick-result-head">
                <div>
                  <div className="slr-quick-result-title">
                    {quickDraft.productName} · 短视频文案 · {quickDraft.frameworkName}
                  </div>
                  <div className="slr-quick-result-note">{QUICK_RESULT_NOTE}</div>
                </div>
                <button type="button" className="slr-btn slr-btn--small" onClick={handleSaveQuickWork}>
                  <Save size={14} aria-hidden="true" /> 存为作品
                </button>
              </div>
              {quickDraft.variants.map((variant, index) => (
                <div key={`${index}-${variant.length}`} className="slr-quick-variant">
                  <div className="slr-quick-variant-head">
                    <span>{quickDraft.variants.length > 1 ? `版本 ${index + 1}` : '口播稿'}</span>
                    <button type="button" className="slr-quick-copy" onClick={handleCopyText}>
                      <Copy size={13} aria-hidden="true" /> 复制
                    </button>
                  </div>
                  <pre className="slr-quick-variant-text">{variant}</pre>
                </div>
              ))}
              {quickDraft.personaUsed || quickDraft.materialCount > 0 ? (
                <div className="slr-quick-result-meta">
                  已结合：{quickDraft.personaUsed ? '人设卡' : ''}
                  {quickDraft.personaUsed && quickDraft.materialCount > 0 ? ' + ' : ''}
                  {quickDraft.materialCount > 0 ? `${quickDraft.materialCount} 条素材` : ''}
                </div>
              ) : null}
              <details className="slr-quick-context">
                <summary>查看本次示例使用的创作资料</summary>
                <pre className="slr-quick-context-text">{quickDraft.contextText}</pre>
              </details>
            </div>
          ) : null}

          <div className="slr-quick-works">
            <div className="slr-quick-works-title">最近存的作品（{quickWorks.length}）</div>
            {quickWorks.length === 0 ? (
              <p className="slr-quick-works-empty">{QUICK_WORK_EMPTY_TEXT}</p>
            ) : (
              <ul>
                {quickWorks.slice(0, 5).map((work) => (
                  <li key={work.id} className="slr-quick-work">
                    <span className="slr-quick-work-name">
                      {work.productName} · {work.input ? work.input.slice(0, 24) : '未写想法'} ·{' '}
                      {work.frameworkName}
                    </span>
                    <span className="slr-quick-work-actions">
                      <button type="button" className="slr-quick-copy" onClick={handleCopyText}>
                        <Copy size={13} aria-hidden="true" /> 复制
                      </button>
                      <button
                        type="button"
                        className="slr-quick-copy"
                        onClick={() => handleRemoveQuickWork(work.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" /> 删除
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : (
        <div className="slr-work">
          {!inputCollapsed ? (
            <div className={`slr-wizard-layout${previewCollapsed ? ' slr-wizard-layout--solo' : ''}`}>
              {!previewCollapsed ? (
                <aside className="slr-preview-rail" aria-label="脚本预览">
                  <div className="slr-rail-head">
                    <p>{config.product.trim() ? '脚本预览 · 实时更新' : '脚本预览 · 示例'}</p>
                    <button
                      type="button"
                      className="slr-icon-btn slr-rail-collapse"
                      aria-label="收起脚本预览"
                      onClick={() => setPreviewCollapsed(true)}
                    >
                      <PanelLeftClose size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="slr-rail-clock" aria-live="polite">
                    <span className="slr-rail-clock-num">
                      {isVideo ? config.durationSec : durationLabel.value}
                    </span>
                    <sup>{isVideo ? '秒' : durationLabel.unit}</sup>
                  </div>
                  {isVideo ? (
                    <p className="slr-rail-words">约 {videoTargetChars(config.durationSec)} 字口播</p>
                  ) : null}
                  <div className="slr-rail-film" aria-label="分镜时间轴">
                    {previewSegments.length ? (
                      previewSegments.map((segment, index) => {
                        const timeText =
                          !isVideo && segment.seconds >= 60
                            ? `${Math.round(segment.seconds / 60)} 分`
                            : `${segment.seconds}″`
                        return (
                          <div
                            key={`${segment.name}-${index}`}
                            className={`slr-rail-seg${segment.highlight ? ' slr-rail-seg--hook' : ''}`}
                            style={{ flex: `${Math.max(0.4, segment.flexWeight * 10)} 1 0` }}
                          >
                            <span>{segment.name}</span>
                            <b>{timeText}</b>
                          </div>
                        )
                      })
                    ) : (
                      <p className="slr-rail-empty">选择时长、平台和结构后，这里会显示完整预览。</p>
                    )}
                  </div>
                  <dl className="slr-rail-facts">
                    <dt>产品</dt>
                    <dd>{config.product.trim() || 'AI超级助理（示例）'}</dd>
                    <dt>平台</dt>
                    <dd>{config.platform}</dd>
                    <dt>目标</dt>
                    <dd>{activePurpose ? activePurpose.label : GOAL_LABELS[config.goal]}</dd>
                    <dt>转化强度</dt>
                    <dd>
                      {strengthLabel(config.strength)} {config.strength}
                    </dd>
                    {step >= 2 && config.intro.trim() ? (
                      <>
                        <dt>一句话介绍</dt>
                        <dd className="slr-rail-clamp">{config.intro.trim()}</dd>
                      </>
                    ) : null}
                    <dt>人设</dt>
                    <dd>{personaActive ? '已注入' : '未注入'}</dd>
                  </dl>
                  {step === 2 ? (
                    <p className="slr-rail-fill">
                      {optionalFields.filled
                        ? `已填写 ${optionalFields.filled}/${optionalFields.total} 项，其余由示例助手推断`
                        : '补充信息由示例助手推断'}
                    </p>
                  ) : null}
                </aside>
              ) : null}

              <section
                className="slr-wizard-card"
                aria-label={isVideo ? '视频脚本输入向导' : '直播脚本输入向导'}
              >
                <div className="slr-steps-row">
                  <nav className="slr-steps" aria-label="向导步骤">
                    {STEP_META[mode].map((item, index) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`slr-step${index === step ? ' slr-step--current' : ''}${
                          index < step ? ' slr-step--done' : ''
                        }`}
                        aria-current={index === step ? 'step' : undefined}
                        onClick={() => handleStepChange(index)}
                      >
                        <span className="slr-step-dot" aria-hidden="true">
                          {index < step ? '✓' : index + 1}
                        </span>
                        {index === STEP_META[mode].length - 1 ? `${item.label} · 可跳过` : item.label}
                      </button>
                    ))}
                  </nav>
                  <button
                    type="button"
                    className="slr-icon-btn"
                    aria-label="重置"
                    title="重置输入与示例结果"
                    onClick={handleResetAdvanced}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                  </button>
                </div>

                <header className="slr-step-head">
                  <details>
                    <summary>
                      查看本步说明 <ChevronDown size={13} aria-hidden="true" />
                    </summary>
                    <h2>{activeStep.title}</h2>
                    <p>{activeStep.lead}</p>
                  </details>
                </header>

                <div className="slr-step-body">
                  {step === 0 ? (
                    <>
                      <div className="slr-product-box">
                        <span className="slr-product-tag">{isVideo ? '视频脚本' : '直播中'}</span>
                        <input
                          className="slr-product-input"
                          value={config.product}
                          maxLength={60}
                          autoComplete="off"
                          aria-label={isVideo ? '要推的产品或主题' : '要卖的产品或主题'}
                          placeholder="例如：AI超级助理"
                          onChange={(event) => {
                            patchConfig({ product: event.target.value })
                            setError('')
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                              event.preventDefault()
                              if (config.product.trim()) handleStepChange(1)
                            }
                          }}
                        />
                      </div>
                      <div className="slr-examples">
                        <span>试试：</span>
                        {EXAMPLE_PRODUCTS[mode].map((example) => (
                          <button
                            key={example}
                            type="button"
                            className="slr-link"
                            onClick={() => {
                              patchConfig({ product: example })
                              setError('')
                            }}
                          >
                            {example}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : null}

                  {step === 1 ? (
                    <>
                      <div className="slr-wizard-block">
                        <div className="slr-block-head">
                          <h3>{isVideo ? '视频时长' : '直播时长'}</h3>
                          {isVideo ? <span>约 {videoTargetChars(config.durationSec)} 字口播</span> : null}
                        </div>
                        <div
                          className="slr-tile-grid slr-tile-grid--5"
                          role="group"
                          aria-label={isVideo ? '视频时长' : '直播时长'}
                        >
                          {durations.map((item) => {
                            const parts = durationPartsFor(item.seconds, mode)
                            return (
                              <button
                                key={item.seconds}
                                type="button"
                                className={`slr-tile slr-duration-tile${
                                  config.durationSec === item.seconds ? ' slr-tile--on' : ''
                                }`}
                                aria-pressed={config.durationSec === item.seconds}
                                onClick={() => {
                                  patchConfig({ durationSec: item.seconds })
                                  setError('')
                                }}
                              >
                                <span className="slr-duration-num">
                                  <b>{parts.value}</b>
                                  <i>{parts.unit}</i>
                                </span>
                                <small>{isVideo ? `约 ${videoTargetChars(item.seconds)} 字` : '直播时长'}</small>
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div className="slr-wizard-block">
                        <div className="slr-block-head">
                          <h3>发布平台</h3>
                          <span>{platformHint?.detail ?? ''}</span>
                        </div>
                        <div className="slr-tile-grid slr-tile-grid--4" role="group" aria-label="发布平台">
                          {platforms.map((platform) => (
                            <button
                              key={platform}
                              type="button"
                              className={`slr-tile${config.platform === platform ? ' slr-tile--on' : ''}`}
                              aria-pressed={config.platform === platform}
                              onClick={() => {
                                patchConfig({ platform })
                                setError('')
                              }}
                            >
                              <strong>{platform}</strong>
                              <small>{PLATFORM_HINTS[mode][platform]?.tagline ?? ''}</small>
                            </button>
                          ))}
                        </div>
                      </div>

                      {isVideo ? (
                        <div className="slr-wizard-block">
                          <div className="slr-block-head">
                            <h3>创作目的</h3>
                            <span>先定目的，再从该目的下的四套结构里选一套</span>
                          </div>
                          <div className="slr-tile-grid slr-tile-grid--4" role="group" aria-label="创作目的">
                            {SCRIPT_PURPOSES.map((purpose) => (
                              <button
                                key={purpose.id}
                                type="button"
                                className={`slr-tile${config.purpose === purpose.id ? ' slr-tile--on' : ''}`}
                                aria-pressed={config.purpose === purpose.id}
                                onClick={() => handleSelectPurpose(purpose.id)}
                              >
                                <strong>{purpose.label}</strong>
                                <small>{purpose.summary}</small>
                              </button>
                            ))}
                          </div>
                          {!config.purpose ? (
                            <p className="slr-warning" role="note">
                              请先选择创作目的：获客 / 人设 / 观点·干货 / 转化
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        <div className="slr-wizard-block">
                          <div className="slr-block-head">
                            <h3>创作目标</h3>
                          </div>
                          <div className="slr-tile-grid slr-tile-grid--3" role="group" aria-label="创作目标">
                            {LIVE_GOALS.map((goal) => (
                              <button
                                key={goal}
                                type="button"
                                className={`slr-tile${config.goal === goal ? ' slr-tile--on' : ''}`}
                                aria-pressed={config.goal === goal}
                                onClick={() => {
                                  patchConfig({ goal })
                                  setError('')
                                }}
                              >
                                <strong>{GOAL_LABELS[goal]}</strong>
                                <small>{GOAL_HINTS[goal]}</small>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="slr-wizard-block">
                        <div className="slr-block-head">
                          <h3>{isVideo ? '叙事结构' : '直播结构'}</h3>
                          <span>
                            {isVideo
                              ? config.purpose
                                ? '从当前目的下的四套结构里选一套，段名与占比由示例锁定'
                                : '先选创作目的，这里才会出现对应的叙事结构'
                              : '默认固定五章，也可换模板或自定义环节'}
                          </span>
                        </div>
                        {(!isVideo || Boolean(config.purpose)) && config.structure.kind !== 'custom' ? (
                          <div className="slr-tile-grid slr-tile-grid--2" role="radiogroup" aria-label="结构模板">
                            {structureTileItems.map((item) => {
                              const selected = isVideo
                                ? config.structure.kind === 'preset' && config.structure.presetId === item.id
                                : activeLivePreset === item.id
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  className={`slr-tile slr-struct-tile${selected ? ' slr-tile--on' : ''}`}
                                  onClick={() => handleSelectStructure(item.id)}
                                >
                                  <span className="slr-struct-title">
                                    <strong>{item.name}</strong>
                                    {item.recommended ? <em>推荐</em> : null}
                                  </span>
                                  {item.summary ? <small className="slr-struct-summary">{item.summary}</small> : null}
                                  <span className="slr-struct-labels">{item.labels.join(' → ')}</span>
                                  <span className="slr-mini" aria-hidden="true">
                                    {item.labels.map((name, index) => (
                                      <i
                                        key={`${item.id}-${index}`}
                                        className={isHookSegment(name) ? 'slr-mini-hook' : undefined}
                                        style={{ flex: `${Math.max(0.35, item.shares[index] ?? 1)} 1 0` }}
                                      />
                                    ))}
                                  </span>
                                </button>
                              )
                            })}
                            <button
                              type="button"
                              role="radio"
                              aria-checked={false}
                              className="slr-tile slr-struct-tile slr-struct-tile--custom"
                              onClick={handleSelectCustomStructure}
                            >
                              <span className="slr-struct-title">
                                <strong>
                                  <span className="slr-em">自定义</span>分段
                                </strong>
                              </span>
                              <span className="slr-struct-labels">
                                {defaultCustomLabelsFor(mode).join(' → ')}
                              </span>
                            </button>
                          </div>
                        ) : null}

                        {liveOfferWarning ? (
                          <p className="slr-warning" role="note">
                            当前没有填写真实福利。选择含福利的环节时，生成会改为讲解或答疑，不会虚构赠品、库存或限时。
                          </p>
                        ) : null}

                        {config.structure.kind === 'custom' && (!isVideo || Boolean(config.purpose)) ? (
                          <>
                            <div className="slr-custom-chips" aria-label="段落顺序">
                              {activeCustomLabels.map((name, index) => (
                                <span
                                  key={`${name}-${index}`}
                                  className={`slr-custom-chip${dragFrom === index ? ' slr-custom-chip--drag' : ''}`}
                                  draggable
                                  onDragStart={() => setDragFrom(index)}
                                  onDragEnd={() => setDragFrom(null)}
                                  onDragOver={(event) => event.preventDefault()}
                                  onDrop={(event) => {
                                    event.preventDefault()
                                    if (dragFrom === null || dragFrom === index) return
                                    const next = [...activeCustomLabels]
                                    const [moved] = next.splice(dragFrom, 1)
                                    if (!moved) return
                                    next.splice(index, 0, moved)
                                    setDragFrom(null)
                                    handleCommitCustom(next)
                                  }}
                                >
                                  <span className="slr-custom-chip-n">{index + 1}</span>
                                  {name}
                                  <button
                                    type="button"
                                    aria-label={`删除 ${name}`}
                                    onClick={() => {
                                      if (activeCustomLabels.length <= 2) return
                                      handleCommitCustom(activeCustomLabels.filter((_, at) => at !== index))
                                    }}
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                              <input
                                className="slr-custom-add"
                                value={customSegmentInput}
                                maxLength={12}
                                placeholder="+ 添加段落"
                                aria-label="添加段落"
                                onChange={(event) => setCustomSegmentInput(event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
                                  event.preventDefault()
                                  handleAddCustomSegment()
                                }}
                              />
                              <button
                                type="button"
                                className="slr-btn slr-btn--tiny"
                                disabled={activeCustomLabels.length >= MAX_CUSTOM_SEGMENTS[mode]}
                                onClick={handleAddCustomSegment}
                              >
                                添加
                              </button>
                            </div>
                            <div className="slr-custom-quick">
                              <span>常用：</span>
                              {quickSegmentsFor(mode)
                                .filter((name) => !activeCustomLabels.includes(name))
                                .map((name) => (
                                  <button
                                    key={name}
                                    type="button"
                                    onClick={() => {
                                      if (activeCustomLabels.length >= MAX_CUSTOM_SEGMENTS[mode]) return
                                      handleCommitCustom([...activeCustomLabels, name])
                                    }}
                                  >
                                    +{name}
                                  </button>
                                ))}
                              <span className="slr-quiet">拖动编号可调整顺序</span>
                            </div>
                            <button type="button" className="slr-link" onClick={handleBackToTemplates}>
                              返回结构模板
                            </button>
                          </>
                        ) : null}
                      </div>

                      <p className="slr-sum">
                        将按 {durationPartsFor(config.durationSec, mode).value}
                        {durationPartsFor(config.durationSec, mode).unit}、
                        {activePurpose ? activePurpose.label : GOAL_LABELS[config.goal]} 和{' '}
                        {strengthLabel(config.strength)} 生成。
                        {isVideo ? (
                          <>
                            {' '}
                            目标字数约 <b>{videoTargetChars(config.durationSec)}</b> 字。
                          </>
                        ) : null}
                        {stale ? (
                          <b className="slr-sum-warn"> 设置已更改，点「重新生成」才按新设置展示示例。</b>
                        ) : null}
                      </p>
                    </>
                  ) : null}

                  {step === 2 ? (
                    <>
                      <div className="slr-step-actions-line">
                        <span>以下均为选填，留空由示例助手推断；已填内容不会被覆盖。</span>
                        <button type="button" className="slr-link" onClick={handleFillSampleDetails}>
                          填入本步示例
                        </button>
                      </div>

                      <div className="slr-wizard-block">
                        <div className="slr-block-head">
                          <h3>内容</h3>
                          <span>写得越具体，脚本越贴近你的产品。</span>
                        </div>
                        <div className="slr-form-grid">
                          <label className="slr-field">
                            <span className="slr-field-label">
                              <span>产品一句话介绍</span>
                              <span className={`slr-fbadge${config.intro.trim() ? ' slr-fbadge--on' : ''}`}>
                                {config.intro.trim() ? '已填写' : '示例助手推断'}
                              </span>
                            </span>
                            <input
                              className="slr-input"
                              value={config.intro}
                              maxLength={160}
                              placeholder="例如：本地部署的 AI 工作台，把个人经历和业务资料变成自己的助理。"
                              onChange={(event) => patchConfig({ intro: event.target.value })}
                            />
                            {renderFieldPresets('intro')}
                          </label>
                          <label className="slr-field">
                            <span className="slr-field-label">
                              <span>目标人群</span>
                              <span className={`slr-fbadge${config.audience.trim() ? ' slr-fbadge--on' : ''}`}>
                                {config.audience.trim() ? '已填写' : '示例助手推断'}
                              </span>
                            </span>
                            <input
                              className="slr-input"
                              value={config.audience}
                              maxLength={60}
                              placeholder="例如：需要持续输出内容的企业老板、创业者"
                              onChange={(event) => patchConfig({ audience: event.target.value })}
                            />
                            {renderFieldPresets('audience')}
                          </label>
                          <label className="slr-field slr-field--full">
                            <span className="slr-field-label">
                              <span>核心卖点</span>
                              <span className={`slr-fbadge${config.sellingPoints.trim() ? ' slr-fbadge--on' : ''}`}>
                                {config.sellingPoints.trim() ? '已填写' : '示例助手推断'}
                              </span>
                            </span>
                            <textarea
                              className="slr-textarea"
                              rows={3}
                              maxLength={300}
                              value={config.sellingPoints}
                              placeholder="留空由示例助手推断；多条内容请换行填写"
                              onChange={(event) => patchConfig({ sellingPoints: event.target.value })}
                            />
                            {renderFieldPresets('sellingPoints')}
                          </label>
                          <label className="slr-field slr-field--full">
                            <span className="slr-field-label">
                              <span>用户痛点</span>
                              <span className={`slr-fbadge${config.pain.trim() ? ' slr-fbadge--on' : ''}`}>
                                {config.pain.trim() ? '已填写' : '示例助手推断'}
                              </span>
                            </span>
                            <textarea
                              className="slr-textarea"
                              rows={3}
                              maxLength={300}
                              value={config.pain}
                              placeholder="例如：每次写内容都要把业务重讲一遍，又怕写出来不像自己"
                              onChange={(event) => patchConfig({ pain: event.target.value })}
                            />
                            {renderFieldPresets('pain')}
                          </label>
                        </div>
                      </div>

                      {isVideo && config.purpose ? (
                        <div className="slr-wizard-block">
                          <div className="slr-block-head">
                            <h3>本次素材</h3>
                            <span>带 * 的必填项缺失时不会生成；缺失事实由你补充，不让示例编</span>
                          </div>
                          <div className="slr-form-grid">
                            {materialsForPurpose(config.purpose).map((field) => {
                              const value = config.materials[field.key] ?? ''
                              const inputId = `slr-material-${config.purpose}-${field.key}`
                              const fullWidth = Boolean(field.multiline || field.presets?.length)
                              return (
                                <label
                                  key={field.key}
                                  className={`slr-field${fullWidth ? ' slr-field--full' : ''}`}
                                  htmlFor={inputId}
                                >
                                  <span className="slr-field-label">
                                    <span>
                                      {field.label}
                                      {field.required ? (
                                        <em className="slr-required" aria-hidden="true">
                                          {' '}
                                          *
                                        </em>
                                      ) : null}
                                    </span>
                                    <span className={`slr-fbadge${value.trim() ? ' slr-fbadge--on' : ''}`}>
                                      {value.trim() ? '已填写' : field.required ? '必填' : '可不填'}
                                    </span>
                                  </span>
                                  {field.multiline ? (
                                    <textarea
                                      id={inputId}
                                      className="slr-textarea"
                                      rows={3}
                                      maxLength={field.maxLength ?? 600}
                                      value={value}
                                      placeholder={field.placeholder}
                                      onChange={(event) =>
                                        patchConfig({
                                          materials: { ...config.materials, [field.key]: event.target.value },
                                        })
                                      }
                                    />
                                  ) : (
                                    <input
                                      id={inputId}
                                      className="slr-input"
                                      maxLength={field.maxLength ?? 80}
                                      value={value}
                                      placeholder={field.placeholder}
                                      onChange={(event) =>
                                        patchConfig({
                                          materials: { ...config.materials, [field.key]: event.target.value },
                                        })
                                      }
                                    />
                                  )}
                                  {field.presets?.length ? (
                                    <span className="slr-presets">
                                      {field.presets.map((preset, index) => (
                                        <button
                                          key={`${field.key}-${index}`}
                                          type="button"
                                          className="slr-preset"
                                          title={preset}
                                          onClick={() =>
                                            patchConfig({
                                              materials: { ...config.materials, [field.key]: preset },
                                            })
                                          }
                                        >
                                          示例 {index + 1}
                                        </button>
                                      ))}
                                    </span>
                                  ) : null}
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      ) : null}

                      <div className="slr-wizard-block">
                        <div className="slr-block-head">
                          <h3>风格</h3>
                        </div>
                        <label className="slr-field slr-field--full">
                          <span className="slr-field-label">
                            <span>
                              转化强度 <em>{strengthLabel(config.strength)} · {config.strength}</em>
                            </span>
                          </span>
                          <input
                            className="slr-range"
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={config.strength}
                            aria-label="转化强度"
                            onChange={(event) => patchConfig({ strength: Number(event.target.value) })}
                          />
                          <span className="slr-range-scale">
                            <span>轻度种草</span>
                            <span>{config.strength}</span>
                            <span>强促单</span>
                          </span>
                          <p className="slr-field-hint">
                            {config.strength < 34
                              ? '多讲价值与故事，结尾轻轻带一句。'
                              : config.strength < 67
                                ? '价值与转化各占一半。'
                                : '强调优惠与限时前，先确认资料支持这个说法。'}
                          </p>
                        </label>
                        {!isVideo ? (
                          <>
                            <label className="slr-field slr-field--full">
                              <span className="slr-field-label">
                                <span>福利或优惠（仅填写真实信息）</span>
                                <span className={`slr-fbadge${config.offer.trim() ? ' slr-fbadge--on' : ''}`}>
                                  {config.offer.trim() ? '已填写' : '可不填'}
                                </span>
                              </span>
                              <textarea
                                className="slr-textarea"
                                rows={2}
                                maxLength={200}
                                value={config.offer}
                                placeholder="留空时脚本不会编造库存或限时信息"
                                onChange={(event) => patchConfig({ offer: event.target.value })}
                              />
                            </label>
                            <label className="slr-field slr-field--full">
                              <span className="slr-field-label">
                                <span>互动节点数：{config.interactionNodes} 个</span>
                              </span>
                              <input
                                className="slr-range"
                                type="range"
                                min={1}
                                max={5}
                                step={1}
                                value={config.interactionNodes}
                                aria-label="互动节点数"
                                onChange={(event) =>
                                  patchConfig({ interactionNodes: Number(event.target.value) })
                                }
                              />
                            </label>
                          </>
                        ) : null}
                      </div>

                      <div className="slr-wizard-block">
                        <div className="slr-block-head">
                          <h3>词表与合规</h3>
                        </div>
                        <div className="slr-form-grid">
                          <label className="slr-field">
                            <span className="slr-field-label">
                              <span>必须出现的词</span>
                              <span className={`slr-fbadge${config.mustWords.length ? ' slr-fbadge--on' : ''}`}>
                                {config.mustWords.length ? '已填写' : '可不填'}
                              </span>
                            </span>
                            <textarea
                              className="slr-textarea"
                              rows={2}
                              maxLength={200}
                              value={formatWordList(config.mustWords)}
                              placeholder="例如：本地部署、用自己的经历资料、按改稿持续更新要求"
                              onChange={(event) => patchConfig({ mustWords: parseWordList(event.target.value) })}
                            />
                          </label>
                          <label className="slr-field">
                            <span className="slr-field-label">
                              <span>禁用词</span>
                              <span className={`slr-fbadge${config.bannedWords.length ? ' slr-fbadge--on' : ''}`}>
                                {config.bannedWords.length ? '已填写' : '可不填'}
                              </span>
                            </span>
                            <textarea
                              className="slr-textarea"
                              rows={2}
                              maxLength={200}
                              value={formatWordList(config.bannedWords)}
                              placeholder="与内置违禁词合并，例如：最好、第一"
                              onChange={(event) => patchConfig({ bannedWords: parseWordList(event.target.value) })}
                            />
                          </label>
                        </div>
                      </div>

                      {isVideo ? (
                        <div className="slr-wizard-block">
                          <div className="slr-block-head">
                            <h3>参考资料</h3>
                            <span>txt / md / docx；本页不读本机文件，只使用示例条目。</span>
                          </div>
                          <div className="slr-ref-items">
                            {referenceItems.length ? (
                              referenceItems.map((label, index) => (
                                <span key={label} className="slr-ref-chip">
                                  <span>{label}</span>
                                  <button
                                    type="button"
                                    aria-label={`移除 ${label}`}
                                    onClick={() =>
                                      setReferenceItems((prev) => prev.filter((_, at) => at !== index))
                                    }
                                  >
                                    ×
                                  </button>
                                </span>
                              ))
                            ) : (
                              <span className="slr-quiet">尚未添加示例参考资料</span>
                            )}
                          </div>
                          <button type="button" className="slr-btn slr-btn--tiny" onClick={handleAddReference}>
                            <Paperclip size={13} aria-hidden="true" /> 添加示例参考资料
                          </button>
                        </div>
                      ) : null}

                      <details className="slr-refs">
                        <summary>
                          参考脚本（选填） <ChevronDown size={13} aria-hidden="true" />
                        </summary>
                        <div className="slr-form-grid">
                          <label className="slr-field">
                            <span className="slr-field-label">
                              <span>你自己表现好的脚本</span>
                              <span className={`slr-fbadge${config.refGood.trim() ? ' slr-fbadge--on' : ''}`}>
                                {config.refGood.trim() ? '已填写' : '可不填'}
                              </span>
                            </span>
                            <textarea
                              className="slr-textarea"
                              rows={3}
                              maxLength={1200}
                              value={config.refGood}
                              placeholder="粘贴一段你自己表现好的脚本"
                              onChange={(event) => patchConfig({ refGood: event.target.value })}
                            />
                          </label>
                          <label className="slr-field">
                            <span className="slr-field-label">
                              <span>对标账号脚本</span>
                              <span className={`slr-fbadge${config.refCompetitor.trim() ? ' slr-fbadge--on' : ''}`}>
                                {config.refCompetitor.trim() ? '已填写' : '可不填'}
                              </span>
                            </span>
                            <textarea
                              className="slr-textarea"
                              rows={3}
                              maxLength={1200}
                              value={config.refCompetitor}
                              placeholder="仅用于对比差异"
                              onChange={(event) => patchConfig({ refCompetitor: event.target.value })}
                            />
                          </label>
                        </div>
                      </details>
                    </>
                  ) : null}
                </div>

                <footer className="slr-wizard-foot">
                  {error ? (
                    <p className="slr-error" role="alert">
                      {error}
                    </p>
                  ) : null}
                  <div className="slr-wizard-buttons">
                    {step > 0 ? (
                      <button
                        type="button"
                        className="slr-btn slr-btn--ghost"
                        onClick={() => handleStepChange(step - 1)}
                      >
                        上一步
                      </button>
                    ) : null}
                    {step < 2 ? (
                      <button
                        type="button"
                        className="slr-btn slr-btn--primary"
                        disabled={step === 0 && !config.product.trim()}
                        onClick={() => handleStepChange(step + 1)}
                      >
                        {step === 1 ? '下一步：补细节' : '下一步'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="slr-btn slr-btn--primary"
                        disabled={!config.product.trim()}
                        onClick={handleStartAdvanced}
                      >
                        {isVideo ? '生成视频脚本' : '生成直播脚本'}
                      </button>
                    )}
                  </div>
                </footer>
              </section>
            </div>
          ) : null}

          {result ? (
            <section className="slr-output" aria-label="示例脚本结果">
              <div className="slr-result-badges">
                <strong>{result.config.product}</strong>
                <span>
                  目标：{GOAL_LABELS[result.config.goal]} · 平台：{result.config.platform} ·{' '}
                  {isVideo
                    ? `${result.config.durationSec} 秒（约 ${videoTargetChars(result.config.durationSec)} 字）`
                    : `${Math.round(result.config.durationSec / 60)} 分钟`}
                  {result.config.audience.trim() ? ` · 人群：${result.config.audience.trim()}` : ''}
                </span>
                <span className="slr-badge slr-badge--demo">演示样例</span>
                <span className={`slr-badge ${result.hardCheck.pass ? 'slr-badge--ok' : 'slr-badge--warn'}`}>
                  {result.hardCheck.pass
                    ? '合规校验通过'
                    : `合规校验有 ${result.hardCheck.hits.length} 处待修改`}
                </span>
                {resultPersonaUsed ? <span className="slr-badge">已注入人设</span> : null}
              </div>
              <p className="slr-note">{ADVANCED_SAMPLE_NOTE}</p>

              <h3 className="slr-metrics-title">脚本指标（本地示例）</h3>
              <div className="slr-metrics">
                {metricItems.map((item) => (
                  <div key={item.label} className="slr-metric">
                    <span>{item.label}</span>
                    <b>{item.value}</b>
                    <small>{item.hint}</small>
                  </div>
                ))}
              </div>

              {!result.hardCheck.pass ? (
                <div className="slr-insp">
                  <div className="slr-insp-head">
                    <b>需要修改的地方</b>
                    <span>硬校验由本地示例规则模拟，不经过模型。</span>
                  </div>
                  {result.hardCheck.hits.map((hit, index) => (
                    <p key={`${hit.label}-${index}`} className="slr-insp-text">
                      {hit.label}：{hit.detail}
                    </p>
                  ))}
                </div>
              ) : null}

              {isVideo ? (
                <VideoResultView
                  key={`video-result-${resultKey}`}
                  segments={result.segments}
                  review={result.review}
                  spokenOf={spokenOf}
                  onEdit={handleEditSegment}
                  onAlternate={handleAlternate}
                  editedIds={new Set(Object.keys(edited))}
                  altIds={new Set(Object.keys(altText))}
                  onCopy={handleCopyText}
                />
              ) : (
                <LiveResultView
                  key={`live-result-${resultKey}`}
                  segments={result.segments}
                  review={result.review}
                  spokenOf={spokenOf}
                  onEdit={handleEditSegment}
                  onAlternate={handleAlternate}
                  editedIds={new Set(Object.keys(edited))}
                  altIds={new Set(Object.keys(altText))}
                  onOpenPrompter={() => setPrompterOpen(true)}
                  onCopy={handleCopyText}
                />
              )}

              <div className="slr-result-actions">
                <button type="button" className="slr-btn slr-btn--primary" onClick={() => setPrompterOpen(true)}>
                  <Maximize2 size={14} aria-hidden="true" /> 打开全屏提词器
                </button>
                <button
                  type="button"
                  className="slr-btn"
                  onClick={() =>
                    announce('导出提词器 HTML', undefined, '仅展示导出入口预览，未生成或下载任何文件。')
                  }
                >
                  <FileCode size={14} aria-hidden="true" /> 导出提词器 HTML
                </button>
                <button type="button" className="slr-btn" onClick={handleCopyText}>
                  <Copy size={14} aria-hidden="true" /> 复制全文
                </button>
                <button type="button" className="slr-btn" onClick={() => setCanvasOpen(true)}>
                  <Network size={14} aria-hidden="true" /> 流程画布
                </button>
              </div>

              {finalRound ? (
                <div className="slr-retention">
                  <div className="slr-retention-head">
                    <span>示例留存曲线（演示数据，不代表真实留存）</span>
                    <b>平均 {finalRound.averageRetention}%</b>
                  </div>
                  <div className="slr-retention-bars">
                    {finalRound.retentionPoints.map((point, index) => (
                      <div
                        key={`retention-${resultKey}-${index}`}
                        className="slr-retention-col"
                        title={`第 ${index + 1} 个阶段：${point}%`}
                      >
                        <i style={{ height: `${Math.max(8, point)}%` }} />
                        <span>{index + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="slr-flow-bar" role="status">
                {FLOW_SUMMARY_TEXT}
              </div>
            </section>
          ) : null}
        </div>
      )}

      {prompterOpen && result ? (
        <PrompterOverlay
          mode={mode}
          segments={result.segments}
          spokenOf={spokenOf}
          onClose={() => setPrompterOpen(false)}
        />
      ) : null}
      {canvasOpen ? <FlowCanvasOverlay mode={mode} onClose={() => setCanvasOpen(false)} /> : null}

      <footer className="slr-page-footer">{previewFooterNote()}</footer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 结果子组件                                                           */
/* ------------------------------------------------------------------ */

function useEscapeClose(onClose: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

function PanelPager({
  page,
  pageCount,
  onChange,
}: {
  page: number
  pageCount: number
  onChange: (next: number) => void
}) {
  if (pageCount <= 1) return null
  return (
    <div className="slr-side-pager">
      <button
        type="button"
        className="slr-btn slr-btn--tiny"
        disabled={page === 0}
        onClick={() => onChange(Math.max(0, page - 1))}
      >
        <ChevronLeft size={14} aria-hidden="true" /> 上一页
      </button>
      <span className="slr-side-pager-meta" aria-live="polite">
        {page + 1} / {pageCount}
      </span>
      <button
        type="button"
        className="slr-btn slr-btn--tiny"
        disabled={page >= pageCount - 1}
        onClick={() => onChange(Math.min(pageCount - 1, page + 1))}
      >
        下一页 <ChevronRight size={14} aria-hidden="true" />
      </button>
    </div>
  )
}

type ResultViewProps = {
  segments: ReferenceScriptSegment[]
  review: ReferenceReviewItem[]
  spokenOf: (segment: ReferenceScriptSegment) => string
  onEdit: (id: string, next: string) => void
  onAlternate: (segment: ReferenceScriptSegment) => void
  editedIds: Set<string>
  altIds: Set<string>
  onCopy: () => void
}

function VideoResultView({
  segments,
  review,
  spokenOf,
  onEdit,
  onAlternate,
  editedIds,
  altIds,
  onCopy,
}: ResultViewProps) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const current = segments[Math.min(active, segments.length - 1)]
  const reviewById = new Map(review.map((item) => [item.segmentId, item]))
  const total = segments.at(-1)?.endSec ?? 0

  useEffect(() => {
    if (!playing || segments.length < 2) return
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    const id = window.setInterval(() => {
      setActive((prev) => Math.min(segments.length - 1, prev + 1))
    }, 2300)
    return () => window.clearInterval(id)
  }, [playing, segments.length])

  useEffect(() => {
    if (playing && active >= segments.length - 1) setPlaying(false)
  }, [active, playing, segments.length])

  return (
    <div className="slr-video">
      {current ? (
        <div className="slr-phone-wrap">
          <div className="slr-phone" aria-label="竖屏手机预览">
            <div className="slr-phone-meta">
              <span className="slr-phone-tag">
                {String(active + 1).padStart(2, '0')} · {current.name}
              </span>
              <span>
                {formatTimecode(current.startSec)} / {formatTimecode(total)}
              </span>
            </div>
            <div className="slr-phone-body">
              <p
                className={`slr-phone-caption${
                  spokenOf(current).length > 80
                    ? ' slr-phone-caption--compact'
                    : spokenOf(current).length > 40
                      ? ' slr-phone-caption--medium'
                      : ''
                }`}
              >
                {spokenOf(current)}
              </p>
            </div>
            {current.visual ? (
              <div className="slr-phone-hint">
                <span>画面：</span>
                {current.visual}
              </div>
            ) : null}
            <div className="slr-phone-bar">
              {segments.map((segment, index) => (
                <button
                  key={segment.id}
                  type="button"
                  style={{ flex: Math.max(0.4, segment.share) }}
                  data-on={index <= active || undefined}
                  aria-label={`跳到第 ${index + 1} 段：${segment.name}`}
                  onClick={() => setActive(index)}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            className={`slr-btn slr-btn--tiny slr-play-btn${playing ? ' slr-play-btn--on' : ''}`}
            aria-pressed={playing}
            onClick={() => {
              if (!playing) setActive(0)
              setPlaying((value) => !value)
            }}
          >
            {playing ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
            {playing ? '暂停预演' : '预演节奏'}
          </button>
        </div>
      ) : null}

      <div className="slr-story">
        {segments.map((segment, index) => {
          const item = reviewById.get(segment.id)
          const usingAlt = altIds.has(segment.id)
          const isEdited = editedIds.has(segment.id)
          return (
            <div
              key={segment.id}
              className="slr-story-row"
              data-selected={index === active || undefined}
              onClick={() => setActive(index)}
            >
              <div className="slr-story-no">
                <b>{String(index + 1).padStart(2, '0')}</b>
                <span>
                  {formatTimecode(segment.startSec)}–{formatTimecode(segment.endSec)}
                </span>
              </div>
              <div className="slr-story-main">
                <div className="slr-story-title">
                  <span className="slr-story-name">{segment.name}</span>
                  {segment.purpose ? <span className="slr-story-purpose">{segment.purpose}</span> : null}
                </div>
                <textarea
                  className="slr-story-text"
                  rows={3}
                  value={spokenOf(segment)}
                  aria-label={`第 ${index + 1} 段口播，可直接编辑`}
                  onFocus={() => setActive(index)}
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => onEdit(segment.id, event.target.value)}
                />
                {segment.visual ? <p className="slr-story-visual">画面：{segment.visual}</p> : null}
                {item?.mustFix ? (
                  <p className="slr-note slr-note--flag">
                    <TriangleAlert size={13} aria-hidden="true" /> 评审认为这一段会掉线：{item.primaryIssue}
                    {item.improvementDirection ? `｜建议：${item.improvementDirection}` : ''}
                  </p>
                ) : null}
                <div className="slr-story-tools">
                  <button
                    type="button"
                    className="slr-btn slr-btn--tiny"
                    onClick={(event) => {
                      event.stopPropagation()
                      onCopy()
                    }}
                  >
                    <Copy size={13} aria-hidden="true" /> 复制
                  </button>
                  <button
                    type="button"
                    className="slr-btn slr-btn--tiny"
                    onClick={(event) => {
                      event.stopPropagation()
                      onAlternate(segment)
                    }}
                  >
                    <Sparkles size={13} aria-hidden="true" /> 换一版
                  </button>
                  {usingAlt ? <span className="slr-flag">当前显示的是「换一版」结果</span> : null}
                  {isEdited ? <span className="slr-flag">已手工修改</span> : null}
                  {segment.versions.length > 1 ? (
                    <span className="slr-timechip">已迭代 {segment.versions.length} 版</span>
                  ) : null}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function LiveResultView({
  segments,
  review,
  spokenOf,
  onEdit,
  onAlternate,
  editedIds,
  altIds,
  onOpenPrompter,
  onCopy,
}: ResultViewProps & { onOpenPrompter: () => void }) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [checklistPage, setChecklistPage] = useState(0)
  const [timelinePage, setTimelinePage] = useState(0)
  const reviewById = new Map(review.map((item) => [item.segmentId, item]))
  const current = segments[Math.min(active, segments.length - 1)]

  useEffect(() => {
    if (!playing || segments.length < 2) return
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    const id = window.setInterval(() => {
      setActive((prev) => Math.min(segments.length - 1, prev + 1))
    }, 3200)
    return () => window.clearInterval(id)
  }, [playing, segments.length])

  useEffect(() => {
    if (playing && active >= segments.length - 1) setPlaying(false)
  }, [active, playing, segments.length])

  useEffect(() => {
    setTimelinePage(Math.floor(active / 5))
  }, [active])

  const checklist: Array<{ key: string; time: string; type: string; text: string }> = [
    { key: 'pre', time: '开播前', type: '', text: '检查灯光、产品、福利链接与网络。' },
  ]
  for (const segment of segments) {
    if (segment.nodes?.length) {
      segment.nodes.forEach((node, index) => {
        checklist.push({
          key: `${segment.id}-${index}`,
          time: formatTimecode(segment.startSec),
          type: node.type,
          text: node.action,
        })
      })
    }
    if (segment.action) {
      checklist.push({
        key: `${segment.id}-a`,
        time: formatTimecode(segment.startSec),
        type: '',
        text: segment.action,
      })
    }
  }

  const done = checklist.filter((item) => checked[item.key]).length
  const checklistPageCount = Math.max(1, Math.ceil(checklist.length / 6))
  const safeChecklistPage = Math.min(checklistPage, checklistPageCount - 1)
  const checklistSlice = checklist.slice(safeChecklistPage * 6, safeChecklistPage * 6 + 6)

  const timelinePageCount = Math.max(1, Math.ceil(segments.length / 5))
  const safeTimelinePage = Math.min(timelinePage, timelinePageCount - 1)
  const timelineSlice = segments.slice(safeTimelinePage * 5, safeTimelinePage * 5 + 5)

  return (
    <div className="slr-live">
      <nav className="slr-live-timeline" aria-label="流程时间轴">
        <div className="slr-live-timeline-list">
          {timelineSlice.map((segment, localIndex) => {
            const index = safeTimelinePage * 5 + localIndex
            return (
              <button
                key={segment.id}
                type="button"
                className="slr-live-block"
                data-selected={index === active || undefined}
                style={{ flex: `${Math.max(0.5, segment.share * 10)} 1 0` }}
                onClick={() => setActive(index)}
              >
                <small>{formatTimecode(segment.startSec)}</small>
                <b>{segment.name}</b>
                {segment.nodes?.length ? (
                  <span className="slr-live-nodes">
                    {segment.nodes.map((node, nodeIndex) => (
                      <span key={`${node.type}-${nodeIndex}`} className="slr-node" data-type={node.type}>
                        {node.type}
                      </span>
                    ))}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
        <PanelPager page={safeTimelinePage} pageCount={timelinePageCount} onChange={setTimelinePage} />
      </nav>

      {current ? (
        <section className="slr-live-prompter" aria-label="主播提词面板">
          <div className="slr-live-prompter-head">
            <span>
              第 {active + 1} 章，{formatTimecode(current.startSec)} 开始
            </span>
            <b>{current.name}</b>
          </div>
          <div className="slr-live-prompter-scroll">
            <textarea
              className="slr-live-text"
              value={spokenOf(current)}
              aria-label={`第 ${active + 1} 章口播，可直接编辑`}
              onChange={(event) => onEdit(current.id, event.target.value)}
            />
            <div className="slr-live-note">
              {current.purpose ? (
                <p>
                  本章目的：<b>{current.purpose}</b>
                </p>
              ) : null}
              {current.action ? (
                <p>
                  互动与动作：<b>{current.action}</b>
                </p>
              ) : null}
              {reviewById.get(current.id)?.mustFix ? (
                <p className="slr-note slr-note--flag">
                  <TriangleAlert size={13} aria-hidden="true" /> 评审认为这一章会冷场：
                  {reviewById.get(current.id)?.primaryIssue}
                </p>
              ) : null}
            </div>
          </div>
          <div className="slr-live-prompter-foot">
            <button
              type="button"
              className="slr-btn slr-btn--tiny"
              disabled={active === 0}
              onClick={() => setActive((value) => Math.max(0, value - 1))}
            >
              上一章
            </button>
            <button
              type="button"
              className="slr-btn slr-btn--tiny"
              disabled={active >= segments.length - 1}
              onClick={() => setActive((value) => Math.min(segments.length - 1, value + 1))}
            >
              下一章
            </button>
            <button type="button" className="slr-btn slr-btn--tiny" onClick={() => onAlternate(current)}>
              <Sparkles size={13} aria-hidden="true" /> 换一版
            </button>
            <button
              type="button"
              className="slr-btn slr-btn--tiny"
              aria-pressed={playing}
              onClick={() => {
                if (!playing) setActive(0)
                setPlaying((value) => !value)
              }}
            >
              {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
              {playing ? '暂停预演' : '预演流程'}
            </button>
            <button type="button" className="slr-btn slr-btn--tiny" onClick={onOpenPrompter}>
              <Maximize2 size={13} aria-hidden="true" /> 全屏提词器
            </button>
            <button type="button" className="slr-btn slr-btn--tiny" onClick={onCopy}>
              <Copy size={13} aria-hidden="true" /> 复制本章
            </button>
          </div>
          {altIds.has(current.id) ? <p className="slr-flag">当前显示的是「换一版」结果</p> : null}
          {editedIds.has(current.id) ? <p className="slr-flag">已手工修改</p> : null}
        </section>
      ) : null}

      <aside className="slr-live-aside">
        <div className="slr-checklist">
          <h5>
            控场清单（{done}/{checklist.length}）
          </h5>
          <div className="slr-checklist-list">
            {checklistSlice.map((item) => (
              <label key={item.key}>
                <input
                  type="checkbox"
                  checked={Boolean(checked[item.key])}
                  onChange={(event) =>
                    setChecked((prev) => ({ ...prev, [item.key]: event.target.checked }))
                  }
                />
                <span>
                  {item.type ? (
                    <span className="slr-node" data-type={item.type}>
                      {item.type}
                    </span>
                  ) : null}{' '}
                  {item.text}
                  <small>{item.time}</small>
                </span>
              </label>
            ))}
          </div>
          <PanelPager
            page={safeChecklistPage}
            pageCount={checklistPageCount}
            onChange={setChecklistPage}
          />
        </div>
      </aside>
    </div>
  )
}

function ReplicaBreakdownCard({ breakdown }: { breakdown: ReplicaBreakdown }) {
  return (
    <div className="slr-quick-breakdown" aria-live="polite">
      <div className="slr-quick-breakdown-head">
        <span className="slr-quick-breakdown-title">爆款拆解 · 本地示例</span>
        <span className="slr-quick-breakdown-meta">
          {breakdown.charCount} 字 · 约 {breakdown.estimatedSeconds} 秒 · {breakdown.segments.length} 段
        </span>
      </div>
      <div className="slr-quick-breakdown-block">
        <span className="slr-quick-breakdown-label">爆款拆解</span>
        <p>{breakdown.breakdown}</p>
      </div>
      <div className="slr-quick-breakdown-block">
        <span className="slr-quick-breakdown-label">素材对照</span>
        <p>{breakdown.transfer}</p>
      </div>
      <ol className="slr-quick-breakdown-segments">
        {breakdown.segments.map((segment, index) => (
          <li key={`${index}-${segment.role}`}>
            <span className="slr-seg-role">{segment.role}</span>
            <span>{segment.text}</span>
          </li>
        ))}
      </ol>
      <div className="slr-quick-breakdown-tags">
        {breakdown.techniques.map((technique) => (
          <span key={technique} className="slr-quick-tag">
            {technique}
          </span>
        ))}
      </div>
      <div className="slr-quick-breakdown-caption">
        可复用的结构：
        <ul>
          {breakdown.repeatable.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <details className="slr-quick-breakdown-slots">
        <summary>逐段替换提示（{breakdown.slots.length} 段）</summary>
        <ul>
          {breakdown.slots.map((slot, index) => (
            <li key={`${index}-${slot.role}`}>
              <b>{slot.role}</b>
              <span>原句节选：{slot.source}</span>
              <span>替换为：{slot.fillWith}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

function PrompterOverlay({
  mode,
  segments,
  spokenOf,
  onClose,
}: {
  mode: ScriptReferenceMode
  segments: ReferenceScriptSegment[]
  spokenOf: (segment: ReferenceScriptSegment) => string
  onClose: () => void
}) {
  const [fontSize, setFontSize] = useState(34)
  useEscapeClose(onClose)
  return (
    <div
      className="slr-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="slr-dialog slr-prompter-dialog" role="dialog" aria-modal="true" aria-label="全屏提词器">
        <div className="slr-dialog-head">
          <div>
            <span className="slr-dialog-kicker">本地提词预览 · {mode === 'video' ? '短视频脚本' : '直播脚本'}</span>
            <h2>全屏提词器</h2>
          </div>
          <div className="slr-dialog-actions">
            <button
              type="button"
              className="slr-btn slr-btn--tiny"
              aria-label="缩小提词字号"
              onClick={() => setFontSize((value) => Math.max(18, value - 2))}
            >
              A−
            </button>
            <button
              type="button"
              className="slr-btn slr-btn--tiny"
              aria-label="放大提词字号"
              onClick={() => setFontSize((value) => Math.min(56, value + 2))}
            >
              A+
            </button>
            <button type="button" className="slr-icon-btn" aria-label="关闭提词器" onClick={onClose}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="slr-prompter-scroll" style={{ fontSize: `${fontSize}px` }}>
          {segments.map((segment) => (
            <div key={segment.id} className="slr-prompter-chapter">
              <span>
                {formatTimecode(segment.startSec)} · {segment.name}
              </span>
              <p>{spokenOf(segment)}</p>
            </div>
          ))}
        </div>
        <div className="slr-dialog-foot">
          UI 预览：仅展示示例口播，不连接真实提词设备，也不会进入浏览器全屏或开始计时。
        </div>
      </div>
    </div>
  )
}

function FlowCanvasOverlay({ mode, onClose }: { mode: ScriptReferenceMode; onClose: () => void }) {
  useEscapeClose(onClose)
  return (
    <div
      className="slr-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="slr-dialog slr-flow-dialog" role="dialog" aria-modal="true" aria-label="流程画布">
        <div className="slr-dialog-head">
          <div>
            <span className="slr-dialog-kicker">静态示例 · 未运行</span>
            <h2>{mode === 'video' ? '短视频脚本 · 生产流程画布' : '直播脚本 · 生产流程画布'}</h2>
          </div>
          <button type="button" className="slr-icon-btn" aria-label="关闭流程画布" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="slr-flow-grid">
          {SCRIPT_WORKFLOW_STAGES.map((stage, index) => (
            <article key={stage.id} className="slr-flow-stage">
              <header>
                <span>0{index + 1}</span>
                <b>{stage.roleName}</b>
                <em>{stage.roleTag}</em>
              </header>
              <p>{stage.principle}</p>
              <footer>{stage.kind === 'algo' ? '纯算法' : '模型阶段（样例）'} · 未运行</footer>
            </article>
          ))}
        </div>
        <div className="slr-dialog-foot">
          UI 预览：以上为原版八阶段的静态说明，本页没有运行任何模型、检索或校验步骤。
        </div>
      </div>
    </div>
  )
}
