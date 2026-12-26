/**
 * 视频脚本 / 直播脚本共享的配置与草稿类型。
 *
 * 这里只放类型，供配置、纯逻辑与入口组件共同引用，不引入 React。
 */
import type { StudioPageProps } from '../../types.ts'

export type ScriptMode = 'video' | 'live'
export type PageView = 'work' | 'history'
export type NoticeTone = 'info' | 'ok' | 'warning' | 'error'

export type VideoGoal = '获客' | '人设' | '观点干货' | '转化'
export type LiveGoal = '获客' | '流量' | '成交'

export interface DurationOption {
  readonly label: string
  readonly seconds: number
  readonly num: string
  readonly unit: string
}

export interface StructureSegment {
  readonly name: string
  readonly purpose: string
  readonly share: number
}

export interface StructureOption {
  readonly id: string
  readonly name: string
  readonly summary: string
  readonly recommended?: boolean
  readonly segments: readonly StructureSegment[]
}

export interface ScriptDraftConfig {
  readonly mode: ScriptMode
  readonly product: string
  readonly durationSec: number
  readonly goal: string
  readonly platform: string
  readonly structureId: string
  readonly customStructure: string
  readonly intro: string
  readonly audience: string
  readonly sellingPoints: string
  readonly pain: string
  readonly strength: number
  readonly mustWords: string
  readonly bannedWords: string
  readonly refGood: string
  readonly refCompetitor: string
  readonly offer: string
  readonly interactionNodes: number
}

export interface RestoredVideoSegment {
  readonly id: string
  readonly name: string
  readonly purpose: string
  readonly spoken: string
  readonly visual: string
  /** User-entered duration in seconds; absent means derive from spoken text or stay 待填写. */
  readonly durationSec?: number
}

export interface RestoredLiveSegment {
  readonly id: string
  readonly name: string
  readonly purpose: string
  readonly spoken: string
  readonly action: string
  /** User-entered duration in seconds; absent means derive from spoken text or stay 待填写. */
  readonly durationSec?: number
}

export interface RestoredLiveProduct {
  readonly id: string
  readonly name: string
  readonly note: string
}

export interface VideoScriptDraft {
  readonly config: ScriptDraftConfig
  readonly segments: readonly RestoredVideoSegment[]
  readonly editedIds: readonly string[]
  readonly personaOn: boolean
  readonly resultOrigin: 'manual' | 'ai'
  readonly showResult: boolean
  /** 左侧「这条视频想讲什么？」的自有素材正文；旧草稿缺失时为空字符串。 */
  readonly material: string
  /** 爆款复刻第一步的 AI 拆解行（原文摘录 + 作用 + 可借鉴机制）；未拆解时为空。 */
  readonly breakdown: readonly RestoredVideoSegment[]
  /** 创作目的是否由技能自动判断（true 时执行 goal 传「自动判断」）。 */
  readonly purposeAuto: boolean
}

export interface LiveScriptDraft {
  readonly config: ScriptDraftConfig
  readonly segments: readonly RestoredLiveSegment[]
  readonly products: readonly RestoredLiveProduct[]
  readonly editedIds: readonly string[]
  readonly personaOn: boolean
  readonly resultOrigin: 'manual' | 'ai'
  readonly showResult: boolean
}

export interface RestoredVideoScriptStudioProps extends StudioPageProps {
  /** Optional local seed for previews / SSR verification; never presented as generated output. */
  readonly initialSegments?: readonly RestoredVideoSegment[]
  /**
   * Optional real host bridge snapshot. The page maps only observed steps and
   * never fabricates progress when the snapshot is absent.
   */
  readonly runSnapshot?: unknown
}

export interface RestoredLiveScriptStudioProps extends StudioPageProps {
  /** Optional local seed for previews / SSR verification; never presented as generated output. */
  readonly initialSegments?: readonly RestoredLiveSegment[]
  readonly initialProducts?: readonly RestoredLiveProduct[]
  /**
   * Optional real host bridge snapshot. The page maps only observed steps and
   * never fabricates progress when the snapshot is absent.
   */
  readonly runSnapshot?: unknown
}

export interface PrompterItem {
  readonly id: string
  readonly name: string
  readonly spoken: string
  readonly aside: string
  readonly purpose: string
}

export interface LiveChecklistItem {
  readonly key: string
  readonly label: string
  readonly text: string
}

/** Honest projection of the official execution bridge snapshot for this page. */
export interface ScriptRunStepView {
  readonly id: string
  readonly message: string
  readonly phase: string
  readonly at: number | null
  readonly source: string
  readonly seq: number | null
}

export interface ScriptRunSnapshotView {
  readonly phase: string | null
  readonly message: string
  readonly startedAt: number | null
  readonly finishedAt: number | null
  readonly steps: readonly ScriptRunStepView[]
}
