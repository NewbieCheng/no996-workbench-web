/**
 * 短视频 / 直播脚本 UI 参考的纯函数模型。
 *
 * 只做本地状态推导、示例结果拼装和边界校验：不导入旧 agent / services / api，
 * 不读写浏览器存储，不发起请求，不创建或下载文件，也不执行任何 HTML 字符串。
 */
import {
  DEFAULT_CUSTOM_LIVE_LABELS,
  DEFAULT_CUSTOM_VIDEO_LABELS,
  FIELD_PRESETS,
  GOAL_LABELS,
  LIVE_DURATIONS,
  LIVE_GOALS,
  LIVE_PLATFORMS,
  LIVE_QUICK_SEGMENTS,
  LIVE_STRUCTURE_PRESETS,
  MAX_CUSTOM_SEGMENTS,
  PLATFORM_HINTS,
  QUICK_IDEA_TEMPLATES,
  QUICK_PURPOSE_LABELS,
  QUICK_VIDEO_FRAMEWORKS,
  QUICK_VIDEO_PURPOSES,
  SAMPLE_MATERIALS,
  SAMPLE_PERSONA_NAME,
  SCRIPT_PURPOSES,
  SCRIPT_WORKFLOW_STAGES,
  SEGMENT_WEIGHTS,
  VIDEO_DURATIONS,
  VIDEO_PLATFORMS,
  VIDEO_QUICK_SEGMENTS,
} from './data.ts'
import type {
  DurationOption,
  LiveStructurePreset,
  QuickVideoFramework,
  QuickVideoPurpose,
  ReferenceMaterialField,
  ReferencePurpose,
  ReferencePurposeStructure,
  ReferenceScriptConfig,
  ReferenceStructureSelection,
  ReplicaLength,
  ScriptReferenceGoal,
  ScriptReferenceMode,
  VideoPurposeId,
} from './data.ts'

export * from './data.ts'

/* ------------------------------------------------------------------ */
/* 配置读写辅助                                                         */
/* ------------------------------------------------------------------ */

export function createDefaultConfig(mode: ScriptReferenceMode): ReferenceScriptConfig {
  const isVideo = mode === 'video'
  return {
    mode,
    product: '',
    intro: '',
    durationSec: isVideo ? VIDEO_DURATIONS[1].seconds : LIVE_DURATIONS[2].seconds,
    goal: isVideo ? '获客' : '成交',
    materials: {},
    structure: { kind: 'auto' },
    audience: '',
    sellingPoints: '',
    pain: '',
    strength: 50,
    platform: '抖音',
    mustWords: [],
    bannedWords: [],
    offer: '',
    interactionNodes: 3,
    refGood: '',
    refCompetitor: '',
  }
}

export function cloneConfig(config: ReferenceScriptConfig): ReferenceScriptConfig {
  const structure: ReferenceStructureSelection =
    config.structure.kind === 'custom'
      ? { kind: 'custom', text: config.structure.text }
      : config.structure.kind === 'preset'
        ? { kind: 'preset', presetId: config.structure.presetId }
        : { kind: 'auto' }
  return {
    ...config,
    purpose: config.purpose,
    materials: { ...config.materials },
    structure,
    mustWords: [...config.mustWords],
    bannedWords: [...config.bannedWords],
  }
}

export function durationOptionsFor(mode: ScriptReferenceMode): DurationOption[] {
  return mode === 'video' ? VIDEO_DURATIONS : LIVE_DURATIONS
}

export function platformOptionsFor(mode: ScriptReferenceMode): readonly string[] {
  return mode === 'video' ? VIDEO_PLATFORMS : LIVE_PLATFORMS
}

export function videoTargetChars(seconds: number): number {
  return Math.round((seconds * 25) / 6)
}

export function strengthLabel(value: number): '轻度种草' | '平衡' | '强促单' {
  if (value < 34) return '轻度种草'
  if (value < 67) return '平衡'
  return '强促单'
}

export function formatDurationLabel(seconds: number): string {
  if (seconds < 60) return `${seconds} 秒`
  if (seconds % 3600 === 0) return `${seconds / 3600} 小时`
  return `${seconds / 60} 分钟`
}

export function durationPartsFor(
  seconds: number,
  mode: ScriptReferenceMode,
): { value: string; unit: string } {
  const found = durationOptionsFor(mode).find((item) => item.seconds === seconds)
  const label = found?.label ?? `${seconds}秒`
  const match = label.match(/^(\d+)(.+)$/u)
  return { value: match?.[1] ?? String(seconds), unit: match?.[2] ?? '秒' }
}

export function goalLabel(goal: ScriptReferenceGoal): string {
  return GOAL_LABELS[goal] ?? goal
}

export function parseWordList(text: string): string[] {
  return text
    .split(/[\n,，、;；]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function formatWordList(list: readonly string[]): string {
  return list.join('、')
}

/* ------------------------------------------------------------------ */
/* 目的 / 结构选项                                                      */
/* ------------------------------------------------------------------ */

export function purposeById(id: VideoPurposeId | undefined | null): ReferencePurpose | null {
  if (!id) return null
  return SCRIPT_PURPOSES.find((item) => item.id === id) ?? null
}

export function structuresForPurpose(id: VideoPurposeId | undefined | null): ReferencePurposeStructure[] {
  return purposeById(id)?.structures ?? []
}

export function materialsForPurpose(id: VideoPurposeId | undefined | null): ReferenceMaterialField[] {
  return purposeById(id)?.materials ?? []
}

export function purposeStructureById(
  purposeId: VideoPurposeId | undefined | null,
  structureId: string | undefined | null,
): ReferencePurposeStructure | null {
  if (!structureId) return null
  return structuresForPurpose(purposeId).find((item) => item.id === structureId) ?? null
}

export function goalOfPurpose(id: VideoPurposeId): '获客' | '人设' | '观点干货' | '转化' {
  switch (id) {
    case 'acquisition':
      return '获客'
    case 'persona':
      return '人设'
    case 'opinion':
      return '观点干货'
    case 'conversion':
      return '转化'
  }
}

export function selectPurpose(config: ReferenceScriptConfig, purposeId: VideoPurposeId): ReferenceScriptConfig {
  return {
    ...config,
    purpose: purposeId,
    goal: goalOfPurpose(purposeId),
    // 目的变化必须清空旧结构，避免出现「人设型 + 获客结构」的错配。
    structure: { kind: 'auto' },
  }
}

export function selectStructurePreset(config: ReferenceScriptConfig, presetId: string): ReferenceScriptConfig {
  return { ...config, structure: { kind: 'preset', presetId } }
}

export function parseCustomSegments(text: string): string[] {
  return text
    .split(/[+＋]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function normalizeCustomSegments(
  labels: readonly string[],
  mode: ScriptReferenceMode,
): string[] | null {
  const cleaned: string[] = []
  for (const raw of labels) {
    const name = raw.trim()
    if (!name || cleaned.includes(name)) continue
    cleaned.push(name)
    if (cleaned.length >= MAX_CUSTOM_SEGMENTS[mode]) break
  }
  return cleaned.length >= 2 ? cleaned : null
}

export function commitCustomSegments(
  config: ReferenceScriptConfig,
  labels: readonly string[],
): ReferenceScriptConfig {
  const normalized = normalizeCustomSegments(labels, config.mode)
  if (!normalized) return config
  return { ...config, structure: { kind: 'custom', text: normalized.join(' + ') } }
}

export function activeLivePresetId(config: ReferenceScriptConfig): string {
  if (config.mode !== 'live') return ''
  if (config.structure.kind === 'custom') return 'custom'
  if (config.structure.kind === 'preset' && config.structure.presetId) {
    const presetId = config.structure.presetId
    return LIVE_STRUCTURE_PRESETS.some((item) => item.id === presetId)
      ? presetId
      : 'live-five-chapter'
  }
  return 'live-five-chapter'
}

export function livePresetById(id: string | undefined | null): LiveStructurePreset | null {
  if (!id) return null
  return LIVE_STRUCTURE_PRESETS.find((item) => item.id === id) ?? null
}

export function quickSegmentsFor(mode: ScriptReferenceMode): readonly string[] {
  return mode === 'video' ? VIDEO_QUICK_SEGMENTS : LIVE_QUICK_SEGMENTS
}

export function defaultCustomLabelsFor(mode: ScriptReferenceMode): string[] {
  return mode === 'video' ? [...DEFAULT_CUSTOM_VIDEO_LABELS] : [...DEFAULT_CUSTOM_LIVE_LABELS]
}

export function isHookSegment(name: string): boolean {
  return /场景|对话|痛点|钩子|开场|暖场|留人/.test(name)
}

/* ------------------------------------------------------------------ */
/* 预览与结构解析                                                       */
/* ------------------------------------------------------------------ */

export type ResolvedStructureSegment = { name: string; purpose: string; share: number }
export type PreviewSegment = { name: string; seconds: number; highlight: boolean; flexWeight: number }

function customSegmentsToResolved(text: string, mode: ScriptReferenceMode): ResolvedStructureSegment[] {
  const labels = parseCustomSegments(text)
  if (!labels.length) return []
  const weights = labels.map((name) => SEGMENT_WEIGHTS[name] ?? 1)
  const sum = weights.reduce((total, weight) => total + weight, 0) || 1
  return labels.map((name, index) => ({
    name,
    purpose:
      mode === 'video'
        ? '按自定义结构承担这一段的表达任务（示例职责说明，可在成稿中修改）'
        : '按自定义环节推进本场直播（示例职责说明）',
    share: (weights[index] ?? 1) / sum,
  }))
}

export function resolveStructureSegments(config: ReferenceScriptConfig): ResolvedStructureSegment[] {
  if (config.structure.kind === 'custom') {
    return customSegmentsToResolved(config.structure.text, config.mode)
  }

  if (config.mode === 'video') {
    if (!config.purpose) return []
    if (config.structure.kind !== 'preset') return []
    const hit = purposeStructureById(config.purpose, config.structure.presetId)
    if (!hit) return []
    const sum = hit.segments.reduce((total, item) => total + item.share, 0) || 1
    return hit.segments.map((item) => ({
      name: item.name,
      purpose: item.purpose,
      share: item.share / sum,
    }))
  }

  const presetId =
    config.structure.kind === 'preset' && config.structure.presetId
      ? config.structure.presetId
      : 'live-five-chapter'
  const preset = livePresetById(presetId) ?? LIVE_STRUCTURE_PRESETS[0]
  return preset.segmentLabels.map((name, index) => ({
    name,
    purpose: liveSegmentPurpose(name),
    share: preset.shares[index] ?? 1 / Math.max(1, preset.segmentLabels.length),
  }))
}

function liveSegmentPurpose(name: string): string {
  if (/开场|暖场|留人/.test(name)) return '留住划过人群，建立第一印象并拉升停留'
  if (/产品|演示|实物/.test(name)) return '讲清核心卖点与使用过程，区分事实与用户价值'
  if (/痛点|场景|问题|案例/.test(name)) return '用具体场景还原问题，拉近距离'
  if (/福利|促单|行动|收尾/.test(name)) return '说清真实条件与行动入口，不虚构优惠'
  if (/信任|证据/.test(name)) return '提供可核对的证据与支持方式'
  return '按章节职责推进本场直播'
}

export function previewSegmentsFor(config: ReferenceScriptConfig): PreviewSegment[] {
  const resolved = resolveStructureSegments(config)
  if (!resolved.length) return []
  const total = Math.max(1, Math.round(config.durationSec))
  const weightSum = resolved.reduce((sum, item) => sum + item.share, 0) || 1
  return resolved.map((item) => {
    const weight = item.share / weightSum
    return {
      name: item.name,
      seconds: Math.max(1, Math.round(total * weight)),
      highlight: isHookSegment(item.name),
      flexWeight: weight,
    }
  })
}

export function countFilledOptionalFields(config: ReferenceScriptConfig): { filled: number; total: number } {
  const isVideo = config.mode === 'video'
  const checks = [
    Boolean(config.intro.trim()),
    Boolean(config.audience.trim()),
    Boolean(config.sellingPoints.trim()),
    Boolean(config.pain.trim()),
    config.strength !== 50,
    Boolean(config.mustWords.length),
    Boolean(config.bannedWords.length),
    Boolean(config.refGood.trim()),
    Boolean(config.refCompetitor.trim()),
    !isVideo && Boolean(config.offer.trim()),
    !isVideo && (config.interactionNodes ?? 3) !== 3,
  ]
  const relevant = isVideo ? checks.slice(0, 8) : checks
  return { filled: relevant.filter(Boolean).length, total: relevant.length }
}

export function configurationSignature(config: ReferenceScriptConfig): string {
  const materials = Object.fromEntries(
    Object.entries(config.materials)
      .filter(([, value]) => typeof value === 'string' && value.trim())
      .sort(([a], [b]) => a.localeCompare(b)),
  )
  return JSON.stringify({
    mode: config.mode,
    product: config.product,
    intro: config.intro,
    durationSec: config.durationSec,
    goal: config.goal,
    purpose: config.purpose ?? '',
    materials,
    structure: config.structure,
    audience: config.audience,
    sellingPoints: config.sellingPoints,
    pain: config.pain,
    strength: config.strength,
    platform: config.platform,
    mustWords: config.mustWords,
    bannedWords: config.bannedWords,
    offer: config.offer,
    interactionNodes: config.interactionNodes ?? 3,
    refGood: config.refGood,
    refCompetitor: config.refCompetitor,
  })
}

/* ------------------------------------------------------------------ */
/* 高级向导：提交前资料完整性检查                                        */
/* ------------------------------------------------------------------ */

export type ReferenceReadinessIssue = {
  field: string
  label: string
  reason: string
  step: 1 | 2
}

export function checkReadiness(config: ReferenceScriptConfig): ReferenceReadinessIssue[] {
  const issues: ReferenceReadinessIssue[] = []
  if (!config.product.trim()) {
    issues.push({ field: 'product', label: '产品或主题', reason: '请先填写要写的内容主题', step: 1 })
  }
  // 直播沿用原版规则：产品名 + 目标即可，不做关键事实强校验。
  if (config.mode === 'live') return issues

  const purpose = purposeById(config.purpose)
  if (!purpose) {
    issues.push({
      field: 'purpose',
      label: '创作目的',
      reason: '请先选择创作目的（获客 / 人设 / 观点·干货 / 转化）',
      step: 1,
    })
  }

  const structureReady =
    config.structure.kind === 'custom'
      ? Boolean(config.structure.text.trim())
      : config.structure.kind === 'preset' && Boolean(config.structure.presetId)
  if (!structureReady) {
    issues.push({
      field: 'structure',
      label: '叙事结构',
      reason: purpose ? `请从「${purpose.label}」下选择一套叙事结构` : '请选择一套叙事结构',
      step: 1,
    })
  }

  for (const field of materialsForPurpose(config.purpose)) {
    if (!field.required) continue
    if (config.materials[field.key]?.trim()) continue
    issues.push({
      field: `materials.${field.key}`,
      label: field.label,
      reason: `缺少「${field.label}」：模型不能替你编，请补充后再生成`,
      step: 2,
    })
  }
  return issues
}

export function readinessSummary(issues: readonly ReferenceReadinessIssue[]): string {
  if (!issues.length) return ''
  return `还缺 ${issues.length} 项：${issues.map((issue) => issue.label).join('、')}`
}

export type AdvancedRequestCheck =
  | { ok: true; message?: undefined; step?: undefined }
  | { ok: false; message: string; step: 0 | 1 | 2 }

export function validateAdvancedRequest(config: ReferenceScriptConfig): AdvancedRequestCheck {
  if (!config.product.trim()) {
    return { ok: false, message: '请先填写产品或主题。', step: 0 }
  }
  const issues = checkReadiness(config)
  if (!issues.length) return { ok: true }
  return {
    ok: false,
    message: readinessSummary(issues),
    step: issues.some((issue) => issue.step === 2) ? 2 : 1,
  }
}

/** 示例素材：填入当前目的下所有必填事实，让示例结果可以不编造地走到。 */
export function sampleMaterialsForPurpose(
  purposeId: VideoPurposeId | undefined | null,
): Record<string, string> {
  if (!purposeId) return {}
  return { ...SAMPLE_MATERIALS[purposeId] }
}

/** 「填入本步示例」：不改已填内容，只补空着的选填示例与必填事实。 */
export function fillSampleDetails(config: ReferenceScriptConfig): ReferenceScriptConfig {
  const next: ReferenceScriptConfig = cloneConfig(config)
  if (!next.intro.trim()) next.intro = FIELD_PRESETS.intro[0]
  if (!next.audience.trim()) next.audience = FIELD_PRESETS.audience[0]
  if (!next.sellingPoints.trim()) next.sellingPoints = FIELD_PRESETS.sellingPoints[0]
  if (!next.pain.trim()) next.pain = FIELD_PRESETS.pain[0]
  if (next.mode === 'video' && next.purpose) {
    for (const field of materialsForPurpose(next.purpose)) {
      if (field.required && !next.materials[field.key]?.trim()) {
        const sample = SAMPLE_MATERIALS[next.purpose]?.[field.key]
        if (sample) next.materials[field.key] = sample
      }
    }
  }
  return next
}

/* ------------------------------------------------------------------ */
/* 示例结果                                                             */
/* ------------------------------------------------------------------ */

export type ReferenceScriptNodeType = '互动' | '福利' | '促单' | '演示'
export type ReferenceScriptNode = { type: ReferenceScriptNodeType; action: string }
export type ReferenceScriptSegment = {
  id: string
  name: string
  purpose: string
  share: number
  startSec: number
  endSec: number
  spoken: string
  visual?: string
  action?: string
  nodes?: ReferenceScriptNode[]
  libraryIds: string[]
  versions: Array<{ round: number; spoken: string }>
}
export type ReferenceReviewItem = {
  segmentId: string
  retention: number
  primaryIssue: string
  improvementDirection: string
  mustFix: boolean
}
export type ReferenceRound = {
  round: number
  retentionPoints: number[]
  averageRetention: number
  conversion: number
  composite: number
}
export type ReferenceHardCheckHit = { label: string; detail: string }
export type ReferenceHardCheck = { pass: boolean; hits: ReferenceHardCheckHit[]; charCount: number }
export type ReferenceScriptResult = {
  config: ReferenceScriptConfig
  segments: ReferenceScriptSegment[]
  rounds: ReferenceRound[]
  hardCheck: ReferenceHardCheck
  review: ReferenceReviewItem[]
  usedMock: true
  assumption: string
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(safe / 60)
  const rest = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

function countChars(text: string): number {
  return text.replace(/\s/g, '').length
}

function assignTimes(
  shares: readonly number[],
  durationSec: number,
): Array<{ share: number; startSec: number; endSec: number }> {
  const total = Math.max(1, Math.round(durationSec))
  const sum = shares.reduce((acc, value) => acc + (Number.isFinite(value) ? Math.max(0, value) : 0), 0)
  const normalized = sum > 0 ? shares.map((value) => Math.max(0, value) / sum) : shares.map(() => 1 / Math.max(1, shares.length))
  let cumulative = 0
  return normalized.map((share, index) => {
    const startSec = Math.round(total * cumulative)
    cumulative += share
    const endSec = index === normalized.length - 1 ? total : Math.round(total * cumulative)
    return { share, startSec, endSec: Math.max(startSec + 1, endSec) }
  })
}

function sampleProductName(config: ReferenceScriptConfig): string {
  return config.product.trim() || 'AI超级助理（示例）'
}

function sampleVideoVisual(name: string, index: number): string {
  if (/痛点|问题|困境|处境|场景|提问|症状/.test(name)) {
    return '近景：把人物放进真实使用场景，字幕只保留本段关键词。'
  }
  if (/卖点|证据|交付|演示|操作|步骤|产品|清单|拆解|依据/.test(name)) {
    return '操作演示：按步骤展示真实使用过程，交付内容与资料清单逐项入镜。'
  }
  if (/行动|入口|引导|收尾|号召|下一步/.test(name)) {
    return '中景：人物面对镜头自然收尾，字幕给出下一步可以做什么。'
  }
  if (index % 2 === 0) {
    return '近景：自然光下的产品与场景同框，画面留白，字幕放在下方安全区。'
  }
  return '细节特写：焦点落在本段要讲的具体信息上，不做夸张特效。'
}

function sampleVideoSpoken(
  config: ReferenceScriptConfig,
  segment: ResolvedStructureSegment,
  index: number,
): string {
  const product = sampleProductName(config)
  if (/钩子|点名|症状|痛点|紧急|表象|过去的想法|常见做法|面临|工作现场|真实错误|情境|具体问题|主要顾虑|警告|反常识判断|抛出/.test(segment.name)) {
    if (index === 0) {
      return `你有没有这样的时刻：想用${product}做内容，却被一堆说法绕晕了？今天用一分钟，把这件事说清楚。`
    }
    return `很多人用${product}时，最常卡在这里：不知道资料怎么准备，只能看谁说得更热闹。`
  }
  if (/行动|入口|引导|收尾|号召|下一步|预告|结尾/.test(segment.name)) {
    return `如果你也在用${product}，可以先收藏这份思路，或者到产品资料页核对具体信息；适不适合，自己看完再决定。`
  }
  if (/事件|经历|转折|选择|原则|故事|难点|处理|体会|案例/.test(segment.name)) {
    return `我是做产品内容的示例主理人。我们聊过身边不少朋友，发现大家要的其实很朴素：信息真实、边界说清、适合自己的场景。`
  }
  if (/依据|证据|交付|演示|操作|步骤|卖点|原理|机制|清单|方法|做法|教学|对比|差异|解决|展示|输入|材料|判断|原因|解释|论证|展开|说明/.test(segment.name)) {
    const lines = [
      `说到依据，我们只看能被核对的东西：交付内容、价格、适用条件和真实使用过程。没有依据的效果，不写。`,
      `再具体一点：把「${segment.name}」和你自己的场景对上号。适合别人的，不一定是适合你的。`,
      `这一段要讲清的是「${segment.name}」：先说事实，再说它能帮你解决什么，最后说清楚什么情况下不适合。`,
    ]
    return lines[index % lines.length]
  }
  const defaults = [
    `先看真实的产品信息：交付内容、价格和适用条件，能核对才算数。`,
    `再看它和你的场景是否匹配：你需要的是先出初稿、用自己的资料，还是本地部署？`,
    `最后看边界：它不承诺什么，什么情况下不适合。想清楚这三点，再做决定。`,
  ]
  return defaults[index % defaults.length]
}

const REVIEW_ISSUES: Array<{ primaryIssue: string; improvementDirection: string }> = [
  { primaryIssue: '开头点题清楚，信息密度适中', improvementDirection: '可以再补一个具体场景' },
  { primaryIssue: '这一段承担了主要信息，但例子还比较泛', improvementDirection: '补一个真实场景或删去空泛形容' },
  { primaryIssue: '表达顺口，但关键信息出现得稍晚', improvementDirection: '把最关键的一句提前到段首' },
  { primaryIssue: '结尾自然克制，行动入口唯一', improvementDirection: '保持，不要叠加多个行动号召' },
  { primaryIssue: '节奏紧凑，没有额外承诺效果', improvementDirection: '可继续保留' },
]

function buildSampleReview(
  segments: readonly ReferenceScriptSegment[],
  hookStrength: number,
): ReferenceReviewItem[] {
  const total = segments.length
  return segments.map((segment, index) => {
    const issue = REVIEW_ISSUES[index % REVIEW_ISSUES.length]
    const retention =
      total <= 1 ? hookStrength : Math.round(hookStrength - ((hookStrength - 70) * index) / Math.max(1, total - 1))
    return {
      segmentId: segment.id,
      retention,
      primaryIssue: issue.primaryIssue,
      improvementDirection: issue.improvementDirection,
      // 只演示一条评审提醒，不把它写成硬校验失败。
      mustFix: index === 1 && total >= 4,
    }
  })
}

function buildRounds(segmentCount: number, hookStrength: number, conversion: number): ReferenceRound[] {
  const count = Math.max(1, segmentCount)
  const retentionPoints = Array.from({ length: count }, (_, index) =>
    count <= 1 ? hookStrength : Math.round(hookStrength - ((hookStrength - 70) * index) / (count - 1)),
  )
  const averageRetention = Math.round(
    retentionPoints.reduce((sum, point) => sum + point, 0) / Math.max(1, retentionPoints.length),
  )
  return [
    {
      round: 1,
      retentionPoints,
      averageRetention,
      conversion,
      composite: Math.round((averageRetention + conversion) / 2),
    },
  ]
}

function sampleRoundNumbers(mode: ScriptReferenceMode): { hookStrength: number; conversion: number } {
  return mode === 'video' ? { hookStrength: 86, conversion: 78 } : { hookStrength: 84, conversion: 80 }
}

function buildHardCheck(segments: readonly ReferenceScriptSegment[]): ReferenceHardCheck {
  const charCount = segments.reduce((sum, segment) => sum + countChars(segment.spoken), 0)
  return { pass: true, hits: [], charCount }
}

export function buildSampleVideoResult(config: ReferenceScriptConfig): ReferenceScriptResult {
  const snapshot = cloneConfig({ ...config, mode: 'video' })
  const resolved = resolveStructureSegments(snapshot)
  const shares = resolved.length ? resolved.map((item) => item.share) : [1]
  const safeResolved: ResolvedStructureSegment[] = resolved.length
    ? resolved
    : [{ name: '开场钩子', purpose: '示例结构', share: 1 }]
  const times = assignTimes(shares, snapshot.durationSec)
  const segments: ReferenceScriptSegment[] = safeResolved.map((item, index) => {
    const spoken = sampleVideoSpoken(snapshot, item, index)
    return {
      id: `seg-${index + 1}`,
      name: item.name,
      purpose: item.purpose,
      share: times[index]?.share ?? 1 / safeResolved.length,
      startSec: times[index]?.startSec ?? 0,
      endSec: times[index]?.endSec ?? snapshot.durationSec,
      spoken,
      visual: sampleVideoVisual(item.name, index),
      libraryIds: [snapshot.structure.kind === 'custom' ? 'custom-structure' : snapshot.structure.kind === 'preset' ? snapshot.structure.presetId ?? 'sample' : 'sample-structure'],
      versions: [{ round: 1, spoken }],
    }
  })
  const numbers = sampleRoundNumbers('video')
  return {
    config: snapshot,
    segments,
    rounds: buildRounds(segments.length, numbers.hookStrength, numbers.conversion),
    hardCheck: buildHardCheck(segments),
    review: buildSampleReview(segments, numbers.hookStrength),
    usedMock: true,
    assumption: '本结果由本地虚构样例拼装，只用于展示页面状态，未调用任何模型，也未读取真实产品资料。',
  }
}

function liveNodeTypeFor(name: string): ReferenceScriptNodeType | null {
  if (/互动|答疑|问答/.test(name)) return '互动'
  if (/福利/.test(name)) return '福利'
  if (/促单|行动/.test(name)) return '促单'
  if (/演示|产品介绍|实物/.test(name)) return '演示'
  return null
}

function liveActionFor(name: string, index: number): string {
  if (/开场|暖场|留人/.test(name)) return '主播看镜头，引导新进直播间观众点关注并在评论区互动。'
  if (/产品|演示|实物/.test(name)) return '镜头推近产品细节，主播逐项展示可核对的信息。'
  if (/痛点|共鸣|问题|案例/.test(name)) return '主播读出评论区问题，用自己的话复述后给出示例回答。'
  if (/福利|促单|行动/.test(name)) return '主播指向页面里的真实入口，说清适用条件，不承诺额外优惠。'
  if (/复盘|收尾|预告/.test(name)) return '主播回顾本场重点，感谢停留，预告下一场主题。'
  return index % 2 === 0 ? '主播看镜头，配合手势把本段重点说清楚。' : '主播停顿两秒，确认评论区反馈后继续。'
}

function sampleLiveSpoken(name: string, segmentName: string, index: number): string {
  if (/开场|暖场|留人|开场提问/.test(segmentName)) {
    return `欢迎刚进直播间的朋友！今天这场只聊一件事：怎么挑一瓶适合自己的${name}。先点个关注，后面会把关键信息逐条讲清楚。`
  }
  if (/产品|演示|实物|方法|讲解|知识|拆解/.test(segmentName)) {
    return `先看这一款${name}：我们把真实的产品信息和适用场景放在台面上讲，能核对的参数一条条给你看，不夸大、不编造。`
  }
  if (/痛点|共鸣|问题|案例/.test(segmentName)) {
    return `很多人第一次买${name}，最怕的不是贵，而是买回去发现不适合自己。今天就把常见的三个误区说清楚。`
  }
  if (/福利|促单|行动|答疑|信任/.test(segmentName)) {
    return `今天直播间不玩虚的：先把适用条件和边界讲清楚，你觉得适合，再通过页面里的真实入口了解；不适合也没关系，先收藏这份清单。`
  }
  if (/复盘|收尾|预告|下场/.test(segmentName)) {
    return `最后帮大家回顾一下重点，没跟上的朋友可以点关注，下一场我们继续把挑选方法讲细。`
  }
  const defaults = [
    `这一段围绕「${segmentName}」展开：先说清观众关心的问题，再给一个能马上对照的小办法。`,
    `继续往下讲，仍然只围绕${name}能被核对的信息，不承诺效果，也不制造紧迫感。`,
    `把这一步讲透：适合什么场景、不适合什么情况，都在这一段说明白。`,
  ]
  return defaults[index % defaults.length]
}

export function buildSampleLiveResult(config: ReferenceScriptConfig): ReferenceScriptResult {
  const snapshot = cloneConfig({ ...config, mode: 'live' })
  const resolved = resolveStructureSegments(snapshot)
  const safeResolved: ResolvedStructureSegment[] = resolved.length
    ? resolved
    : [{ name: '开场暖场', purpose: liveSegmentPurpose('开场暖场'), share: 1 }]
  const times = assignTimes(safeResolved.map((item) => item.share), snapshot.durationSec)
  const segments: ReferenceScriptSegment[] = safeResolved.map((item, index) => {
    const spoken = sampleLiveSpoken(snapshot.product.trim() || 'AI超级助理', item.name, index)
    const nodeType = liveNodeTypeFor(item.name) ?? (index === 0 || index === safeResolved.length - 1 ? '互动' : null)
    const nodes: ReferenceScriptNode[] | undefined = nodeType
      ? [{ type: nodeType, action: liveActionFor(item.name, index) }]
      : undefined
    return {
      id: `seg-${index + 1}`,
      name: item.name,
      purpose: item.purpose,
      share: times[index]?.share ?? 1 / safeResolved.length,
      startSec: times[index]?.startSec ?? 0,
      endSec: times[index]?.endSec ?? snapshot.durationSec,
      spoken,
      action: liveActionFor(item.name, index),
      nodes,
      libraryIds: [snapshot.structure.kind === 'custom' ? 'custom-structure' : snapshot.structure.kind === 'preset' ? snapshot.structure.presetId ?? 'live-five-chapter' : 'live-five-chapter'],
      versions: [{ round: 1, spoken }],
    }
  })
  const numbers = sampleRoundNumbers('live')
  return {
    config: snapshot,
    segments,
    rounds: buildRounds(segments.length, numbers.hookStrength, numbers.conversion),
    hardCheck: buildHardCheck(segments),
    review: buildSampleReview(segments, numbers.hookStrength),
    usedMock: true,
    assumption: '本结果由本地虚构样例拼装，只用于展示页面状态，未调用任何模型，也未读取真实产品资料。',
  }
}

export function buildSampleResult(config: ReferenceScriptConfig): ReferenceScriptResult {
  return config.mode === 'video' ? buildSampleVideoResult(config) : buildSampleLiveResult(config)
}

export function alternateSpoken(segment: ReferenceScriptSegment): string {
  let next = segment.spoken
    .replace(/今天/g, '这一期')
    .replace(/其实/g, '说到底')
    .replace(/所以/g, '因此')
    .replace(/你有没有/g, '你是不是也')
  if (next === segment.spoken) next = `简单说，${segment.spoken}`
  return next
}

/* ------------------------------------------------------------------ */
/* 历史记录与快捷示例配置                                                */
/* ------------------------------------------------------------------ */

export type ScriptHistoryRecord = {
  id: string
  mode: ScriptReferenceMode
  title: string
  summary: string
  createdAtLabel: string
  config: ReferenceScriptConfig
}

export function createPresetSampleConfig(
  mode: ScriptReferenceMode,
  variant = 0,
): ReferenceScriptConfig {
  if (mode === 'live') {
    const base = createDefaultConfig('live')
    if (variant === 1) {
      return {
        ...base,
        product: 'AI超级助理 · 企业版（示例）',
        durationSec: 900,
        platform: '视频号',
        goal: '获客',
        structure: { kind: 'preset', presetId: 'live-knowledge' },
        intro: FIELD_PRESETS.intro[1],
        audience: FIELD_PRESETS.audience[0],
        sellingPoints: FIELD_PRESETS.sellingPoints[1],
        pain: FIELD_PRESETS.pain[0],
        offer: '',
        interactionNodes: 4,
        strength: 45,
      }
    }
    return {
      ...base,
      product: 'AI超级助理 · 企业版（示例）',
      durationSec: 1800,
      platform: '抖音',
      goal: '成交',
      structure: { kind: 'auto' },
      intro: FIELD_PRESETS.intro[0],
      audience: FIELD_PRESETS.audience[0],
      sellingPoints: FIELD_PRESETS.sellingPoints[0],
      pain: FIELD_PRESETS.pain[0],
      offer: '示例福利：购买家庭装可查看页面内的装量说明（仅本地示例，不代表真实活动）。',
      interactionNodes: 3,
      strength: 70,
    }
  }

  const base = createDefaultConfig('video')
  if (variant === 1) {
    return {
      ...base,
      product: 'AI超级助理',
      durationSec: 120,
      platform: '视频号',
      purpose: 'opinion',
      goal: '观点干货',
      structure: { kind: 'preset', presetId: 'opinion-step-teaching' },
      materials: { ...SAMPLE_MATERIALS.opinion },
      intro: FIELD_PRESETS.intro[1],
      audience: FIELD_PRESETS.audience[1],
      sellingPoints: FIELD_PRESETS.sellingPoints[1],
      pain: FIELD_PRESETS.pain[1],
      strength: 45,
    }
  }
  return {
    ...base,
    product: 'AI超级助理',
    durationSec: 60,
    platform: '抖音',
    purpose: 'conversion',
    goal: '转化',
    structure: { kind: 'preset', presetId: 'conv-pain-solution' },
    materials: { ...SAMPLE_MATERIALS.conversion },
    intro: FIELD_PRESETS.intro[0],
    audience: FIELD_PRESETS.audience[0],
    sellingPoints: FIELD_PRESETS.sellingPoints[0],
    pain: FIELD_PRESETS.pain[0],
    strength: 60,
  }
}

export function createInitialHistory(mode: ScriptReferenceMode): ScriptHistoryRecord[] {
  if (mode === 'video') {
    const first = createPresetSampleConfig('video', 0)
    const second = createPresetSampleConfig('video', 1)
    return [
      {
        id: 'history-video-1',
        mode: 'video',
        title: 'AI超级助理 · 60 秒转化型脚本（示例）',
        summary: '转化型 · 痛点解决型（PAS） · 抖音 · 60 秒',
        createdAtLabel: '示例记录 · 今天 14:20',
        config: first,
      },
      {
        id: 'history-video-2',
        mode: 'video',
        title: 'AI超级助理 · 120 秒观点干货脚本（示例）',
        summary: '观点·干货型 · 步骤教学型 · 视频号 · 120 秒',
        createdAtLabel: '示例记录 · 今天 11:05',
        config: second,
      },
    ]
  }
  const first = createPresetSampleConfig('live', 0)
  const second = createPresetSampleConfig('live', 1)
  return [
    {
      id: 'history-live-1',
      mode: 'live',
      title: 'AI超级助理 · 30 分钟成交直播（示例）',
      summary: '成交 · 固定五章 · 抖音 · 30 分钟',
      createdAtLabel: '示例记录 · 今天 15:10',
      config: first,
    },
    {
      id: 'history-live-2',
      mode: 'live',
      title: 'AI超级助理 · 15 分钟知识直播（示例）',
      summary: '获客 · 知识直播 · 视频号 · 15 分钟',
      createdAtLabel: '示例记录 · 今天 10:30',
      config: second,
    },
  ]
}

/* ------------------------------------------------------------------ */
/* 补丁新增 · 短视频快捷创作：创作目的 / 内容框架 / 爆款复刻              */
/* ------------------------------------------------------------------ */

export type QuickMaterial = {
  id: string
  kind: 'file' | 'link' | 'voice'
  label: string
  content?: string
}

export type ReplicaSegment = { role: string; text: string }
export type ReplicaSlot = { role: string; source: string; fillWith: string }
export type ReplicaBreakdown = {
  charCount: number
  estimatedSeconds: number
  hook: string
  segments: ReplicaSegment[]
  techniques: string[]
  repeatable: string[]
  slots: ReplicaSlot[]
  breakdown: string
  transfer: string
}

export type QuickDraft = {
  productName: string
  input: string
  variants: string[]
  frameworkName: string
  personaUsed: boolean
  materialCount: number
  replica: boolean
  contextText: string
}

export type QuickWork = {
  id: string
  productName: string
  input: string
  variants: string[]
  frameworkName: string
  createdAtLabel: string
}

export function quickFrameworkById(id: string | undefined | null): QuickVideoFramework | null {
  if (!id) return null
  return QUICK_VIDEO_FRAMEWORKS.find((item) => item.id === id) ?? null
}

export function quickFrameworkStructureText(framework: QuickVideoFramework): string {
  return framework.segments.map((segment) => `${segment.label}（${segment.timing}）`).join(' → ')
}

export function quickPurposeById(id: VideoPurposeId | undefined | null): QuickVideoPurpose | null {
  if (!id) return null
  return QUICK_VIDEO_PURPOSES.find((item) => item.id === id) ?? null
}

export function quickStructureById(
  purposeId: VideoPurposeId | '' | undefined,
  structureId: string | undefined,
): { id: string; name: string } | null {
  if (!purposeId || !structureId) return null
  return QUICK_VIDEO_PURPOSES.find((item) => item.id === purposeId)?.structures.find((item) => item.id === structureId) ?? null
}

const QUICK_PURPOSE_IDEAS: Partial<Record<VideoPurposeId, string[]>> = {
  opinion: [
    '用三步讲清怎么开始用{product}：先写素材，再看资料，最后看适不适合自己。',
    '很多人用{product}只盯着功能多不多，其实先看这三处更重要。',
  ],
  acquisition: [
    '如果你也在用{product}：这条视频先教你一个能马上用上的三步检查清单。',
    '每次写内容都要把业务重讲一遍，却不知道{product}这类工具该怎么用？今天讲清楚。',
  ],
  conversion: [
    '把{product}的真实交付内容和适合人群一次讲清楚，再告诉你怎么做下一步。',
    '先别急着做决定：用一分钟说清{product}适合谁、不适合谁。',
  ],
  persona: [
    '讲一件我做{product}内容时踩过的坑，以及后来改掉的一个做法。',
    '从一次真实的改稿经历说起：我为什么把{product}的介绍删到只剩三句。',
  ],
}

export function pickQuickIdea(input: {
  productName?: string
  purposeId?: VideoPurposeId | ''
  frameworkId?: string
  round?: number
}): string {
  const product = input.productName?.trim() || '你的产品'
  const purposePool = input.purposeId ? QUICK_PURPOSE_IDEAS[input.purposeId] : undefined
  const framework = quickFrameworkById(input.frameworkId)
  let pool: string[] = purposePool ?? QUICK_IDEA_TEMPLATES
  if (!purposePool && framework) {
    const frameworkHints: Record<string, string> = {
      'pain-reversal': '很多人以为买{product}只要看包装，其实真正该先看的是这三处。',
      list: '用三句话讲清{product}的三个实在卖点，看完就能用。',
      opinion: '关于{product}，我有一个和常见说法不太一样的判断。',
      story: '讲一个我用{product}时踩过的坑，以及后来学到的办法。',
      'avoid-pit': '用{product}时最容易踩的三个坑，今天一次说清。',
    }
    const hint = frameworkHints[framework.id]
    if (hint) pool = [hint, ...QUICK_IDEA_TEMPLATES]
  }
  const index = Math.abs(Math.trunc(input.round ?? 0)) % pool.length
  return pool[index].replaceAll('{product}', product)
}

export type QuickValidationField = 'reference' | 'input' | 'structure' | 'materials'
export type QuickRequestCheck =
  | { ok: true; message?: undefined; field?: undefined }
  | { ok: false; message: string; field: QuickValidationField }

export function validateQuickRequest(input: {
  replicaOpen: boolean
  replicaText: string
  breakdown?: ReplicaBreakdown | null
  input: string
  materials: readonly QuickMaterial[]
  purposeId?: VideoPurposeId | ''
  structureId?: string
}): QuickRequestCheck {
  if (input.replicaOpen && !input.replicaText.trim()) {
    return { ok: false, message: '请先粘贴参考口播稿全文', field: 'reference' }
  }
  const isReplica = input.replicaOpen && Boolean(input.replicaText.trim())
  if (!isReplica) {
    if (!input.input.trim() && input.materials.length === 0) {
      return { ok: false, message: '先写点想法，或者点「没有想法？让 AI 帮我选」', field: 'input' }
    }
  } else if (
    input.breakdown &&
    !input.input.trim() &&
    !input.materials.some((item) => Boolean(item.content?.trim()))
  ) {
    return { ok: false, message: '请补充你这次想讲的观点、经历或素材，再生成口播稿', field: 'input' }
  }
  if (input.materials.some((item) => item.kind === 'link')) {
    return { ok: false, message: '链接正文不会联网读取；请移除链接，或粘贴原文作为文字素材', field: 'materials' }
  }
  if (!isReplica && input.purposeId && !input.structureId) {
    return { ok: false, message: '已选创作目的，请再选择一个叙事结构', field: 'structure' }
  }
  return { ok: true }
}

function splitSentences(raw: string): string[] {
  const normalized = raw.replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim()
  if (!normalized) return []
  return normalized
    .split(/(?<=[。！？!?；;\n])/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2)
}

const REPLICA_ACTION_RE = /(关注|点赞|收藏|评论|私信|留言|转发|找我|领取|评论区|链接|扣)/

function replicaRoleOf(sentence: string, index: number, total: number): string {
  if (index === 0) return '开头钩子'
  if (index === total - 1 && REPLICA_ACTION_RE.test(sentence)) return '收尾行动'
  if (/第[一二三四五1-5]|首先|其次|最后|^\d+[.、]/.test(sentence)) return '要点展开'
  if (/[？?]/.test(sentence)) return '提问 / 戳痛点'
  if (/(其实|因为|所以|不是.+而是|本质|原因)/.test(sentence)) return '观点 / 解释'
  if (REPLICA_ACTION_RE.test(sentence)) return '行动引导'
  return index <= total / 2 ? '铺垫处境' : '论证说明'
}

function replicaFillHint(role: string, productName: string): string {
  if (role.includes('钩子')) return `${productName} 对应人群的常见处境或问题（见产品资料）`
  if (role.includes('痛点') || role.includes('处境')) return '目标用户的核心需求、痛点或消费场景'
  if (role.includes('要点') || role.includes('观点') || role.includes('论证') || role.includes('解释')) {
    return '产品资料里能被核对的卖点与依据'
  }
  if (role.includes('行动') || role.includes('收尾')) return '你想给出的自然行动指引（不承诺效果、不硬广）'
  return '对应的产品资料或本次素材'
}

function replicaTechniques(text: string, sentences: readonly string[]): string[] {
  const out: string[] = []
  const hook = sentences[0] ?? ''
  if (/[？?]/.test(hook)) out.push('开头用问句，先把观众留住')
  if (/你|您|你们/.test(hook)) out.push('开头直接对着「你」说，像在跟一个人聊天')
  if (/\d|第[一二三四五1-5]|[一二三四五六七八九十两]+(个|种|步|条|年|天|件)/.test(text)) {
    out.push('用了具体数字，增强可信度')
  }
  if (/不是.+?而是|其实|真相|恰恰相反|反过来/.test(text)) out.push('用了反转句式，打破惯性认知')
  if (/[！!]/.test(text)) out.push('语气有强调和情绪起伏')
  const avg = sentences.length
    ? sentences.reduce((sum, item) => sum + item.length, 0) / sentences.length
    : 0
  if (avg > 0 && avg <= 18) out.push('句子短、口语化，适合直接念口播')
  if (sentences.some((item) => REPLICA_ACTION_RE.test(item))) out.push('结尾有明确的行动引导')
  if (!out.length) out.push('结构完整：铺垫 → 展开 → 收尾')
  return out
}

export function analyzeReplicaText(raw: string): ReplicaBreakdown | null {
  const sentences = splitSentences(raw)
  if (sentences.length < 2) return null
  const text = sentences.join('')
  const charCount = text.replace(/\s/g, '').length
  const concise = sentences.length > 8 ? [...sentences.slice(0, 5), ...sentences.slice(-3)] : sentences
  const segments: ReplicaSegment[] = concise.map((sentence, index) => ({
    role: replicaRoleOf(sentence, index, concise.length),
    text: sentence.length > 120 ? `${sentence.slice(0, 120)}…` : sentence,
  }))
  const techniques = replicaTechniques(text, sentences)
  const roles = segments.map((item) => item.role).join(' → ')
  const hook = sentences[0] ?? ''
  const breakdown =
    `全文约 ${charCount} 字，按每秒约 4.5 字估算约 ${Math.max(5, Math.round(charCount / 4.5))} 秒；` +
    `开头钩子「${hook.length > 40 ? `${hook.slice(0, 40)}…` : hook}」；` +
    `段落推进：${roles}。`
  const transfer =
    `复刻时保留 ${segments.length} 段结构与节奏，只借鉴推进顺序和表达方法；` +
    '具体事实、观点、产品和案例全部换成你自己的内容，不照抄原句。'
  return {
    charCount,
    estimatedSeconds: Math.max(5, Math.round(charCount / 4.5)),
    hook,
    segments,
    techniques,
    repeatable: [
      `保留开头的钩子长度：约 ${hook.length} 字，一句话说完`,
      `沿用它的段落推进：${roles}`,
      '只复刻结构和节奏，具体事实、观点、产品全部换成你自己的',
    ],
    slots: segments.map((item) => ({
      role: item.role,
      source: item.text.slice(0, 48),
      fillWith: replicaFillHint(item.role, '你的产品'),
    })),
    breakdown,
    transfer,
  }
}

const REPLICA_BODY_LINES = [
  '第一，先把事实讲清楚：交付内容、规格和适用条件，能核对的才写进正文。',
  '第二，再看它和你的场景是否匹配：你需要的是先出初稿、用自己的资料，还是本地部署？',
  '第三，最后说清边界：它不承诺什么，什么情况下不适合，都要讲在前面。',
]

export function buildReplicaVariant(input: {
  breakdown: ReplicaBreakdown
  productName?: string
  idea?: string
  length?: ReplicaLength
}): string {
  const name = input.productName?.trim() || '你的产品'
  const idea = input.idea?.trim() ?? ''
  const total = input.breakdown.segments.length
  const take = input.length === 'short' ? Math.min(3, total) : input.length === 'deep' ? total : Math.min(4, total)
  const chosen = input.breakdown.segments.slice(0, Math.max(2, take))
  const lines: string[] = []
  lines.push(
    idea ||
      `你有没有发现，想挑一件${name}，信息越看越多，反而更难决定？其实大家要的没那么复杂。`,
  )
  for (let index = 1; index < chosen.length; index += 1) {
    const item = chosen[index]
    const isLast = index === chosen.length - 1
    if (item.role.includes('行动') || item.role.includes('收尾') || (isLast && item.role.includes('钩子') === false && index >= 3)) {
      lines.push(`想进一步了解${name}，可以先收藏这份清单，再按自己的情况核对一遍。`)
      continue
    }
    if (item.role.includes('提问') || item.role.includes('痛点') || item.role.includes('处境')) {
      lines.push(`很多人挑${name}时，容易只盯一个卖点，忽略了自己真正的使用场景。`)
      continue
    }
    lines.push(REPLICA_BODY_LINES[(index - 1) % REPLICA_BODY_LINES.length])
  }
  if (!lines.some((line) => line.includes(name))) {
    lines.push(`如果你也在挑${name}，先把这条思路收藏起来，再按自己的情况核对一遍。`)
  }
  return lines.join('\n\n')
}

const QUICK_PURPOSE_SCRIPTS: Record<VideoPurposeId, string[]> = {
  opinion: [
    '很多人用{product}时，先看的是功能列表；其实更该先看三件事。',
    '第一，先看真实的产品信息：交付内容、价格和适用条件，能核对才算数。',
    '第二，再看它和你的场景是否匹配：你需要的是先出初稿、用自己的资料，还是本地部署？',
    '第三，最后看边界：它不承诺什么，什么情况下不适合。想清楚这三点，再做决定。',
  ],
  acquisition: [
    '如果你也想用 AI 写内容，却总觉得写出来不像自己，这条视频给你一个三步清单。',
    '第一步，看个人经历和业务资料有没有放进去，别只盯着工具本身。',
    '第二步，看改稿原因有没有留下来，再对照自己的使用场景，想清楚为什么要用 AI。',
    '如果这份清单对你有用，可以先收藏；想进一步了解{product}，到产品资料页核对具体信息。',
  ],
  conversion: [
    '先说清楚：{product}到底适合谁，不适合谁。',
    '它的实际情况是：本地部署，一台电脑一套，29,800 元/套；当前聚焦内容创作，规格信息都能在产品资料里核对。',
    '如果你想要一个能先出像自己初稿的本地 AI 助理，它值得放进备选；如果更想要全自动批量生产，可以先试试别的。',
    '想了解的话，到产品资料页看清交付内容和适用人群，再按自己的业务决定。',
  ],
  persona: [
    '第一次给{product}写介绍时，我列了十几条卖点，结果客户看完只问了一句：所以它到底是干什么用的？',
    '那天我把卖点删到只剩三条：本地部署、用自己的经历资料、按改稿持续更新要求，反而一眼就看懂了。',
    '后来我给自己定了一个规则：先问用户在意什么，再决定讲什么，不把我知道的全部堆上去。',
    '做内容这件事，有时候不是加法，而是先把最重要的一句话说清楚。',
  ],
}

const QUICK_FRAMEWORK_SCRIPTS: Record<string, string[]> = {
  'pain-reversal': [
    '很多人用{product}只看功能多不多，但真正决定日常体验的，可能不是它。',
    '先别急着被一个卖点带走：AI 工具适不适合你，要看资料、场景和改稿机制放在一起。',
    '你可以按这三步看：有没有自己的资料、能不能持续改稿、它在你业务里的使用场景。',
    '下次再选{product}，把这三点过一遍，再决定要不要用。',
  ],
  list: [
    '用三句话，讲清选{product}时最值得看的三件事。',
    '第一，看资料有没有放进去：个人经历、产品资料、客户常见问题和过往作品。',
    '第二，看改稿机制：改完的原因有没有留下来，和你的使用频率是否匹配。',
    '第三，看部署方式和使用场景：本地部署，还是在线工具；先用在朋友圈、短视频，还是公众号。',
    '记住这三件事，想进一步了解就去看{product}的产品资料。',
  ],
  opinion: [
    '关于{product}，我有一个和常见说法不太一样的判断：用 AI，先别急着挑工具。',
    '为什么这么想？因为工具好不好用，不只看功能多不多，还要看资料、场景和改稿能不能留下。',
    '第一，单看一个卖点容易忽略场景；第二，不同人的口味和需求本来就不一样；第三，信息透明比口号更重要。',
    '所以我的建议是：把{product}的资料看全，再按自己的情况做决定。',
  ],
  story: [
    '有一次朋友让我推荐一个 AI 工具，我脱口而出一堆参数，他却越听越糊涂。',
    '后来我换了个说法：你先想清楚是写朋友圈、短视频口播，还是公众号长文？',
    '再带他看资料准备和改稿流程，让他自己对比。那天他很快就知道从哪开始了。',
    '这件事提醒我：推荐{product}，先帮对方问对问题，比背参数更有用。',
  ],
  'avoid-pit': [
    '用{product}的时候，这三个坑千万别踩。',
    '第一个坑：只看功能宣传，不看资料放在哪、改稿能不能留下来。',
    '第二个坑：以为买了工具就能自动写好，忽略了业务梳理和使用场景。',
    '正确做法是：把资料、改稿机制、适用场景放在一起看，再决定适不适合自己。',
    '先把这份避坑清单收藏起来，下次用{product}用得上。',
  ],
}

function buildQuickScript(input: {
  productName: string
  idea: string
  purposeId?: VideoPurposeId | ''
  frameworkId?: string
  variantIndex: number
}): string {
  const name = input.productName.trim() || '你的产品'
  const purposeLines = input.purposeId ? QUICK_PURPOSE_SCRIPTS[input.purposeId] : undefined
  const frameworkLines = input.frameworkId ? QUICK_FRAMEWORK_SCRIPTS[input.frameworkId] : undefined
  const template = purposeLines ?? frameworkLines ?? QUICK_FRAMEWORK_SCRIPTS.list
  const lines = template.map((line) => line.replaceAll('{product}', name))
  const idea = input.idea.trim()
  if (idea && idea !== lines[0]) lines[0] = idea
  if (input.variantIndex === 1) {
    lines[lines.length - 1] = `如果你也在挑${name}，先把这条思路收藏起来，按自己的情况核对一遍再决定。`
  }
  // 用户的想法替换了开头后，仍保证每版示例口播都回到本次产品/主题，不丢上下文。
  if (!lines.some((line) => line.includes(name))) {
    lines.push(`想进一步了解${name}，可以到产品资料页核对具体信息，再按自己的情况决定。`)
  }
  return lines.join('\n\n')
}

export function buildQuickContextText(input: {
  productName?: string
  productLabel?: string
  personaUsed: boolean
  personaName?: string
  materialLabels?: readonly string[]
  purposeId?: VideoPurposeId | ''
  structureId?: string
  frameworkId?: string
  replicaOpen?: boolean
  replicaLength?: ReplicaLength
  idea?: string
}): string {
  const purpose = input.purposeId ? QUICK_PURPOSE_LABELS[input.purposeId] : '未指定（通用口播）'
  const structure = input.purposeId && input.structureId
    ? quickStructureById(input.purposeId, input.structureId)?.name ?? '未指定'
    : '未指定'
  const framework = input.frameworkId ? quickFrameworkById(input.frameworkId)?.name ?? '通用口播' : '未选择'
  const materials = input.materialLabels?.length
    ? input.materialLabels.map((label, index) => `${index + 1}. ${label}`).join('\n')
    : '（无）'
  const isReplica = Boolean(input.replicaOpen)
  const lengthLabel =
    input.replicaLength === 'short' ? '短稿' : input.replicaLength === 'deep' ? '深度稿' : '按素材决定'
  return [
    '【本次示例使用的创作资料】',
    `产品：${input.productLabel?.trim() || input.productName?.trim() || '未关联产品资料'}`,
    `人设：${input.personaUsed ? (input.personaName || SAMPLE_PERSONA_NAME) : '未注入人设'}`,
    `素材：\n${materials}`,
    `创作目的：${purpose}`,
    `叙事结构：${structure}`,
    `内容框架：${framework}`,
    `爆款复刻：${isReplica ? `已开启（成稿篇幅：${lengthLabel}）` : '未开启'}`,
    `本次想法：${input.idea?.trim() || '（未填写）'}`,
    '说明：以上均为本地虚构样例，只用于页面内预览，不会发送给模型、服务或第三方。',
  ].join('\n')
}

export type QuickDraftInput = {
  productName: string
  productLabel?: string
  input: string
  purposeId?: VideoPurposeId | ''
  structureId?: string
  frameworkId?: string
  replicaOpen: boolean
  replicaLength: ReplicaLength
  breakdown?: ReplicaBreakdown | null
  personaUsed: boolean
  personaName?: string
  materialCount: number
  materialLabels?: readonly string[]
}

export function buildQuickDraft(input: QuickDraftInput): QuickDraft {
  const name = input.productName.trim() || '自由创作'
  const isReplica = input.replicaOpen && Boolean(input.breakdown)
  let frameworkName: string
  if (isReplica) {
    frameworkName = '爆款复刻'
  } else if (input.purposeId) {
    const purpose = quickPurposeById(input.purposeId)
    const structure = quickStructureById(input.purposeId, input.structureId)
    frameworkName = structure && purpose ? `${purpose.name} · ${structure.name}` : QUICK_PURPOSE_LABELS[input.purposeId]
  } else {
    frameworkName = quickFrameworkById(input.frameworkId)?.name ?? '通用口播'
  }

  let variants: string[]
  if (isReplica && input.breakdown) {
    variants = [
      buildReplicaVariant({
        breakdown: input.breakdown,
        productName: name,
        idea: input.input,
        length: input.replicaLength,
      }),
    ]
  } else {
    variants = [0, 1].map((variantIndex) =>
      buildQuickScript({
        productName: name,
        idea: input.input,
        purposeId: input.purposeId,
        frameworkId: input.frameworkId,
        variantIndex,
      }),
    )
  }

  const contextText = buildQuickContextText({
    productName: name,
    productLabel: input.productLabel,
    personaUsed: input.personaUsed,
    personaName: input.personaName,
    materialLabels: input.materialLabels,
    purposeId: input.purposeId,
    structureId: input.structureId,
    frameworkId: input.frameworkId,
    replicaOpen: input.replicaOpen,
    replicaLength: input.replicaLength,
    idea: input.input,
  })

  return {
    productName: name,
    input: input.input.trim(),
    variants,
    frameworkName,
    personaUsed: input.personaUsed,
    materialCount: input.materialCount,
    replica: isReplica,
    contextText,
  }
}

export function createQuickWork(draft: QuickDraft, sequence: number): QuickWork {
  return {
    id: `quick-work-${sequence}`,
    productName: draft.productName,
    input: draft.input,
    variants: [...draft.variants],
    frameworkName: draft.frameworkName,
    createdAtLabel: '本页示例',
  }
}

/* 快捷创作的示例素材、示例参考稿与示例结果都来自 data.ts / 本文件里的固定虚构内容。 */
export const QUICK_WORK_EMPTY_TEXT = '最近存的作品：暂无。点「存为作品」后会出现在这里，仅在当前页面内保留。'
export const QUICK_RESULT_NOTE = '本地示例结果 · 未调用真实模型 · 发布前请核对事实'
export const ADVANCED_SAMPLE_NOTE = '示例说明：本页结果全部来自本地虚构样例，未调用模型；请核对事实后再使用。'
export const FLOW_SUMMARY_TEXT = '示例流程共 8 个阶段，仅在流程画布中静态展示，未实际运行任何阶段。'
export const HISTORY_EMPTY_TEXT = '这里还没有历史示例记录。生成或打开一次示例结果，或者删除当前示例记录，都可以看到这个空态。'
export const WORKFLOW_STAGE_COUNT = SCRIPT_WORKFLOW_STAGES.length
export const SAMPLE_PERSONA_LABEL = SAMPLE_PERSONA_NAME
export const LIVE_GOAL_OPTIONS = LIVE_GOALS
export const PLATFORM_HINT_TABLE = PLATFORM_HINTS
