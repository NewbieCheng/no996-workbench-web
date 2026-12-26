/**
 * Static copy, limits and draft shapes for the Moments studio.
 *
 * Tips/examples only inspire input; nothing here is a real generation result
 * or a history record. The publish plan is plain text grouped by date: the
 * time hint is a suggestion only and nothing is scheduled or sent.
 */

export const IDEA_MAX_LENGTH = 1200

/** 输入建议与示例只用于启发本次输入；点击「套用示例」才会写入输入框。 */
export const MOMENTS_TIPS = [
  '今天做了什么？有什么新感受？比如，聊聊你完成的一件小事和当时的心情。',
  '最近有人问了你什么问题？写下你的回答，分享一个马上能用的小方法。',
  '今天工作里有什么意外收获？说说一个让你改变想法的瞬间。',
] as const

export const MOMENTS_EXAMPLES = [
  '今天把一件重复的小事整理成了固定步骤，省下几分钟，也少了一点手忙脚乱。先记下来，回头看看哪一步起了作用。',
  '朋友问我怎么坚持记录，我的办法是先只写三行：发生了什么、怎么想的、下次怎么做。',
  '今天开会时随口说的一段话被记了下来，回头看比坐在电脑前硬写自然多了。想聊聊为什么我越来越喜欢只有一个输入框的工具。',
] as const

export type MomentKind = 'daily' | 'opinion' | 'manual'
export type MomentVariant = Exclude<MomentKind, 'manual'>

export const KIND_LABEL: Readonly<Record<MomentKind, string>> = {
  daily: '日常分享',
  opinion: '观点表达',
  manual: '手动文案',
}

/** Real provenance captured from a verified execution outcome (never invented). */
export interface MomentSource {
  readonly kind: 'ai'
  readonly runId?: string
  readonly sessionId?: string
  readonly turn?: number
  readonly seq?: number
}

export interface MomentCandidate {
  /** Stable identity across normalization, edits and reordering. */
  readonly id: string
  readonly batchId: string
  readonly kind: MomentVariant
  readonly body: string
  readonly source?: MomentSource
}

/**
 * One post inside the publish plan. `date` + `timeHint` replace the old
 * datetime-local slot: the hint is free text (for example "20:00" or
 * "晚饭后") and is never used to schedule or auto-send anything.
 *
 * There is deliberately no image field: the host exposes no verified image
 * attachment capability for this page, so the plan stays honest text-only.
 * Moving a post between dates keeps `id`, `sourceKey` and `source` intact.
 */
export interface MomentPlanItem {
  readonly id: string
  readonly sourceKey: string
  readonly kind: MomentKind
  readonly body: string
  /** Local calendar day, yyyy-mm-dd. */
  readonly date: string
  /** Free-text time suggestion; may be empty. */
  readonly timeHint: string
  readonly origin: 'manual' | 'ai'
  readonly source?: MomentSource
}

/** Back-compat alias for modules/tests that still import the old name. */
export type MomentSchedule = MomentPlanItem

/** A date section of the plan; `id` is derived from the date and stable. */
export interface MomentDayPlan {
  readonly id: string
  readonly date: string
  readonly items: readonly MomentPlanItem[]
}

export interface MomentsDraft {
  readonly idea: string
  readonly personaRefId: string
  readonly productRefId: string
  readonly candidates: readonly MomentCandidate[]
  /** Flat list of plan items; grouped by date for display/export. */
  readonly schedules: readonly MomentPlanItem[]
}

export type MomentsRunState = 'idle' | 'running' | 'cancelled' | 'error' | 'done' | 'partial'
