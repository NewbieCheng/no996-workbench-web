/** P4-20 分镜模型、校验与内容摘要（纯逻辑，无副作用）。 */
/* ---------- 确定性内容摘要（不依赖 crypto / DOM） ---------- */
function fnv1a64(text: string): string {
  let hash = 0xcbf29ce484222325n
  for (const ch of text) {
    hash ^= BigInt(ch.codePointAt(0) ?? 0)
    hash = BigInt.asUintN(64, hash * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, '0')
}
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const record = value as Record<string, unknown>
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(',')}}`
}
export function digest(tag: string, value: unknown): string { return `${tag}-${fnv1a64(stableStringify(value))}` }
export function nonEmpty(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0 }
/* ---------- 1. 分镜模型、校验与逐镜确认 ---------- */
export interface AdoptedShotImage {
  readonly assetId: string; readonly shotId: string; readonly mediaType: string
  readonly byteSize: number; readonly adopted: boolean
  /** 模拟采纳图不是正式素材，不得进入交接或成片。 */
  readonly simulated?: boolean
}
export interface AuthorizedMaterial {
  readonly id: string; readonly label: string; readonly kind: 'image' | 'video' | 'audio' | 'text'
  readonly authorized: boolean; readonly authorizationId?: string
}
export interface StoryboardShot {
  readonly id: string
  /** 镜号：从 1 开始的正整数，同一分镜内唯一。 */
  readonly number: number; readonly durationSec: number
  readonly visual: string; readonly spoken: string; readonly subtitle: string
  readonly materialIds: readonly string[]
  /** 尚未补齐的缺项；非空即阻断转视频。 */
  readonly missing: readonly string[]
  readonly image: AdoptedShotImage | null
  readonly spokenConfirmed: boolean
}
export interface StoryboardDraft {
  readonly title: string; readonly targetDurationSec: number
  readonly shots: readonly StoryboardShot[]; readonly materials: readonly AuthorizedMaterial[]
}
export interface Storyboard extends StoryboardDraft { readonly version: string; readonly totalDurationSec: number }
function shotContent(shot: StoryboardShot): Record<string, unknown> {
  return {
    id: shot.id, number: shot.number, durationSec: shot.durationSec,
    visual: shot.visual, spoken: shot.spoken, subtitle: shot.subtitle,
    materialIds: shot.materialIds, missing: shot.missing,
    image: shot.image ? {
      assetId: shot.image.assetId, shotId: shot.image.shotId, mediaType: shot.image.mediaType,
      byteSize: shot.image.byteSize, adopted: shot.image.adopted, simulated: shot.image.simulated === true,
    } : null,
    spokenConfirmed: shot.spokenConfirmed,
  }
}
/** 逐镜内容摘要：用于确认后指出具体被修改的镜头。 */
export function shotDigest(shot: StoryboardShot): string { return digest('shot', shotContent(shot)) }
/** 根据当前内容重新计算版本，不信任可能已过期的 version 字段。 */
export function storyboardVersionOf(storyboard: StoryboardDraft): string {
  return digest('sb', {
    targetDurationSec: storyboard.targetDurationSec,
    shots: storyboard.shots.map(shotContent),
    materials: storyboard.materials.map((m) => ({ id: m.id, kind: m.kind, authorized: m.authorized, authorizationId: m.authorizationId ?? null })).sort((a, b) => a.id.localeCompare(b.id)),
  })
}
export function totalDurationOf(storyboard: StoryboardDraft): number {
  return storyboard.shots.reduce((sum, shot) => sum + (Number.isFinite(shot.durationSec) && shot.durationSec > 0 ? shot.durationSec : 0), 0)
}
export function createStoryboard(draft: StoryboardDraft): Storyboard {
  const copy: StoryboardDraft = {
    title: draft.title, targetDurationSec: draft.targetDurationSec,
    shots: draft.shots.map((shot) => ({ ...shot, materialIds: [...shot.materialIds], missing: [...shot.missing], image: shot.image ? { ...shot.image } : null })),
    materials: draft.materials.map((material) => ({ ...material })),
  }
  return { ...copy, totalDurationSec: totalDurationOf(copy), version: storyboardVersionOf(copy) }
}
export type StoryboardIssueCode =
  | 'empty-storyboard' | 'invalid-target-duration' | 'invalid-shot-id' | 'duplicate-shot-id'
  | 'invalid-shot-number' | 'duplicate-shot-number' | 'invalid-duration'
  | 'empty-visual' | 'empty-spoken' | 'empty-subtitle'
  | 'missing-image' | 'image-not-adopted' | 'image-simulated' | 'image-shot-mismatch' | 'image-invalid'
  | 'spoken-unconfirmed' | 'material-missing' | 'material-unauthorized' | 'duplicate-material-id'
  | 'missing-items' | 'total-duration-mismatch'
export interface StoryboardIssue { readonly code: StoryboardIssueCode; readonly message: string; readonly shotId?: string; readonly shotNumber?: number }
/**
 * 校验镜号、时长、画面、口播、字幕、授权素材、缺项、逐镜配对与总时长。
 * 任何问题都会阻断「转视频」与自动交接；缺图或台词未确认时只保留脚本草稿。
 */
export function validateStoryboard(storyboard: StoryboardDraft): readonly StoryboardIssue[] {
  const issues: StoryboardIssue[] = []
  const add = (code: StoryboardIssueCode, message: string, shot?: StoryboardShot): void => {
    issues.push({ code, message, ...(shot ? { shotId: shot.id, shotNumber: shot.number } : {}) })
  }
  const target = storyboard.targetDurationSec
  const targetValid = Number.isFinite(target) && target > 0
  if (!targetValid) add('invalid-target-duration', '目标总时长必须为正数。')
  if (storyboard.shots.length === 0) add('empty-storyboard', '分镜为空，无法转视频。')
  const materialById = new Map<string, AuthorizedMaterial>()
  for (const material of storyboard.materials) {
    if (!nonEmpty(material.id)) add('material-missing', '授权素材缺少稳定 ID。')
    else if (materialById.has(material.id)) add('duplicate-material-id', `素材 ID 重复：${material.id}`)
    else materialById.set(material.id, material)
  }
  const shotIds = new Set<string>()
  const shotNumbers = new Set<number>()
  for (const shot of storyboard.shots) {
    if (!nonEmpty(shot.id)) add('invalid-shot-id', '分镜缺少稳定 ID。', shot)
    else if (shotIds.has(shot.id)) add('duplicate-shot-id', `分镜 ID 重复：${shot.id}`, shot)
    else shotIds.add(shot.id)
    if (!Number.isInteger(shot.number) || shot.number < 1) add('invalid-shot-number', '镜号必须为从 1 开始的正整数。', shot)
    else if (shotNumbers.has(shot.number)) add('duplicate-shot-number', `镜号重复：${shot.number}`, shot)
    else shotNumbers.add(shot.number)
    if (!Number.isFinite(shot.durationSec) || shot.durationSec <= 0) add('invalid-duration', '单镜时长必须为正数。', shot)
    if (!nonEmpty(shot.visual)) add('empty-visual', '画面描述为空。', shot)
    if (!nonEmpty(shot.spoken)) add('empty-spoken', '口播台词为空。', shot)
    if (!nonEmpty(shot.subtitle)) add('empty-subtitle', '字幕为空。', shot)
    if (shot.missing.length > 0) add('missing-items', `仍有缺项：${shot.missing.join('、')}`, shot)
    for (const materialId of shot.materialIds) {
      const material = materialById.get(materialId)
      if (!material) add('material-missing', `引用的授权素材不存在：${materialId}`, shot)
      else if (!material.authorized) add('material-unauthorized', `素材未获授权：${materialId}`, shot)
    }
    if (!shot.image) {
      add('missing-image', '尚未配对已采纳的图。', shot)
    } else {
      if (!shot.image.adopted) add('image-not-adopted', '配图尚未采纳。', shot)
      if (shot.image.simulated === true) add('image-simulated', '模拟配图不是正式素材。', shot)
      if (shot.image.shotId !== shot.id) add('image-shot-mismatch', '配图不属于当前镜头。', shot)
      if (!nonEmpty(shot.image.assetId) || !shot.image.mediaType.startsWith('image/') || !(shot.image.byteSize > 0)) add('image-invalid', '配图缺少有效资产 ID、图片类型或字节数。', shot)
    }
    if (!shot.spokenConfirmed) add('spoken-unconfirmed', '台词尚未确认。', shot)
  }
  const total = totalDurationOf(storyboard)
  if (targetValid && storyboard.shots.length > 0 && Math.abs(total - target) > 1e-6) {
    add('total-duration-mismatch', `分镜合计 ${total} 秒，与目标 ${target} 秒不一致。`)
  }
  return issues
}
