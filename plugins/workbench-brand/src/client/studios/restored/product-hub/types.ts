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

export type ProductArtifactKey = 'knowledge' | 'insights' | 'points'

export type ExtractionFieldKey = 'name' | 'specs' | 'price' | 'certificates' | 'sellingPoint'

/** 官方会话识别出、尚未写入产品草稿的字段候选。 */
export interface ExtractionCandidate {
  readonly id: string
  readonly field: ExtractionFieldKey
  readonly value: string
  readonly quote: string
  readonly selected: boolean
}

export interface ExtractionBatch {
  readonly requestId: string
  readonly productKey: string
  readonly sourceText: string
  readonly createdAt: number
  readonly expiresAt: number
  readonly sessionId?: string
  readonly receiptId?: string
  readonly candidates: readonly ExtractionCandidate[]
}

/** 用户显式确认识别字段时保留的来源与依据。 */
export interface AcceptedExtractionField {
  readonly field: ExtractionFieldKey
  readonly value: string
  readonly quote: string
}

export interface ProductIntakeState {
  /** 用户自由输入的原始产品资料，未经模型改写，保留为来源。 */
  readonly text: string
  readonly updatedAt: number
  readonly lastAccepted?: {
    readonly at: number
    readonly sessionId?: string
    readonly receiptId?: string
    readonly fields: readonly AcceptedExtractionField[]
  }
}

/** 产品用户洞察卡里经校验的结构化字段；缺省的键表示本次未产出。 */
export interface InsightReportCore {
  readonly audience?: string
  readonly needs?: string
  readonly scenarios?: string
  readonly valueProposition?: string
}

export interface InsightPriorityAudience {
  readonly name: string
  readonly needs: string
  readonly pains: string
}

export interface InsightReportCommunication {
  readonly scenarios?: string
  readonly valueSellingPoints?: string
  readonly purchaseBarriers?: string
  readonly decisionBarriers?: string
  readonly priority?: string
  readonly mainline?: string
}

export interface InsightReport {
  readonly core?: InsightReportCore
  readonly priorityAudiences?: readonly InsightPriorityAudience[]
  readonly communication?: InsightReportCommunication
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
  /** 仅当官方会话返回并通过校验时存在；手写稿与旧版结果没有。 */
  readonly report?: InsightReport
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
  readonly intake?: ProductIntakeState
  readonly artifactDocs?: Partial<Record<ProductArtifactKey, VerifiedKnowledgeDoc>>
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
