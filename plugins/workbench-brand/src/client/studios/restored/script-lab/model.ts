/**
 * 视频脚本 / 直播脚本的草稿纯逻辑。
 *
 * 归一化、默认配置、结构摘要、草稿文本、复制文本、历史标题与直播分页都集中在
 * 这里；不依赖 React、DOM 或宿主，页面只负责状态、JSX 与执行/保存编排。
 */
import type {
  StudioExecutionOutcome,
  StudioPageProps,
  StudioReference,
  StudioVersionRecord,
} from '../../types.ts'
import {
  LIVE_CHECKLIST_PAGE_SIZE,
  LIVE_DURATIONS,
  LIVE_GOALS,
  LIVE_PLATFORMS,
  LIVE_STRUCTURES,
  LIVE_TIMELINE_PAGE_SIZE,
  VIDEO_DURATIONS,
  VIDEO_GOALS,
  VIDEO_PLATFORMS,
  VIDEO_STRUCTURES,
} from './config.ts'
import { summarizeScriptDurations } from './timing.ts'
import type {
  DurationOption,
  LiveChecklistItem,
  LiveGoal,
  LiveScriptDraft,
  RestoredLiveProduct,
  RestoredLiveSegment,
  RestoredVideoSegment,
  ScriptDraftConfig,
  ScriptMode,
  StructureOption,
  VideoGoal,
  VideoScriptDraft,
} from './types.ts'

export function resolveStructures(mode: ScriptMode, goal: string): readonly StructureOption[] {
  if (mode === 'video') {
    return VIDEO_STRUCTURES[goal as VideoGoal] ?? VIDEO_STRUCTURES['获客']
  }
  return LIVE_STRUCTURES
}

export function splitStructureText(text: string): string[] {
  return text
    .split(/[+＋]/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function videoTargetChars(seconds: number): number {
  return Math.round((seconds * 25) / 6)
}

export type VideoLengthMode = 'auto' | 'short' | 'deep'

/** 成稿篇幅三选一按既有时长档派生：30 秒短稿、300 秒深度稿，其余（含默认 60 秒）为按素材决定。 */
export function videoLengthModeOf(seconds: number): VideoLengthMode {
  if (seconds === 30) return 'short'
  if (seconds === 300) return 'deep'
  return 'auto'
}

export function videoDurationForLengthMode(mode: VideoLengthMode): number {
  if (mode === 'short') return 30
  if (mode === 'deep') return 300
  return 60
}

export function videoLengthLabel(mode: VideoLengthMode): string {
  if (mode === 'short') return '短稿'
  if (mode === 'deep') return '深度稿'
  return '按素材决定'
}

export function strengthText(value: number): string {
  if (value < 34) return '软种草'
  if (value < 67) return '平衡'
  return '强促单'
}

export function durationOptions(mode: ScriptMode): readonly DurationOption[] {
  return mode === 'video' ? VIDEO_DURATIONS : LIVE_DURATIONS
}

export function durationLabelOf(mode: ScriptMode, seconds: number): string {
  const hit = durationOptions(mode).find((item) => item.seconds === seconds)
  if (hit) return hit.label
  return mode === 'video' ? `${seconds}秒` : `${Math.max(1, Math.round(seconds / 60))}分钟`
}

export function defaultStructureId(mode: ScriptMode, goal: string): string {
  return resolveStructures(mode, goal)[0]?.id ?? 'custom'
}

export function createInitialConfig(mode: ScriptMode, context: StudioPageProps['context']): ScriptDraftConfig {
  const isVideo = mode === 'video'
  const goals = isVideo ? VIDEO_GOALS : LIVE_GOALS
  const platforms = isVideo ? VIDEO_PLATFORMS : LIVE_PLATFORMS
  const prefill = context?.prefill
  const prefillGoal = prefill?.goal
  const prefillPlatform = prefill?.platform
  const goal = prefillGoal && (goals as readonly string[]).includes(prefillGoal)
    ? prefillGoal
    : (isVideo ? '获客' : '成交')
  const platform = prefillPlatform && (platforms as readonly string[]).includes(prefillPlatform)
    ? prefillPlatform
    : '抖音'
  return {
    mode,
    product: (prefill?.topic ?? prefill?.productText ?? '').trim(),
    durationSec: isVideo ? 60 : 1800,
    goal,
    platform,
    structureId: defaultStructureId(mode, goal),
    customStructure: '',
    intro: '',
    audience: prefill?.params?.['audience'] ?? '',
    sellingPoints: prefill?.params?.['sellingPoints'] ?? '',
    pain: prefill?.params?.['pain'] ?? '',
    strength: 50,
    mustWords: '',
    bannedWords: '',
    refGood: '',
    refCompetitor: '',
    offer: '',
    interactionNodes: 3,
  }
}

export function nextLocalId(prefix: string, existing: readonly { readonly id: string }[]): string {
  const used = new Set(existing.map((item) => item.id))
  let max = 0
  for (const id of used) {
    const match = /^(.*)-(\d+)$/.exec(id)
    if (!match || match[1] !== prefix) continue
    const value = Number(match[2])
    if (Number.isFinite(value)) max = Math.max(max, value)
  }
  let n = Math.max(max, existing.length) + 1
  let id = `${prefix}-${n}`
  while (used.has(id)) {
    n += 1
    id = `${prefix}-${n}`
  }
  return id
}

/**
 * Move one stable item up or down without changing any item id. Unknown ids
 * and out-of-bound moves return the original list unchanged.
 */
export function moveItemById<T extends { readonly id: string }>(
  items: readonly T[],
  id: string,
  direction: -1 | 1,
): T[] {
  const index = items.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return items as T[]
  const next = items.slice()
  const [moved] = next.splice(index, 1)
  if (moved === undefined) return items as T[]
  next.splice(target, 0, moved)
  return next
}

export function optionalFieldCount(config: ScriptDraftConfig): number {
  const isVideo = config.mode === 'video'
  const checks = [
    Boolean(config.intro.trim()),
    Boolean(config.audience.trim()),
    Boolean(config.sellingPoints.trim()),
    Boolean(config.pain.trim()),
    config.strength !== 50,
    Boolean(config.mustWords.trim()),
    Boolean(config.bannedWords.trim()),
    Boolean(config.refGood.trim()),
    Boolean(config.refCompetitor.trim()),
    !isVideo && Boolean(config.offer.trim()),
    !isVideo && config.interactionNodes !== 3,
  ]
  return (isVideo ? checks.slice(0, 8) : checks).filter(Boolean).length
}

export function structureSummaryLines(config: ScriptDraftConfig): { name: string; purpose: string; share?: number }[] {
  const structures = resolveStructures(config.mode, config.goal)
  if (config.structureId === 'custom') {
    return splitStructureText(config.customStructure).map((name) => ({ name, purpose: '自定义环节' }))
  }
  const structure = structures.find((item) => item.id === config.structureId) ?? structures[0]
  return structure ? structure.segments.map((seg) => ({ ...seg })) : []
}

export function buildVideoDraftText(
  config: ScriptDraftConfig,
  segments: readonly RestoredVideoSegment[],
  material = '',
  breakdown: readonly RestoredVideoSegment[] = [],
): string {
  const structures = resolveStructures('video', config.goal)
  const structure = structures.find((item) => item.id === config.structureId)
  const structureLabel = config.structureId === 'custom'
    ? (config.customStructure.trim() || '自定义结构（未填写）')
    : structure
      ? `${structure.name}（${structure.segments.map((seg) => seg.name).join(' + ')}）`
      : '未指定'
  const lines = [
    '【视频脚本草稿】',
    `产品/主题：${config.product.trim()}`,
    `时长：${durationLabelOf('video', config.durationSec)}（目标字数约 ${videoTargetChars(config.durationSec)} 字）`,
    `目标：${config.goal}`,
    `平台：${config.platform}`,
    `结构：${structureLabel}`,
    `转化强度：${strengthText(config.strength)}（${config.strength}）`,
  ]
  if (config.intro.trim()) lines.push(`产品介绍：${config.intro.trim()}`)
  if (config.audience.trim()) lines.push(`目标人群：${config.audience.trim()}`)
  if (config.sellingPoints.trim()) lines.push(`核心卖点：${config.sellingPoints.trim()}`)
  if (config.pain.trim()) lines.push(`用户痛点：${config.pain.trim()}`)
  if (config.mustWords.trim()) lines.push(`必须出现：${config.mustWords.trim()}`)
  if (config.bannedWords.trim()) lines.push(`避免出现：${config.bannedWords.trim()}`)
  if (config.refGood.trim()) lines.push(`参考脚本（自己）：${config.refGood.trim()}`)
  if (config.refCompetitor.trim()) lines.push(`对标脚本：${config.refCompetitor.trim()}`)
  if (material.trim()) lines.push('', '我的素材：', material.trim())
  if (breakdown.length) {
    lines.push('', `参考稿拆解（${breakdown.length} 段，仅供对照结构）：`)
    breakdown.forEach((seg, index) => {
      lines.push(`${index + 1}. ${seg.name.trim() || '未命名段'}${seg.purpose.trim() ? `（作用：${seg.purpose.trim()}）` : ''}`)
      if (seg.spoken.trim()) lines.push(`   原文摘录：${seg.spoken.trim()}`)
      if (seg.visual.trim()) lines.push(`   可借鉴机制：${seg.visual.trim()}`)
    })
  }
  if (segments.length) {
    lines.push('', `当前分镜（${segments.length} 段）：`)
    segments.forEach((seg, index) => {
      lines.push(`${index + 1}. ${seg.name.trim() || '未命名分镜'}${seg.purpose.trim() ? `（${seg.purpose.trim()}）` : ''}`)
      lines.push(`   口播：${seg.spoken.trim() || '（未填写）'}`)
      if (seg.visual.trim()) lines.push(`   画面：${seg.visual.trim()}`)
    })
  } else {
    lines.push('', '分镜：暂无。请按上面的配置生成可拍摄分镜与口播，不要虚构产品事实。')
  }
  lines.push('', `合计时长：${summarizeScriptDurations(segments).totalLabel}`)
  return lines.join('\n')
}

export function buildLiveDraftText(
  config: ScriptDraftConfig,
  segments: readonly RestoredLiveSegment[],
  products: readonly RestoredLiveProduct[],
): string {
  const structures = resolveStructures('live', config.goal)
  const structure = structures.find((item) => item.id === config.structureId)
  const structureLabel = config.structureId === 'custom'
    ? (config.customStructure.trim() || '自定义结构（未填写）')
    : structure
      ? `${structure.name}（${structure.segments.map((seg) => seg.name).join(' + ')}）`
      : '未指定'
  const lines = [
    '【直播脚本草稿】',
    `产品/主题：${config.product.trim()}`,
    `时长：${durationLabelOf('live', config.durationSec)}`,
    `目标：${config.goal}`,
    `平台：${config.platform}`,
    `结构：${structureLabel}`,
    `转化强度：${strengthText(config.strength)}（${config.strength}）`,
    `互动节点数量：${config.interactionNodes}`,
  ]
  if (config.intro.trim()) lines.push(`产品介绍：${config.intro.trim()}`)
  if (config.audience.trim()) lines.push(`目标人群：${config.audience.trim()}`)
  if (config.sellingPoints.trim()) lines.push(`核心卖点：${config.sellingPoints.trim()}`)
  if (config.pain.trim()) lines.push(`用户痛点：${config.pain.trim()}`)
  if (config.offer.trim()) lines.push(`福利或优惠（真实）：${config.offer.trim()}`)
  if (config.mustWords.trim()) lines.push(`必须出现：${config.mustWords.trim()}`)
  if (config.bannedWords.trim()) lines.push(`避免出现：${config.bannedWords.trim()}`)
  const namedProducts = products.filter((item) => item.name.trim() || item.note.trim())
  if (namedProducts.length) {
    lines.push('', `本场商品（${namedProducts.length} 个）：`)
    namedProducts.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.name.trim() || '未命名商品'}${item.note.trim() ? ` — ${item.note.trim()}` : ''}`)
    })
  }
  if (segments.length) {
    lines.push('', `当前环节（${segments.length} 个）：`)
    segments.forEach((seg, index) => {
      lines.push(`${index + 1}. ${seg.name.trim() || '未命名环节'}${seg.purpose.trim() ? `（${seg.purpose.trim()}）` : ''}`)
      lines.push(`   口播：${seg.spoken.trim() || '（未填写）'}`)
      lines.push(`   互动与动作：${seg.action.trim() || '（未填写）'}`)
    })
  } else {
    lines.push('', '环节：暂无。请按上面的配置生成可开播的章节脚本、提词稿与控场清单。')
  }
  lines.push('', `合计时长：${summarizeScriptDurations(segments).totalLabel}`)
  return lines.join('\n')
}

export function buildVideoCopyText(segments: readonly RestoredVideoSegment[]): string {
  return segments
    .map((seg, index) => {
      const head = `${index + 1}. ${seg.name.trim() || '未命名分镜'}`
      const visual = seg.visual.trim() ? `\n画面：${seg.visual.trim()}` : ''
      return `${head}${visual}\n${seg.spoken.trim()}`
    })
    .join('\n\n')
}

export function buildLiveCopyText(segments: readonly RestoredLiveSegment[]): string {
  return segments
    .map((seg, index) => {
      const head = `第 ${index + 1} 章 ${seg.name.trim() || '未命名环节'}`
      const action = seg.action.trim() ? `\n互动与动作：${seg.action.trim()}` : ''
      return `${head}${action}\n${seg.spoken.trim()}`
    })
    .join('\n\n')
}

export function pickScriptRef(refs: readonly StudioReference[] | undefined, candidate: unknown): StudioReference | null {
  if (typeof candidate !== 'string' || !candidate) return null
  return refs?.find((ref) => ref.id === candidate) ?? null
}

export function scriptRefDisplay(ref: StudioReference | null): string {
  if (!ref) return ''
  return ref.version ? `${ref.label}（${ref.version}）` : ref.label
}

export function pendingStatusLabel(status: string | undefined): string {
  if (status === 'accepted') return '已受理'
  if (status === 'processing') return '处理中'
  if (status === 'input-required') return '需要你补充确认'
  return '等待官方返回'
}

export type ScriptDraftSource = NonNullable<StudioVersionRecord<unknown>['source']>

export function aiSourceFromOutcome(outcome: StudioExecutionOutcome): ScriptDraftSource {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}

export function normalizeScriptConfig(raw: unknown, mode: ScriptMode): ScriptDraftConfig {
  const base = createInitialConfig(mode, undefined)
  const value = raw && typeof raw === 'object' ? raw as Partial<ScriptDraftConfig> : {}
  const goals = mode === 'video' ? VIDEO_GOALS : LIVE_GOALS
  const platforms = mode === 'video' ? VIDEO_PLATFORMS : LIVE_PLATFORMS
  const rawDuration = Number(value.durationSec)
  const durationSec = durationOptions(mode).some((option) => option.seconds === rawDuration) ? rawDuration : base.durationSec
  const goal = typeof value.goal === 'string' && (goals as readonly string[]).includes(value.goal) ? value.goal : base.goal
  const platform = typeof value.platform === 'string' && (platforms as readonly string[]).includes(value.platform)
    ? value.platform
    : base.platform
  const structures = resolveStructures(mode, goal)
  const rawStructure = typeof value.structureId === 'string' ? value.structureId : ''
  const structureId = rawStructure === 'custom' || (mode === 'video' && rawStructure === 'auto') || structures.some((item) => item.id === rawStructure)
    ? rawStructure
    : defaultStructureId(mode, goal)
  const rawStrength = Number(value.strength)
  const rawNodes = Number(value.interactionNodes)
  const text = (candidate: unknown, max: number): string => (typeof candidate === 'string' ? candidate.slice(0, max) : '')
  return {
    mode,
    product: text(value.product, 200),
    durationSec,
    goal,
    platform,
    structureId,
    customStructure: text(value.customStructure, 500),
    intro: text(value.intro, 400),
    audience: text(value.audience, 200),
    sellingPoints: text(value.sellingPoints, 1000),
    pain: text(value.pain, 1000),
    strength: Number.isFinite(rawStrength) ? Math.max(0, Math.min(100, Math.round(rawStrength))) : 50,
    mustWords: text(value.mustWords, 400),
    bannedWords: text(value.bannedWords, 400),
    refGood: text(value.refGood, 4000),
    refCompetitor: text(value.refCompetitor, 4000),
    offer: text(value.offer, 400),
    interactionNodes: Number.isFinite(rawNodes) ? Math.max(1, Math.min(5, Math.round(rawNodes))) : 3,
  }
}

export function normalizeVideoSegments(raw: unknown): RestoredVideoSegment[] {
  const list = Array.isArray(raw) ? raw : []
  const result: RestoredVideoSegment[] = []
  const seen = new Set<string>()
  for (let index = 0; index < list.length && result.length < 100; index += 1) {
    const item = list[index]
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 80) : `v-saved-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`.slice(0, 80)
    seen.add(id)
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
    const rawDuration = Number(record.durationSec)
    const durationSec = Number.isFinite(rawDuration) && rawDuration > 0
      ? Math.min(86400, Math.round(rawDuration))
      : undefined
    result.push({
      id,
      name: text(record.name, 120),
      purpose: text(record.purpose, 300),
      spoken: text(record.spoken, 20000),
      visual: text(record.visual, 2000),
      ...(durationSec !== undefined ? { durationSec } : {}),
    })
  }
  return result
}

export function normalizeLiveSegments(raw: unknown): RestoredLiveSegment[] {
  const list = Array.isArray(raw) ? raw : []
  const result: RestoredLiveSegment[] = []
  const seen = new Set<string>()
  for (let index = 0; index < list.length && result.length < 100; index += 1) {
    const item = list[index]
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 80) : `l-saved-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`.slice(0, 80)
    seen.add(id)
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
    const rawDuration = Number(record.durationSec)
    const durationSec = Number.isFinite(rawDuration) && rawDuration > 0
      ? Math.min(86400, Math.round(rawDuration))
      : undefined
    result.push({
      id,
      name: text(record.name, 120),
      purpose: text(record.purpose, 300),
      spoken: text(record.spoken, 20000),
      action: text(record.action, 2000),
      ...(durationSec !== undefined ? { durationSec } : {}),
    })
  }
  return result
}

export function normalizeLiveProducts(raw: unknown): RestoredLiveProduct[] {
  const list = Array.isArray(raw) ? raw : []
  const result: RestoredLiveProduct[] = []
  const seen = new Set<string>()
  for (let index = 0; index < list.length && result.length < 100; index += 1) {
    const item = list[index]
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 80) : `p-saved-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`.slice(0, 80)
    seen.add(id)
    result.push({
      id,
      name: typeof record.name === 'string' ? record.name.slice(0, 120) : '',
      note: typeof record.note === 'string' ? record.note.slice(0, 500) : '',
    })
  }
  return result
}

export function normalizeVideoDraft(raw: unknown): VideoScriptDraft {
  const value = raw && typeof raw === 'object' ? raw as Partial<VideoScriptDraft> : {}
  const segments = normalizeVideoSegments(value.segments)
  const validIds = new Set(segments.map((segment) => segment.id))
  const rawEdited: unknown = value.editedIds
  const editedIds = Array.isArray(rawEdited)
    ? Array.from(new Set(rawEdited.filter((id): id is string => typeof id === 'string' && validIds.has(id))))
    : []
  return {
    config: normalizeScriptConfig(value.config, 'video'),
    segments,
    editedIds,
    personaOn: Boolean(value.personaOn),
    resultOrigin: value.resultOrigin === 'ai' ? 'ai' : 'manual',
    showResult: Boolean(value.showResult) || segments.length > 0,
    material: typeof value.material === 'string' ? value.material.slice(0, 12000) : '',
    breakdown: normalizeVideoSegments(value.breakdown),
    purposeAuto: typeof value.purposeAuto === 'boolean' ? value.purposeAuto : false,
  }
}

export function normalizeLiveDraft(raw: unknown): LiveScriptDraft {
  const value = raw && typeof raw === 'object' ? raw as Partial<LiveScriptDraft> : {}
  const segments = normalizeLiveSegments(value.segments)
  const validIds = new Set(segments.map((segment) => segment.id))
  const rawEdited: unknown = value.editedIds
  const editedIds = Array.isArray(rawEdited)
    ? Array.from(new Set(rawEdited.filter((id): id is string => typeof id === 'string' && validIds.has(id))))
    : []
  return {
    config: normalizeScriptConfig(value.config, 'live'),
    segments,
    products: normalizeLiveProducts(value.products),
    editedIds,
    personaOn: Boolean(value.personaOn),
    resultOrigin: value.resultOrigin === 'ai' ? 'ai' : 'manual',
    showResult: Boolean(value.showResult) || segments.length > 0,
  }
}

export function videoDraftTitle(data: VideoScriptDraft): string {
  return data.config.product.trim() || '视频脚本草稿'
}

export function videoDraftSummary(data: VideoScriptDraft): string {
  return `${data.segments.length} 个分镜 · ${data.purposeAuto ? '自动判断' : data.config.goal} · ${data.config.platform}`
}

export function videoReferenceText(data: VideoScriptDraft): string {
  return buildVideoCopyText(data.segments).trim()
}

export function liveDraftTitle(data: LiveScriptDraft): string {
  return data.config.product.trim() || '直播脚本草稿'
}

export function liveDraftSummary(data: LiveScriptDraft): string {
  return `${data.segments.length} 个环节 · ${data.products.length} 个商品 · ${data.config.goal} · ${data.config.platform}`
}

export function liveReferenceText(data: LiveScriptDraft): string {
  return buildLiveCopyText(data.segments).trim()
}

/* ------------------------------------------------------------------ */
/* Live workspace pagination and checklist (pure)                      */
/* ------------------------------------------------------------------ */

export interface PageSlice<T> {
  readonly page: number
  readonly pageCount: number
  readonly items: readonly T[]
}

/** Mirrors the original Math.min clamp; page is view-local and never persisted. */
export function paginate<T>(items: readonly T[], page: number, pageSize: number): PageSlice<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  return {
    page: safePage,
    pageCount,
    items: items.slice(safePage * pageSize, safePage * pageSize + pageSize),
  }
}

export function paginateLiveChecklist(checklist: readonly LiveChecklistItem[], page: number): PageSlice<LiveChecklistItem> {
  return paginate(checklist, page, LIVE_CHECKLIST_PAGE_SIZE)
}

export function paginateLiveTimeline(segments: readonly RestoredLiveSegment[], page: number): PageSlice<RestoredLiveSegment> {
  return paginate(segments, page, LIVE_TIMELINE_PAGE_SIZE)
}

export function timelinePageOfActive(active: number): number {
  return Math.floor(active / LIVE_TIMELINE_PAGE_SIZE)
}

export function buildLiveChecklist(segments: readonly RestoredLiveSegment[]): LiveChecklistItem[] {
  const items: { key: string; label: string; text: string }[] = [
    { key: 'pre', label: '开播前', text: '检查灯光、产品、福利链接与网络。' },
  ]
  segments.forEach((seg, index) => {
    const action = seg.action.trim()
    items.push({
      key: `${seg.id}-${action ? 'a' : 'n'}`,
      label: `第 ${index + 1} 章${seg.name.trim() ? ` · ${seg.name.trim()}` : ''}`,
      text: action || '未填写互动与动作（在中间提词面板补充）',
    })
  })
  return items
}

export function liveChecklistDone(checklist: readonly LiveChecklistItem[], checked: Record<string, boolean>): number {
  return checklist.filter((item) => checked[item.key]).length
}
