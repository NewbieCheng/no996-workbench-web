import {
  DEMO_PRODUCT_ID,
  EMPTY_PRODUCT_ID,
  MISSING_MATERIALS_PRODUCT_ID,
} from './catalog.ts'
import type {
  ReferenceCognition,
  ReferenceDetailCopyVersion,
  ReferenceDetailHandoffCard,
  ReferenceDetailHistoryItem,
  ReferenceDetailPageSample,
  ReferenceDetailScreen,
  ReferenceInsight,
  ReferenceMasterDoc,
  ReferencePoster,
  ReferencePosterAnalysis,
  ReferencePosterCopy,
  ReferenceProduct,
  ReferenceSellingPoint,
} from './types.ts'

/* ------------------------------------------------------------------ */
/* 示例产品：AI超级助理（今天不加班 · 资料来自项目资料/AI超级助理_产品档案_V1.json） */
/* ------------------------------------------------------------------ */

export const demoProduct: ReferenceProduct = {
  id: DEMO_PRODUCT_ID,
  name: 'AI超级助理',
  brand: '今天不加班',
  category: '软件 / 工具',
  tagline: '把本人与业务，装进自己的 AI 工作台',
  description:
    '本地部署的 AI 超级助理工作台：包含工作台工具、本地部署，以及指导客户如何训练助理，让它更好地理解本人和业务。当前聚焦内容创作。',
  targetUsers: ['企业老板', '创业者', '个人 IP 创作者', '业务负责人'],
  scenarios: ['朋友圈', '短视频', '公众号 / 小红书'],
  sellingPoints: ['本地部署，一台电脑一套', '用个人经历、产品资料、过往作品当底稿', '按改稿和反馈持续更新写作要求'],
  tone: '真实、口语、有实战和复盘感；不夸大效果，不承诺用了 AI 就一定增长、降本、省人、成交。',
  status: 'ready',
  materials: [
    {
      id: 'material-brief',
      kind: 'text',
      label: '产品简报（示例）',
      content: '本地部署的 AI 超级助理工作台；包含工作台工具、本地部署与训练指导；当前聚焦内容创作。',
      status: 'ready',
    },
    {
      id: 'material-spec',
      kind: 'document',
      label: '规格与费用说明（示例）',
      content:
        '29,800 元/套；一台电脑一套，可远程或上门部署；客户自行承担模型调用费，上门时另承担交通、住宿费。',
      status: 'ready',
    },
    {
      id: 'material-faq',
      kind: 'text',
      label: '常见问题（示例）',
      content: '问：能做什么？答：当前聚焦内容创作，例如写朋友圈。问：资料从哪来？答：用个人经历、产品资料、客户常见问题和过往作品。',
      status: 'ready',
    },
  ],
  imageIds: [
    'photo-front',
    'photo-angle-45',
    'photo-side',
    'photo-back',
    'photo-top',
    'photo-detail',
    'photo-package',
    'scene-ice',
    'scene-commute',
    'scene-party',
  ],
}

export const missingMaterialsProduct: ReferenceProduct = {
  id: MISSING_MATERIALS_PRODUCT_ID,
  name: 'AI超级助理 · 待补资料版',
  brand: '今天不加班',
  category: '软件 / 工具',
  tagline: '只录入了名称与品类的样例',
  description: '仅有产品名称与品类，尚未添加规格、卖点、母文档与展示素材。',
  targetUsers: [],
  scenarios: [],
  sellingPoints: [],
  tone: '',
  status: 'missing-materials',
  materials: [],
  imageIds: [],
}

export const emptyProduct: ReferenceProduct = {
  id: EMPTY_PRODUCT_ID,
  name: '',
  brand: '',
  category: '',
  tagline: '',
  description: '',
  targetUsers: [],
  scenarios: [],
  sellingPoints: [],
  tone: '',
  status: 'empty',
  materials: [],
  imageIds: [],
}

/** 可选择的只读产品列表：一个完整样例 + 一个缺资料样例。空产品只用于空态。 */
export const demoProductList: readonly ReferenceProduct[] = [demoProduct, missingMaterialsProduct]

export const productById: Readonly<Record<string, ReferenceProduct>> = {
  [DEMO_PRODUCT_ID]: demoProduct,
  [MISSING_MATERIALS_PRODUCT_ID]: missingMaterialsProduct,
  [EMPTY_PRODUCT_ID]: emptyProduct,
}

/* ------------------------------------------------------------------ */
/* 基础认知 / 三份母文档 / 卖点 / 洞察                                  */
/* ------------------------------------------------------------------ */

export const demoCognition: ReferenceCognition = {
  productId: DEMO_PRODUCT_ID,
  status: 'confirmed',
  summary:
    'AI超级助理是一套本地部署的 AI 超级助理工作台，帮企业老板、创业者、个人 IP 创作者把本人经历和业务资料变成可长期调用的本地 AI 助理，当前聚焦内容创作。',
  targetAudience: '企业老板、创业者、个人 IP 创作者和业务负责人。',
  positioning: '本地部署、越用越像本人的 AI 超级助理工作台（当前聚焦内容创作）',
  tone: '真实、口语、有实战和复盘感，不夸大效果。',
  keywords: ['AI超级助理', '本地部署', '内容创作', '个人IP', '今天不加班'],
  confidence: 'high',
}

export const missingMaterialsCognition: ReferenceCognition = {
  productId: MISSING_MATERIALS_PRODUCT_ID,
  status: 'not-generated',
  summary: '',
  targetAudience: '',
  positioning: '',
  tone: '',
  keywords: [],
  confidence: null,
}

export const cognitionByProduct: Readonly<Record<string, ReferenceCognition>> = {
  [DEMO_PRODUCT_ID]: demoCognition,
  [MISSING_MATERIALS_PRODUCT_ID]: missingMaterialsCognition,
}

export const demoDocs: readonly ReferenceMasterDoc[] = [
  {
    id: 'product-master-doc',
    productId: DEMO_PRODUCT_ID,
    title: '产品母文档',
    summary: 'AI超级助理是什么、给谁用、怎么用。',
    sections: [
      {
        heading: '产品定义',
        paragraphs: [
          'AI超级助理是一套本地部署的 AI 工作台，包含工作台工具、本地部署，以及指导客户如何训练助理，让它更好地理解本人和业务。',
          '它服务的是想把本人经历和业务资料变成可长期调用的本地 AI 助理的企业老板、创业者、个人 IP 创作者和业务负责人；当前聚焦内容创作。',
        ],
      },
      {
        heading: '组成与交付',
        paragraphs: [
          '交付包括：已部署的工作台、客户可独立操作的一套内容创作流程、一套持续训练和优化助理的方法。',
          '训练资料基础：个人经历、产品资料、客户常见问题和过往作品；以客户独立完成一次内容创作并更新要求作为验收演练。',
        ],
      },
      {
        heading: '规格与费用',
        paragraphs: ['29,800 元/套，一台电脑一套，可远程或上门部署；客户自行承担模型调用费，上门时另承担交通、住宿费。'],
      },
      {
        heading: '使用场景',
        paragraphs: ['当前聚焦内容创作，例如写朋友圈：客户提供当天的素材和想传达的观点，助理参考本人语气和产品信息写出初稿。'],
      },
      {
        heading: '适用范围与边界',
        paragraphs: ['客户经营、销售跟进、经营分析属于后续规划，不在本次交付范围内；不承诺用了 AI 就一定增长、降本、省人、成交。'],
      },
    ],
    status: 'confirmed',
    versionLabel: '示例版本 v1.2',
    updatedLabel: '示例修订 03',
  },
  {
    id: 'selling-point-card',
    productId: DEMO_PRODUCT_ID,
    title: '核心卖点卡',
    summary: '一句话卖点、三个支撑点与表达边界。',
    sections: [
      {
        heading: '一句话卖点',
        paragraphs: ['把本人经历和业务资料，变成一台越用越像你的本地 AI 助理。'],
      },
      {
        heading: '三个支撑点',
        paragraphs: [
          '本地部署：一台电脑一套，资料留在客户自己的电脑上，可远程或上门部署。',
          '用自己的资料喂出来：个人经历、产品资料、客户常见问题、过往作品都能作为助理的参考资料。',
          '越用越像本人：客户核对事实、修改措辞后，把改稿和原因整理成下一次写作的参考。',
        ],
      },
      {
        heading: '证据与表达边界',
        paragraphs: [
          '证据：产品说明与已确认的产品定位资料；交付成果、价格与费用口径以此为准。',
          '边界：不给效果保证，不承诺用了 AI 就一定增长、降本、省人、成交；不把后续规划写成已交付。',
        ],
      },
    ],
    status: 'confirmed',
    versionLabel: '示例版本 v1.1',
    updatedLabel: '示例修订 02',
  },
  {
    id: 'user-insight-card',
    productId: DEMO_PRODUCT_ID,
    title: '用户洞察卡',
    summary: '核心人群、真实时刻、顾虑与内容机会。',
    sections: [
      {
        heading: '核心人群',
        paragraphs: ['企业老板、创业者、个人 IP 创作者和业务负责人；自己就是业务和内容的最终出口，需要围绕本人和产品持续输出内容。'],
      },
      {
        heading: '真实时刻',
        paragraphs: ['每天要发朋友圈、拍短视频或写公众号，每次都要重新介绍一遍业务和口径；用通用 AI 写得顺，但初稿不像本人。'],
      },
      {
        heading: '阻碍与顾虑',
        paragraphs: ['“AI 写出来会不会不像我？”“我的资料放到线上安不安全？”“买了工具，我自己能用起来吗？”'],
      },
      {
        heading: '内容机会',
        paragraphs: ['用“给素材 → 出初稿 → 改稿 → 更新要求”的具体流程建立信任；用本地部署与交付成果说明回答安全与落地顾虑；不承诺增长、降本、省人等效果。'],
      },
    ],
    status: 'confirmed',
    versionLabel: '示例版本 v1.0',
    updatedLabel: '示例修订 01',
  },
]

export const demoDocById: Readonly<Record<string, ReferenceMasterDoc>> = Object.fromEntries(
  demoDocs.map((doc) => [doc.id, doc]),
)

export const demoSellingPoints: readonly ReferenceSellingPoint[] = [
  {
    id: 'selling-real-juice',
    title: '本地部署，一台电脑一套',
    description: '工作台部署在客户自己的电脑上，资料留在本地，可远程或上门部署。',
    evidence: '产品说明：包含工作台工具与本地部署，一台电脑一套。',
    scenario: '日常内容创作',
    priority: 'high',
  },
  {
    id: 'selling-low-sugar',
    title: '用自己的经历和资料喂出来',
    description: '以个人经历、产品资料、客户常见问题和过往作品为基础，建助理可参考的资料库。',
    evidence: '产品说明：训练方式与资料基础。',
    scenario: '写朋友圈',
    priority: 'high',
  },
  {
    id: 'selling-bubbles',
    title: '按改稿持续更新写作要求',
    description: '核对事实、修改措辞后，把改稿和原因整理成下一次写作的参考，越用越像本人。',
    evidence: '产品说明：结合用户的改稿和反馈，逐步完善助理参考的资料与写作要求。',
    scenario: '改稿复盘',
    priority: 'medium',
  },
]

export const demoInsights: readonly ReferenceInsight[] = [
  {
    id: 'insight-afternoon',
    title: '每次写内容，都要把业务重讲一遍',
    description: '自己写、交给同事写、用通用 AI 工具，都要反复介绍业务、核对口径，时间花在重复上。',
    quote: '“每次都要从头交代一遍我是做什么的。”',
    opportunity: '用“资料放进本地、助理先出初稿”的流程承接重复劳动，不承诺效果。',
    tag: '重复劳动',
  },
  {
    id: 'insight-commute',
    title: '初稿不像本人',
    description: '通用 AI 写得通顺，但语气、口径不像本人，改起来比重写还费劲。',
    quote: '“写是写出来了，但一看就不是我说的话。”',
    opportunity: '突出“参考本人语气和产品信息”与“按改稿持续更新要求”，用改稿前后对照展示。',
    tag: '像不像本人',
  },
  {
    id: 'insight-sugar',
    title: '“我自己能用起来吗？”',
    description: '老板担心买了工具用不起来，也担心资料放到线上不安全。',
    quote: '“装在我电脑上吗？我自己能不能学会？”',
    opportunity: '把本地部署、交付成果与验收演练说清楚，给可执行的下一步，而不是夸张承诺。',
    tag: '落地与信任',
  },
]

/* ------------------------------------------------------------------ */
/* 模板海报 / 海报复刻                                                  */
/* ------------------------------------------------------------------ */

export const posterCopies: readonly ReferencePosterCopy[] = [
  {
    id: 'copy-scene',
    label: '营销场景 · 朋友圈内容创作',
    title: '每天写内容，\n先让助理出初稿',
    subtitle: '把本人经历和业务资料，变成自己的本地 AI 助理',
    bullets: ['按你的语气写初稿', '资料留在本地', '改稿越用越像本人'],
    callToAction: '把时间留给业务',
    badge: '内容创作',
    tone: '真实、口语',
  },
  {
    id: 'copy-selling',
    label: '营销卖点 · 本地部署',
    title: '装在自己电脑里的\nAI超级助理',
    subtitle: '一台电脑一套，资料留在本地',
    bullets: ['本地部署，一台电脑一套', '个人经历与业务资料当底稿', '改稿和反馈持续更新'],
    callToAction: '先从一条朋友圈开始',
    badge: '卖点直达',
    tone: '直接、有依据',
  },
  {
    id: 'copy-ingredient',
    label: '产品组成 · 看得见的资料库',
    title: '你的经历和作品\n就是它的原料',
    subtitle: '个人经历 · 产品资料 · 客户常见问题 · 过往作品',
    bullets: ['个人经历', '产品资料与过往作品', '客户常见问题'],
    callToAction: '先把资料放进本地',
    badge: '看得见的资料库',
    tone: '理性、清楚',
  },
  {
    id: 'copy-reference',
    label: '参考海报文案',
    title: 'AI超级助理\n本地部署工作台',
    subtitle: '今天不加班 · 把本人与业务装进自己的 AI 助理',
    bullets: ['本地部署，一台电脑一套', '当前聚焦内容创作', '按改稿持续更新要求'],
    callToAction: '从一次内容创作开始',
    badge: 'NEW · 本地部署',
    tone: '参考样本',
  },
]

export const posterCopyById: Readonly<Record<string, ReferencePosterCopy>> = Object.fromEntries(
  posterCopies.map((copy) => [copy.id, copy]),
)

/** 虚构参考海报：供 U3 模板、U4 复刻共用。 */
export const referencePoster: ReferencePoster = {
  id: 'poster-reference',
  productId: DEMO_PRODUCT_ID,
  title: 'AI超级助理 · 本地部署参考海报',
  kind: 'marketing-scene',
  size: '3:4',
  theme: 'warm-brown',
  copyId: 'copy-reference',
  imageId: 'scene-ice',
  previewImageId: 'poster-reference',
  status: 'reference',
  versionLabel: '参考样张',
  templateLabel: '暖棕 · 参考版式',
}

/** 预置成品样张：覆盖三种模板、三种尺寸、三种主题，均可作为“示例结果”展示。 */
export const samplePosters: readonly ReferencePoster[] = [
  {
    id: 'poster-work-scene-warm-brown',
    productId: DEMO_PRODUCT_ID,
    title: '每天写内容，先让助理出初稿',
    kind: 'marketing-scene',
    size: '3:4',
    theme: 'warm-brown',
    copyId: 'copy-scene',
    imageId: 'scene-ice',
    previewImageId: 'poster-finished-scene',
    status: 'finished',
    versionLabel: '示例作品 v1.0',
    templateLabel: '暖棕 · 营销场景',
  },
  {
    id: 'poster-work-selling-red-white',
    productId: DEMO_PRODUCT_ID,
    title: '装在自己电脑里的 AI超级助理',
    kind: 'marketing-selling-point',
    size: '9:16',
    theme: 'red-white',
    copyId: 'copy-selling',
    imageId: 'photo-front',
    previewImageId: 'poster-finished-selling',
    status: 'finished',
    versionLabel: '示例作品 v1.0',
    templateLabel: '红白 · 营销卖点',
  },
  {
    id: 'poster-work-ingredient-emerald',
    productId: DEMO_PRODUCT_ID,
    title: '你的经历和作品就是它的原料',
    kind: 'product-ingredient',
    size: '1:1',
    theme: 'emerald-green',
    copyId: 'copy-ingredient',
    imageId: 'photo-detail',
    previewImageId: 'poster-finished-ingredient',
    status: 'finished',
    versionLabel: '示例作品 v1.0',
    templateLabel: '翠绿 · 产品成分',
  },
]

export const posterById: Readonly<Record<string, ReferencePoster>> = Object.fromEntries(
  [referencePoster, ...samplePosters].map((poster) => [poster.id, poster]),
)

/** 海报复刻：拆解要点样例（页面可在此基础上做局部编辑/选择演示）。 */
export const referencePosterAnalysis: ReferencePosterAnalysis = {
  posterId: referencePoster.id,
  status: 'ready',
  summary: '暖棕底色承托奶油白标题区，产品居中偏下；信息层级为“上新徽标 → 主标题 → 主体产品 → 三条卖点 → 行动语”。',
  colorNotes: ['背景为低饱和暖棕与奶油白，整体克制不刺眼。', '暖橙与米色作为点缀，强化“今天不加班”的亲和印象。', '文字与背景保持足够明度差，标题用粗字重。'],
  layoutNotes: ['顶部 1/3 留给徽标与两行主标题。', '产品居中偏下，四周留白不堆叠装饰。', '底部横向排布三条卖点，最后以一条行动语收尾。'],
  textNotes: ['主标题：AI超级助理 / 本地部署工作台。', '副标题：今天不加班 · 把本人与业务装进自己的 AI 助理。', '卖点短句控制在 8–10 字，避免夸大效果。'],
  items: [
    {
      id: 'breakdown-color-main',
      label: '主色',
      value: '暖棕 + 奶油白 + 暖橙',
      dimension: 'color',
      note: '暖色底衬托暖橙点缀，保持低饱和。',
      editable: false,
    },
    {
      id: 'breakdown-layout-hero',
      label: '主体位置',
      value: '产品居中偏下，顶部 1/3 留给标题',
      dimension: 'layout',
      note: '主体不被文字遮挡，底边与卖点区保持呼吸感。',
      editable: true,
    },
    {
      id: 'breakdown-layout-structure',
      label: '版式结构',
      value: '上标题 / 中主体 / 下卖点条',
      dimension: 'layout',
      note: '纵向三段式，阅读路径自上而下。',
      editable: true,
    },
    {
      id: 'breakdown-text-title',
      label: '主标题',
      value: 'AI超级助理 / 本地部署工作台',
      dimension: 'text',
      note: '两行断句，字号最大。',
      editable: true,
    },
    {
      id: 'breakdown-text-selling',
      label: '卖点文案',
      value: '本地部署 / 一台电脑一套 / 内容创作',
      dimension: 'text',
      note: '三条短句等宽排布，避免长段落。',
      editable: true,
    },
    {
      id: 'breakdown-text-cta',
      label: '行动语',
      value: '从一次内容创作开始',
      dimension: 'text',
      note: '放在底部强调条，不作虚假紧迫感承诺。',
      editable: true,
    },
  ],
}

/* ------------------------------------------------------------------ */
/* 电商详情页                                                           */
/* ------------------------------------------------------------------ */

export const detailHandoff: ReferenceDetailHandoffCard = {
  productId: DEMO_PRODUCT_ID,
  productName: 'AI超级助理',
  brand: '今天不加班',
  category: '软件 / 工具',
  targetUsers: ['企业老板', '创业者', '个人 IP 创作者', '业务负责人'],
  sellingPoints: ['本地部署，一台电脑一套', '用个人经历、产品资料、过往作品当底稿', '按改稿和反馈持续更新写作要求'],
  tone: '真实、口语、有实战和复盘感',
  materialsComplete: true,
  missingMaterials: [],
  confirmed: true,
  note: '资料已补齐，可继续选择内容框架。',
}

export const detailHandoffMissing: ReferenceDetailHandoffCard = {
  productId: MISSING_MATERIALS_PRODUCT_ID,
  productName: 'AI超级助理 · 待补资料版',
  brand: '今天不加班',
  category: '软件 / 工具',
  targetUsers: [],
  sellingPoints: [],
  tone: '',
  materialsComplete: false,
  missingMaterials: ['规格与费用说明', '卖点与证据', '展示素材'],
  confirmed: false,
  note: '补全资料后可继续查看后续步骤；当前仍可预览框架与线框。',
}

export const detailHandoffByProduct: Readonly<Record<string, ReferenceDetailHandoffCard>> = {
  [DEMO_PRODUCT_ID]: detailHandoff,
  [MISSING_MATERIALS_PRODUCT_ID]: detailHandoffMissing,
}

export const detailCopyVersions: readonly ReferenceDetailCopyVersion[] = [
  {
    id: 'A',
    label: 'A 版 · 痛点直击',
    angle: '从“每次写内容都要重讲业务”切入',
    title: '每次写内容，都要把业务重讲一遍？',
    subtitle: '一台本地部署的 AI超级助理，先替你写出初稿',
    paragraphs: [
      '每次写朋友圈、拍短视频，都要重新交代一遍自己、产品和客户问题；通用 AI 写得顺，却不像你。',
      'AI超级助理把个人经历、产品资料、过往作品放在本地资料库里，参考你的语气和产品信息，先写出一版初稿。',
    ],
    bullets: ['本地部署，一台电脑一套', '个人经历与业务资料当底稿', '改稿越用越像本人'],
    cta: '把时间留给业务',
  },
  {
    id: 'B',
    label: 'B 版 · 场景代入',
    angle: '从“写下今天的素材和观点”这一刻切入',
    title: '写朋友圈之前，\n先把素材交给助理',
    subtitle: '给当天的素材和观点，让助理先写一版',
    paragraphs: [
      '把今天想说的话、手头的素材和观点记下来，交给助理。',
      '它会参考你的语气和产品信息写出初稿；你核对事实、修改措辞，再把改稿原因留作下一次的参考。',
    ],
    bullets: ['按你的语气写初稿', '资料留在本地', '持续更新写作要求'],
    cta: '先从一条朋友圈开始',
  },
  {
    id: 'C',
    label: 'C 版 · 交付实证',
    angle: '从交付内容与费用切入',
    title: '一套本地部署的\nAI 工作台',
    subtitle: '看得懂的交付内容与费用',
    paragraphs: [
      '交付包括：已部署的工作台、客户可独立操作的一套内容创作流程、一套持续训练和优化助理的方法。',
      '29,800 元/套，一台电脑一套；模型调用费由客户自行承担，上门部署的交通住宿另计。',
    ],
    bullets: ['一台电脑一套', '可远程或上门部署', '当前聚焦内容创作'],
    cta: '先看交付与费用',
  },
]

export const detailCopyById: Readonly<Record<string, ReferenceDetailCopyVersion>> = Object.fromEntries(
  detailCopyVersions.map((copy) => [copy.id, copy]),
)

export const detailScreens: readonly ReferenceDetailScreen[] = [
  {
    id: 'screen-hero',
    index: 0,
    role: '首屏主视觉',
    layout: 'hero',
    title: '每天写内容，先让助理出初稿',
    body: '本地部署的 AI 超级助理工作台',
    bullets: ['按你的语气写初稿', '资料留在本地'],
    imageId: 'photo-front',
    note: '主视觉 + 一句核心利益点',
  },
  {
    id: 'screen-pain',
    index: 1,
    role: '痛点共鸣',
    layout: 'split',
    title: '每次写内容，都要把业务重讲一遍？',
    body: '自己写、交给同事、用通用 AI 工具——每次都要重复交代业务、核对口径。',
    bullets: ['个人经历与产品资料当底稿', '改稿持续更新要求'],
    imageId: 'photo-detail',
    note: '左右分栏：文案 + 细节图',
  },
  {
    id: 'screen-selling',
    index: 2,
    role: '卖点拆解',
    layout: 'cards',
    title: '三个理由，选 AI超级助理',
    body: '本地部署，用自己的资料喂出来，越用越像本人。',
    bullets: ['本地部署，一台电脑一套', '个人经历、产品资料、过往作品', '改稿与反馈持续更新'],
    imageId: 'photo-angle-45',
    note: '三张卖点卡',
  },
  {
    id: 'screen-scene',
    index: 3,
    role: '场景证明',
    layout: 'quote',
    title: '朋友圈 / 短视频 / 公众号',
    body: '“给当天的素材和观点，让助理先写一版初稿，我再核对事实、改措辞。”——说明（示例）',
    bullets: ['朋友圈', '短视频', '公众号 / 小红书'],
    imageId: 'scene-ice',
    note: '场景图 + 示例说明',
  },
  {
    id: 'screen-specs',
    index: 4,
    role: '规格与行动',
    layout: 'specs',
    title: '交付与费用一目了然',
    body: '29,800 元/套 · 一台电脑一套 · 当前聚焦内容创作',
    bullets: ['交付：已部署的工作台 + 一条内容创作流程 + 持续训练方法', '费用：模型调用费自行承担；上门另计交通住宿'],
    imageId: 'photo-package',
    note: '规格表 + 行动按钮',
  },
]

export const sampleDetailPage: ReferenceDetailPageSample = {
  id: 'detail-demo-01',
  productId: DEMO_PRODUCT_ID,
  title: 'AI超级助理 · 电商详情页样张',
  framework: 'scenario',
  copyVersionId: 'B',
  theme: 'red-white',
  handoff: detailHandoff,
  screens: [...detailScreens],
  status: 'sample',
  versionLabel: '示例样张 v1.0',
}

export const detailHistoryItems: readonly ReferenceDetailHistoryItem[] = [
  {
    id: 'detail-history-red-white',
    title: 'AI超级助理 · 红白场景版',
    framework: 'scenario',
    copyVersionId: 'B',
    theme: 'red-white',
    previewImageId: 'detail-preview-red-white',
    versionLabel: '示例样张 v1.0',
  },
  {
    id: 'detail-history-warm-brown',
    title: 'AI超级助理 · 暖棕痛点版',
    framework: 'pain-point',
    copyVersionId: 'A',
    theme: 'warm-brown',
    previewImageId: 'detail-preview-warm-brown',
    versionLabel: '示例样张 v0.9',
  },
  {
    id: 'detail-history-deep-blue',
    title: 'AI超级助理 · 深蓝成分版',
    framework: 'ingredient-proof',
    copyVersionId: 'C',
    theme: 'deep-blue',
    previewImageId: 'detail-preview-deep-blue',
    versionLabel: '示例样张 v0.8',
  },
]
