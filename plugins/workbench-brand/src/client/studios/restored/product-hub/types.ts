/**
 * 产品中心的共享类型。
 *
 * 仅描述产品中心草稿、三阶段分析与产品列表行的结构；不依赖 React、DOM 或宿主。
 */
import type { ProductForm } from '../../pages/foundation-model.ts'
import type { StudioReference } from '../../types.ts'
import type { DemoGalleryContext } from '../../../../../../../shared/demo-lingzhi.ts'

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
  /** 官方会话原始返回值；用户手改后 value 与它不一致时界面必须标注“手改”。 */
  readonly originalValue?: string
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
  /** 采用时该值是否已被用户手改（手改值与原文依据不再逐字对应）。 */
  readonly edited?: boolean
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
  /** 用户提供文档的示例摘要；不是官方会话证据。 */
  readonly demo?: {
    readonly datasetId: string
    readonly datasetVersion: number
    readonly sourceLabel: string
  }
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

/** 已被用户确认的卖点快照（只保存描述与依据均非空的卖点）。 */
export interface ConfirmedSellingPoint {
  readonly id: string
  readonly text: string
  readonly evidence: string
}

export interface SellingPointsConfirmation {
  readonly at: number
  readonly points: readonly ConfirmedSellingPoint[]
  /** 确认时绑定的已确认上游版本指纹；上游重新生成/编辑/确认后不再匹配。 */
  readonly upstream: {
    readonly knowledge: string
    readonly insights: string
  }
}

export interface ProductAnalysisState {
  readonly knowledge: AnalysisDoc | null
  readonly insights: AnalysisDoc | null
  readonly position: PositionReport | null
  /** 仅代表可选的六章定位是否确认；不作为核心卖点或三步完成的依据。 */
  readonly positionConfirmed: boolean
  readonly positionConfirmedAt?: number
  readonly positionStale?: boolean
  /** 独立的卖点确认，第三卡、三步完成、文案采用与归档都只看这一项。 */
  readonly sellingPointsConfirmed: boolean
  readonly sellingPointsConfirmedAt?: number
  /** 最近一次确认的卖点与上游版本快照；用于识别卖点/上游变更后的待复核。 */
  readonly sellingPointsConfirmation?: SellingPointsConfirmation
  /** 上游文档变更后标过期，直到用户重新确认卖点。 */
  readonly sellingPointsStale?: boolean
  /** 旧稿只有 positionConfirmed 时迁移为“待复核”，不冒充已确认卖点。 */
  readonly sellingPointsNeedsReview?: boolean
  readonly activeStep: AnalysisStep
}

/** 预置种子导入到本地草稿后保留的最小元数据（不含图片数据）。 */
export interface ProductSeedDraftMeta {
  readonly seedId: string
  readonly subtitle: string
  readonly category: string
  readonly sourceLabel: string
  readonly version: string
}

export interface ProductHubForm extends ProductForm {
  /** 产品介绍（可选；只写已知事实，旧稿没有该字段时保持缺省）。 */
  readonly intro?: string
  /**
   * 单份本地草稿（product-hub:current）归属的产品键（sourceId 或 __new__）。
   * 仅用于刷新后把唯一草稿放回原产品，不代表按产品持久化多稿。
   */
  readonly draftOwner?: string
  readonly knowledgeDoc?: VerifiedKnowledgeDoc
  readonly intake?: ProductIntakeState
  readonly artifactDocs?: Partial<Record<ProductArtifactKey, VerifiedKnowledgeDoc>>
  readonly analysis?: ProductAnalysisState
  /** 预置示例导入标记；图片只在展示层按 seedId 匹配，禁止写入草稿 JSON。 */
  readonly seed?: ProductSeedDraftMeta
  /** 文档导入的只读派生上下文；没有 sessionId，也不用于创建官方会话。 */
  readonly demoContexts?: readonly DemoGalleryContext[]
}

/** 宿主产品引用可能携带的扩展展示字段（预置产品图、副标题、品类与规格）；缺失时页面用占位与「未填写」，不推断。 */
export interface ProductHostRef extends StudioReference {
  readonly image?: string
  readonly subtitle?: string
  readonly category?: string
  readonly spec?: string
}

export interface ProductListRow {
  readonly key: string
  readonly sourceId: string
  readonly ref: StudioReference | null
  readonly label: string
  readonly subtitle: string
  readonly category: string
  readonly spec: string
  readonly image?: string
  readonly meta: string
  readonly status: string
}
