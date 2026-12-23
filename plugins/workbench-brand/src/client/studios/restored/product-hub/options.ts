/**
 * 产品中心的静态配置：空草稿、三阶段标签、定位六章与提示词来源。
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

export const ANALYSIS_STEP_LABELS = ['产品知识母文档', '用户画像与消费场景', '核心卖点与定位结论'] as const

export const STAGE_DOC_LABELS = ['产品知识母文档', '产品用户洞察确认卡'] as const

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
