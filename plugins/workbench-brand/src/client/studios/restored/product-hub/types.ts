/**
 * 产品中心的共享类型。
 *
 * 仅描述产品中心草稿、三阶段分析与产品列表行的结构；不依赖 React、DOM 或宿主。
 */
import type { ProductForm } from '../../pages/foundation-model.ts'
import type { StudioReference } from '../../types.ts'

export interface SellingPointCandidate {
  readonly id: string
  readonly text: string
  readonly evidence: string
  readonly selected: boolean
}

export type ExtractState = 'idle' | 'running' | 'pending' | 'completed' | 'cancelled' | 'error'

export interface VerifiedKnowledgeDoc {
  readonly rel: string
  readonly hash: string
  readonly revision: number
  readonly libraryId: string
}

export type AnalysisStep = 0 | 1 | 2

export interface AnalysisMeta {
  readonly generatedAt: number
  readonly receiptId?: string
  readonly sessionId?: string
  readonly turn?: number
  readonly seq?: number
  readonly mode?: 'generate' | 'rewrite' | 'knowledge' | 'insights'
}

export interface AnalysisDoc {
  readonly content: string
  readonly origin: 'ai' | 'manual'
  readonly meta: AnalysisMeta
  readonly confirmed: boolean
  readonly confirmedAt?: number
  readonly stale?: boolean
}

export interface PositionChapterDraft {
  readonly id: string
  readonly title: string
  readonly content: string
  readonly origin: 'ai' | 'manual'
}

export interface PositionReport {
  readonly chapters: readonly PositionChapterDraft[]
  readonly rawText: string
  readonly meta: AnalysisMeta
}

export interface ProductAnalysisState {
  readonly knowledge: AnalysisDoc | null
  readonly insights: AnalysisDoc | null
  readonly position: PositionReport | null
  readonly positionConfirmed: boolean
  readonly positionConfirmedAt?: number
  readonly positionStale?: boolean
  readonly activeStep: AnalysisStep
}

export interface ProductHubForm extends ProductForm {
  readonly knowledgeDoc?: VerifiedKnowledgeDoc
  readonly analysis?: ProductAnalysisState
}

export interface ProductListRow {
  readonly key: string
  readonly sourceId: string
  readonly ref: StudioReference | null
  readonly label: string
  readonly meta: string
  readonly status: string
}
