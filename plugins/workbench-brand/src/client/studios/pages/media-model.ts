/**
 * Pure model for the three media studio pages:
 *   - `voice`         配音工坊（稿纸、音色引用/手写说明、语速、本地检查）
 *   - `digital-human` 数字人（形象引用/手写说明、分段稿、本地检查）
 *   - `extension`     采集与素材（只选择宿主提供的素材引用）
 *
 * Everything here is offline and deterministic: no network, no model call, no
 * upload/download, no browser storage. Drafts live in a plain in-memory Map and
 * are lost on refresh or plugin unload; the store is keyed by space + project +
 * page so switching projects/spaces never mixes drafts. Real audio, rendering
 * and material services are not connected by this module.
 */
import { studioScopeKey } from '../draftStore.ts'
import type { StudioPageId, StudioReference } from '../types.ts'

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

export interface MediaVerifiedOption {
  readonly id: string
  readonly label: string
  readonly hint?: string
  readonly source?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Trim and dedupe host-provided options by id; invalid entries are dropped. */
export function normalizeVerifiedOptions(
  options: readonly MediaVerifiedOption[] | undefined | null,
): MediaVerifiedOption[] {
  if (!Array.isArray(options)) return []
  const seen = new Set<string>()
  const result: MediaVerifiedOption[] = []
  for (const raw of options) {
    if (!isRecord(raw)) continue
    const id = typeof raw.id === 'string' ? raw.id.trim() : ''
    const label = typeof raw.label === 'string' ? raw.label.trim() : ''
    if (!id || !label || seen.has(id)) continue
    seen.add(id)
    const item: { id: string; label: string; hint?: string; source?: string } = { id, label }
    if (typeof raw.hint === 'string' && raw.hint.trim()) item.hint = raw.hint.trim()
    if (typeof raw.source === 'string' && raw.source.trim()) item.source = raw.source.trim()
    result.push(item)
  }
  return result
}

function dedupeStrings(values: readonly unknown[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of values) {
    if (typeof value !== 'string') continue
    const trimmed = value.trim()
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    result.push(trimmed)
  }
  return result
}

/* ------------------------------------------------------------------ */
/* In-memory draft store (lost on refresh / unload)                    */
/* ------------------------------------------------------------------ */

const mediaDrafts = new Map<string, unknown>()

export function mediaScopeKey(
  pageId: StudioPageId,
  scope?: { readonly spaceId?: string; readonly projectId?: string | null },
): string {
  return studioScopeKey(pageId, scope)
}

export function readMediaDraftRaw(key: string): unknown {
  const value = mediaDrafts.get(key)
  return value === undefined ? null : value
}

export function writeMediaDraftRaw(key: string, value: unknown): void {
  mediaDrafts.set(key, value)
}

/** Clear all in-memory media drafts (used by isolated tests and explicit reset). */
export function clearMediaDraftMemory(): void {
  mediaDrafts.clear()
}

let mediaIdCounter = 0

export function nextMediaId(prefix: string): string {
  mediaIdCounter += 1
  return `${prefix}-${mediaIdCounter}`
}

/* ------------------------------------------------------------------ */
/* Voice (配音工坊)                                                    */
/* ------------------------------------------------------------------ */

export const VOICE_SCRIPT_MAX_LENGTH = 5000
/** Hard input cap so over-limit text can still be typed, kept and validated. */
export const VOICE_SCRIPT_HARD_LIMIT = 8000
export const VOICE_NOTE_MAX_LENGTH = 200
export const VOICE_REMARK_MAX_LENGTH = 200

export const VOICE_RATES = [
  { value: '0.8', label: '0.8×（偏慢）' },
  { value: '1', label: '1.0×（正常，默认）' },
  { value: '1.25', label: '1.25×（稍快）' },
  { value: '1.5', label: '1.5×（偏快）' },
] as const

export const VOICE_SPLIT_OPTIONS = [
  { value: 'paragraph', label: '按空行分段（仅草稿偏好）' },
  { value: 'whole', label: '整篇直出（仅草稿偏好）' },
] as const

export interface VoiceDraftState {
  script: string
  voiceId: string
  voiceNote: string
  rate: string
  split: string
  remark: string
}

export function createInitialVoiceDraft(): VoiceDraftState {
  return { script: '', voiceId: '', voiceNote: '', rate: '1', split: 'paragraph', remark: '' }
}

export function cloneVoiceDraft(draft: VoiceDraftState): VoiceDraftState {
  return {
    script: draft.script,
    voiceId: draft.voiceId,
    voiceNote: draft.voiceNote,
    rate: draft.rate,
    split: draft.split,
    remark: draft.remark,
  }
}

export function hydrateVoiceDraft(
  raw: unknown,
  voices: readonly MediaVerifiedOption[],
): VoiceDraftState {
  const base = createInitialVoiceDraft()
  if (!isRecord(raw)) return base
  const rawVoiceId = typeof raw.voiceId === 'string' ? raw.voiceId.trim() : ''
  const voiceId = voices.some((voice) => voice.id === rawVoiceId) ? rawVoiceId : ''
  const rate =
    typeof raw.rate === 'string' && VOICE_RATES.some((option) => option.value === raw.rate)
      ? raw.rate
      : base.rate
  const split =
    typeof raw.split === 'string' && VOICE_SPLIT_OPTIONS.some((option) => option.value === raw.split)
      ? raw.split
      : base.split
  return {
    script: typeof raw.script === 'string' ? raw.script.slice(0, VOICE_SCRIPT_HARD_LIMIT) : '',
    voiceId,
    voiceNote: typeof raw.voiceNote === 'string' ? raw.voiceNote.slice(0, VOICE_NOTE_MAX_LENGTH) : '',
    rate,
    split,
    remark: typeof raw.remark === 'string' ? raw.remark.slice(0, VOICE_REMARK_MAX_LENGTH) : '',
  }
}

export interface VoiceScriptStats {
  readonly chars: number
  readonly trimmedChars: number
  readonly paragraphs: number
}

export function voiceScriptStats(script: string): VoiceScriptStats {
  const chars = script.length
  const trimmed = script.trim()
  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n/).filter((part) => part.trim().length > 0).length
    : 0
  return { chars, trimmedChars: trimmed.length, paragraphs }
}

/** Empty or over-limit scripts are rejected locally; the input is never cleared. */
export function validateVoiceScript(script: string): string | null {
  if (!script.trim()) return '请先在稿纸上写下要配音的稿件。'
  if (script.length > VOICE_SCRIPT_MAX_LENGTH) {
    return `稿件共 ${script.length} 字，超过 ${VOICE_SCRIPT_MAX_LENGTH} 字上限，请精简后再检查；稿件内容已保留。`
  }
  return null
}

/* ------------------------------------------------------------------ */
/* Digital human (数字人)                                              */
/* ------------------------------------------------------------------ */

export const AVATAR_SEGMENT_MAX_LENGTH = 1000
/** Hard input cap so over-limit segments can still be typed, kept and validated. */
export const AVATAR_SEGMENT_HARD_LIMIT = 2000
export const AVATAR_TOTAL_MAX_LENGTH = 8000
export const AVATAR_SEGMENTS_MAX = 16
export const AVATAR_NOTE_MAX_LENGTH = 200
export const AVATAR_REMARK_MAX_LENGTH = 200
export const AVATAR_RATIO_MAX_LENGTH = 40

export const AVATAR_RATIOS = [
  { value: 'portrait', label: '竖屏 9:16（草稿偏好，未应用）' },
  { value: 'landscape', label: '横屏 16:9（草稿偏好，未应用）' },
] as const

export interface AvatarSegment {
  readonly id: string
  readonly text: string
}

export interface AvatarDraftState {
  avatarId: string
  avatarNote: string
  segments: AvatarSegment[]
  ratio: string
  remark: string
}

export function createAvatarSegment(text = ''): AvatarSegment {
  return { id: nextMediaId('seg'), text }
}

export function createInitialAvatarDraft(): AvatarDraftState {
  return {
    avatarId: '',
    avatarNote: '',
    segments: [createAvatarSegment()],
    ratio: 'portrait',
    remark: '',
  }
}

export function cloneAvatarDraft(draft: AvatarDraftState): AvatarDraftState {
  return {
    avatarId: draft.avatarId,
    avatarNote: draft.avatarNote,
    segments: draft.segments.map((segment) => ({ id: segment.id, text: segment.text })),
    ratio: draft.ratio,
    remark: draft.remark,
  }
}

export function hydrateAvatarDraft(
  raw: unknown,
  avatars: readonly MediaVerifiedOption[],
): AvatarDraftState {
  const base = createInitialAvatarDraft()
  if (!isRecord(raw)) return base
  const rawAvatarId = typeof raw.avatarId === 'string' ? raw.avatarId.trim() : ''
  const avatarId = avatars.some((avatar) => avatar.id === rawAvatarId) ? rawAvatarId : ''
  const ratio =
    typeof raw.ratio === 'string' && AVATAR_RATIOS.some((option) => option.value === raw.ratio)
      ? raw.ratio
      : base.ratio
  let segments: AvatarSegment[] = []
  if (Array.isArray(raw.segments)) {
    const seenIds = new Set<string>()
    for (const entry of raw.segments) {
      if (segments.length >= AVATAR_SEGMENTS_MAX) break
      if (!isRecord(entry)) continue
      const rawId = typeof entry.id === 'string' ? entry.id.trim() : ''
      const id = rawId && !seenIds.has(rawId) ? rawId : nextMediaId('seg')
      seenIds.add(id)
      const text =
        typeof entry.text === 'string' ? entry.text.slice(0, AVATAR_SEGMENT_HARD_LIMIT) : ''
      segments.push({ id, text })
    }
  } else {
    segments = base.segments
  }
  return {
    avatarId,
    avatarNote: typeof raw.avatarNote === 'string' ? raw.avatarNote.slice(0, AVATAR_NOTE_MAX_LENGTH) : '',
    segments,
    ratio,
    remark: typeof raw.remark === 'string' ? raw.remark.slice(0, AVATAR_REMARK_MAX_LENGTH) : '',
  }
}

export interface AvatarValidationIssue {
  readonly segmentId: string | null
  readonly kind: 'empty-list' | 'empty-segment' | 'overlong' | 'total'
  readonly message: string
}

export function validateAvatarDraft(draft: AvatarDraftState): AvatarValidationIssue[] {
  const issues: AvatarValidationIssue[] = []
  if (draft.segments.length === 0) {
    issues.push({
      segmentId: null,
      kind: 'empty-list',
      message: '还没有分段稿，请先添加至少一段口播内容。',
    })
    return issues
  }
  let total = 0
  draft.segments.forEach((segment, index) => {
    const label = `第 ${index + 1} 段`
    if (!segment.text.trim()) {
      issues.push({
        segmentId: segment.id,
        kind: 'empty-segment',
        message: `${label}还是空的，请填写口播内容或删除空白分段。`,
      })
      return
    }
    if (segment.text.length > AVATAR_SEGMENT_MAX_LENGTH) {
      issues.push({
        segmentId: segment.id,
        kind: 'overlong',
        message: `${label}共 ${segment.text.length} 字，超过单段 ${AVATAR_SEGMENT_MAX_LENGTH} 字上限，请拆分或精简。`,
      })
    }
    total += segment.text.trim().length
  })
  if (total > AVATAR_TOTAL_MAX_LENGTH) {
    issues.push({
      segmentId: null,
      kind: 'total',
      message: `分段稿合计 ${total} 字，超过 ${AVATAR_TOTAL_MAX_LENGTH} 字上限，请精简后再检查。`,
    })
  }
  return issues
}

/** Move one segment up (-1) or down (+1); out-of-range moves keep the order. */
export function moveAvatarSegment(
  segments: readonly AvatarSegment[],
  index: number,
  direction: -1 | 1,
): AvatarSegment[] {
  const next = segments.map((segment) => ({ id: segment.id, text: segment.text }))
  const target = index + direction
  if (index < 0 || index >= next.length || target < 0 || target >= next.length) return next
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  return next
}

/* ------------------------------------------------------------------ */
/* Materials (采集与素材)                                              */
/* ------------------------------------------------------------------ */

/** Stable key for a Knowledge reference: id + version. */
export function materialRefKey(ref: { readonly id: string; readonly version?: string }): string {
  const id = typeof ref.id === 'string' ? ref.id.trim() : ''
  const version = typeof ref.version === 'string' ? ref.version.trim() : ''
  return `${id}::${version}`
}

export interface NormalizedMaterials {
  readonly entries: StudioReference[]
  readonly invalidCount: number
  readonly duplicateCount: number
}

/**
 * Normalize host-provided material references: drop entries without an id or
 * label, keep same-label entries with different ids, keep different versions of
 * the same id, and dedupe identical id + version pairs.
 */
export function normalizeMaterialRefs(
  materials: readonly StudioReference[] | undefined | null,
): NormalizedMaterials {
  if (!Array.isArray(materials)) return { entries: [], invalidCount: 0, duplicateCount: 0 }
  const seen = new Set<string>()
  const entries: StudioReference[] = []
  let invalidCount = 0
  let duplicateCount = 0
  for (const raw of materials) {
    if (!isRecord(raw)) {
      invalidCount += 1
      continue
    }
    const id = typeof raw.id === 'string' ? raw.id.trim() : ''
    const label = typeof raw.label === 'string' ? raw.label.trim() : ''
    if (!id || !label) {
      invalidCount += 1
      continue
    }
    const version =
      typeof raw.version === 'string' && raw.version.trim() ? raw.version.trim() : undefined
    const hint = typeof raw.hint === 'string' && raw.hint.trim() ? raw.hint.trim() : undefined
    const key = materialRefKey({ id, version })
    if (seen.has(key)) {
      duplicateCount += 1
      continue
    }
    seen.add(key)
    const entry: { id: string; label: string; version?: string; hint?: string } = { id, label }
    if (version) entry.version = version
    if (hint) entry.hint = hint
    entries.push(entry)
  }
  return { entries, invalidCount, duplicateCount }
}

export function filterMaterialEntries(
  entries: readonly StudioReference[],
  query: string,
): StudioReference[] {
  const needle = typeof query === 'string' ? query.trim().toLowerCase() : ''
  if (!needle) return entries.slice()
  return entries.filter((entry) => {
    const haystack = [entry.label, entry.id, entry.version ?? '', entry.hint ?? '']
      .join(' ')
      .toLowerCase()
    return haystack.includes(needle)
  })
}

export function toggleMaterialSelection(selected: readonly string[], key: string): string[] {
  if (selected.includes(key)) return selected.filter((entry) => entry !== key)
  return [...selected, key]
}

export interface PrunedSelection {
  readonly selected: string[]
  readonly removed: number
}

/** Drop selected keys whose reference disappeared (invalid, revoked, or removed). */
export function pruneMaterialSelection(
  selected: readonly string[],
  entries: readonly StudioReference[],
): PrunedSelection {
  const valid = new Set(entries.map((entry) => materialRefKey(entry)))
  const next: string[] = []
  let removed = 0
  for (const key of dedupeStrings(selected)) {
    if (!valid.has(key)) {
      removed += 1
      continue
    }
    next.push(key)
  }
  return { selected: next, removed }
}

/** Return only the explicitly selected references, in host list order. */
export function resolveSelectedMaterials(
  entries: readonly StudioReference[],
  selected: readonly string[],
): StudioReference[] {
  const wanted = new Set(dedupeStrings(selected))
  return entries.filter((entry) => wanted.has(materialRefKey(entry)))
}

export function sameSelectionKeys(a: readonly string[], b: readonly string[]): boolean {
  const setA = new Set(a)
  const setB = new Set(b)
  if (setA.size !== setB.size) return false
  for (const key of setA) {
    if (!setB.has(key)) return false
  }
  return true
}

export interface MaterialsDraftState {
  query: string
  selectedKeys: string[]
  confirmedKeys: string[]
  onlySelected: boolean
}

export function createInitialMaterialsDraft(): MaterialsDraftState {
  return { query: '', selectedKeys: [], confirmedKeys: [], onlySelected: false }
}

export function hydrateMaterialsDraft(
  raw: unknown,
  entries: readonly StudioReference[],
): MaterialsDraftState {
  const base = createInitialMaterialsDraft()
  if (!isRecord(raw)) return base
  const valid = new Set(entries.map((entry) => materialRefKey(entry)))
  const selected = Array.isArray(raw.selectedKeys) ? dedupeStrings(raw.selectedKeys) : []
  const confirmed = Array.isArray(raw.confirmedKeys) ? dedupeStrings(raw.confirmedKeys) : []
  return {
    query: typeof raw.query === 'string' ? raw.query.slice(0, 100) : '',
    selectedKeys: selected.filter((key) => valid.has(key)),
    confirmedKeys: confirmed.filter((key) => valid.has(key)),
    onlySelected: raw.onlySelected === true,
  }
}
