/**
 * 产品中心的静态配置：空草稿与三阶段标签。（定位六章配置仅供旧草稿归一化读取。）
 *
 * 展示名与持久化值分离；调整选项或文案只需改这一处及对应测试。
 */
import type { ProductForm } from '../../pages/foundation-model.ts'

export const EMPTY_PRODUCT_FORM: ProductForm = {
  name: '',
  sellingPoints: [],
  specs: '',
  price: '',
  certificates: '',
  masterDocRef: '',
  materialRefIds: [],
}

export const ANALYSIS_STEP_LABELS = ['产品知识母文档', '用户画像与消费场景', '核心卖点'] as const

export const STAGE_DOC_LABELS = ['产品知识母文档', '产品用户洞察确认卡'] as const

/** 一个产品下的三份独立档案名称（阶段展示、导出文件名与归档标题共用）。 */
export const ARTIFACT_TITLES = ['产品知识母文档', '产品用户洞察确认卡', '核心卖点确认卡'] as const

export const INSIGHT_CORE_LABELS = {
  audience: '核心人群',
  needs: '核心需求',
  scenarios: '核心场景',
  valueProposition: '价值主张',
} as const

export const INSIGHT_COMMUNICATION_LABELS = {
  scenarios: '消费场景',
  valueSellingPoints: '产品价值与沟通卖点',
  purchaseBarriers: '购买阻力',
  decisionBarriers: '决策阻力',
  priority: '沟通优先级',
  mainline: '建议主线',
} as const

export const INSIGHT_MISSING_TEXT = '本次未产出'

export const POSITION_CHAPTERS: ReadonlyArray<{ readonly index: number; readonly title: string }> = [
  { index: 1, title: '产品与定位' },
  { index: 2, title: '客户与购买动机' },
  { index: 3, title: '价值与优势' },
  { index: 4, title: '信任素材' },
  { index: 5, title: '购买与表达' },
  { index: 6, title: '定位分析详情' },
]

export const ANALYSIS_PROMPTS: ReadonlyArray<{ readonly skill: string; readonly source: string }> = [
  {
    skill: 'no996-studio-product-knowledge',
    source: '《大健康产品知识专家｜产品知识母文档生成与持续更新 Prompt》',
  },
  {
    skill: 'no996-studio-product-insights',
    source: '《大健康用户洞察专家｜用户画像与消费场景分析 Prompt》',
  },
  {
    skill: 'no996-studio-product-selling-points',
    source: '《大健康产品营销专家｜核心卖点提炼 Prompt》',
  },
]
