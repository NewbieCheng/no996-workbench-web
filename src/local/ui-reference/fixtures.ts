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
/* 虚构产品：青柚气泡水（与团队演示同一套虚构设定，非真实品牌/个人资料） */
/* ------------------------------------------------------------------ */

export const demoProduct: ReferenceProduct = {
  id: DEMO_PRODUCT_ID,
  name: '青柚气泡水',
  brand: '青柚',
  category: '低糖气泡饮料',
  tagline: '一口青柚，午后轻盈',
  description:
    '青柚气泡水是一款面向午后与通勤场景的低糖气泡饮料：真实青柚汁搭配细密气泡，入口清爽、微苦回甘，不靠浓甜和夸张功效表达。',
  targetUsers: [
    '午后想喝点清爽的年轻上班族',
    '关注低糖配方的学生与轻食人群',
    '喜欢果味气泡饮、但不想太甜的消费者',
  ],
  scenarios: ['午后加冰', '通勤随身', '朋友聚会'],
  sellingPoints: ['真实青柚汁添加，果香自然', '0 蔗糖 0 脂肪，每罐约 18 kcal', '细密气泡配微苦柚香，解腻不齁'],
  tone: '清爽、松弛、真诚；不夸大功效，不使用“消除疲劳”等绝对化表达。',
  status: 'ready',
  materials: [
    {
      id: 'material-brief',
      kind: 'text',
      label: '产品简报（示例）',
      content: '330ml 罐装；主打低糖、清爽、真实青柚汁；目标场景为午后、通勤和聚会。',
      status: 'ready',
    },
    {
      id: 'material-spec',
      kind: 'document',
      label: '规格与配料表（示例）',
      content:
        '净含量 330ml；配料：水、青柚汁、赤藓糖醇、二氧化碳、柠檬酸；0 蔗糖、0 脂肪；每罐约 18 kcal。',
      status: 'ready',
    },
    {
      id: 'material-faq',
      kind: 'text',
      label: '常见问题（示例）',
      content: '问：甜不甜？答：以青柚果香和气泡感为主，甜度低。问：含果汁吗？答：添加真实青柚汁。',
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
  name: '青柚气泡水 · 蜜桃限定',
  brand: '青柚',
  category: '低糖气泡饮料',
  tagline: '只录入了名称与品类的限定口味',
  description: '仅有产品名称与品类，尚未添加规格、卖点、母文档与实拍素材。',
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
    '青柚气泡水是一款以真实青柚汁和细密气泡为记忆点的低糖气泡饮料，核心场景是午后加冰与通勤随身。',
  targetAudience: '20–35 岁、想喝清爽果味但不想摄入太多糖的上班族与学生。',
  positioning: '低负担的午后清爽果味气泡饮',
  tone: '清爽、松弛、真诚，不夸大功效。',
  keywords: ['青柚', '低糖', '真实果汁', '细密气泡', '午后清爽'],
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
    summary: '青柚气泡水是什么、为谁做、凭什么好喝。',
    sections: [
      {
        heading: '产品定义',
        paragraphs: [
          '青柚气泡水是一款 330ml 罐装低糖气泡饮料，以真实青柚汁、细密气泡和微苦柚香为核心口感记忆点。',
          '它服务的是“午后想喝点有味道的，但不想太甜、太有负担”的时刻，而不是一款功能饮料。',
        ],
      },
      {
        heading: '原料与工艺',
        paragraphs: [
          '添加真实青柚汁，搭配赤藓糖醇与二氧化碳形成细密气泡；0 蔗糖、0 脂肪，每罐约 18 kcal。',
          '不添加人工色素（示例口径）；具体以实际产品标签与检测报告为准。',
        ],
      },
      {
        heading: '包装与规格',
        paragraphs: ['330ml 易拉罐装，单罐与六罐装两种陈列方式；适合放入通勤包、办公室冰箱或聚会冰桶。'],
      },
      {
        heading: '使用场景',
        paragraphs: ['午后加冰、通勤随身、朋友聚会；加冰后柚香更清晰，直接饮用则更轻盈。'],
      },
      {
        heading: '合规边界',
        paragraphs: ['不使用“消除疲劳”“治疗”“最健康”等绝对化或功效性用语；所有成分与营养数据仅作示例。'],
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
        paragraphs: ['真实青柚汁 × 细密气泡，0 蔗糖也清爽好喝。'],
      },
      {
        heading: '三个支撑点',
        paragraphs: [
          '真实青柚汁添加，果香自然、微苦回甘。',
          '0 蔗糖 0 脂肪，每罐约 18 kcal，午后负担更小。',
          '细密气泡带来更轻盈的口感，解腻不齁。',
        ],
      },
      {
        heading: '证据与表达边界',
        paragraphs: [
          '证据：配料表、营养成分示例数据、真实试饮反馈（示例）。',
          '边界：不把“低糖低负担”写成“减肥”；不承诺即时提神或消除疲劳。',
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
        paragraphs: ['20–35 岁城市上班族与学生；习惯下午点奶茶，但开始留意糖分与热量。'],
      },
      {
        heading: '真实时刻',
        paragraphs: ['下午三点犯困、午饭之后想解腻、通勤包里想有一只不占地方的饮料、周末朋友来家里聚会。'],
      },
      {
        heading: '阻碍与顾虑',
        paragraphs: ['“果味饮料会不会都是香精？”“0 蔗糖会不会不好喝？”“气泡水喝起来会不会太寡淡？”'],
      },
      {
        heading: '内容机会',
        paragraphs: ['用配料表和真实气泡特写建立信任；用午后加冰的具体画面制造代入感；用“微苦回甘”的口感描述替代夸张功效。'],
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
    title: '真实青柚汁添加',
    description: '青柚果香自然，微苦后回甘，不是只有甜味的果味饮料。',
    evidence: '配料表含青柚汁；示例检测口径以产品标签为准。',
    scenario: '午后加冰',
    priority: 'high',
  },
  {
    id: 'selling-low-sugar',
    title: '0 蔗糖 0 脂肪',
    description: '每罐约 18 kcal，想喝果味时负担更小。',
    evidence: '营养成分表示例：0 蔗糖、0 脂肪、每罐约 18 kcal。',
    scenario: '通勤随身',
    priority: 'high',
  },
  {
    id: 'selling-bubbles',
    title: '细密气泡，解腻不齁',
    description: '气泡更细、更柔和，配合微苦柚香，饭后喝也清爽。',
    evidence: '示例试饮反馈：气泡细密、甜度低、不齁。',
    scenario: '朋友聚会',
    priority: 'medium',
  },
]

export const demoInsights: readonly ReferenceInsight[] = [
  {
    id: 'insight-afternoon',
    title: '下午三点的“轻奖励”',
    description: '不是饿了，是想从工作里抽离两分钟；想要有味道、又不想有负担。',
    quote: '“想喝点有味道的，但奶茶太甜了。”',
    opportunity: '用“午后加冰”场景承接自我犒赏，而不是强调功能。',
    tag: '午后场景',
  },
  {
    id: 'insight-commute',
    title: '通勤包里的随手一罐',
    description: '330ml 轻便、易携带，适合放进通勤包侧袋；比起大瓶装更没有负担。',
    quote: '“要小一点，能塞进包里，又想比白水有味道。”',
    opportunity: '突出一罐随身的包装与容量，用小场景替代大而全的卖点堆砌。',
    tag: '通勤随身',
  },
  {
    id: 'insight-sugar',
    title: '“0 蔗糖”不等于没有味道',
    description: '消费者既关注配料表，也担心低糖饮料寡淡；需要同时回答“健康吗”和“好喝吗”。',
    quote: '“0 蔗糖会不会喝起来很假？”',
    opportunity: '把真实青柚汁、气泡特写与口感描述放在同一屏，先给信任再给欲望。',
    tag: '低糖信任',
  },
]

/* ------------------------------------------------------------------ */
/* 模板海报 / 海报复刻                                                  */
/* ------------------------------------------------------------------ */

export const posterCopies: readonly ReferencePosterCopy[] = [
  {
    id: 'copy-scene',
    label: '营销场景 · 午后加冰',
    title: '午后三点，\n给自己一罐青柚',
    subtitle: '真实青柚汁 × 细密气泡，清爽刚刚好',
    bullets: ['午后加冰，果香更清爽', '330ml 随身一罐', '低糖配方，轻盈不齁'],
    callToAction: '把午后还给自己',
    badge: '午后加冰',
    tone: '松弛、生活化',
  },
  {
    id: 'copy-selling',
    label: '营销卖点 · 真果汁低糖',
    title: '0 蔗糖，\n也有真青柚香',
    subtitle: '真实青柚汁添加，清爽不靠浓甜',
    bullets: ['0 蔗糖 0 脂肪', '每罐约 18 kcal', '微苦柚香，解腻不齁'],
    callToAction: '轻负担，放心喝',
    badge: '卖点直达',
    tone: '直接、有依据',
  },
  {
    id: 'copy-ingredient',
    label: '产品成分 · 看得见的青柚',
    title: '看得见的\n青柚果肉',
    subtitle: '真果汁 + 细密气泡，一口回到夏日果园',
    bullets: ['真实青柚汁', '细密气泡工艺', '不添加人工色素（示例口径）'],
    callToAction: '懂成分，更懂口感',
    badge: '成分党看这里',
    tone: '理性、有画面',
  },
  {
    id: 'copy-reference',
    label: '参考海报文案',
    title: '夏日上新\n青柚气泡水',
    subtitle: '一口青柚，午后轻盈',
    bullets: ['真实青柚汁', '0 蔗糖 0 脂肪', '330ml 清爽一罐'],
    callToAction: '限时品尝夏日清爽',
    badge: 'NEW · 夏日限定',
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
  title: '青柚气泡水 · 夏日上新参考海报',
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
    title: '午后三点，给自己一罐青柚',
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
    title: '0 蔗糖，也有真青柚香',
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
    title: '看得见的青柚果肉',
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
  colorNotes: ['背景为低饱和暖棕与奶油白，降低甜腻感。', '青柚绿与浅黄作为点缀，强化清爽果味印象。', '文字与背景保持足够明度差，标题用粗字重。'],
  layoutNotes: ['顶部 1/3 留给徽标与两行主标题。', '产品居中偏下，四周留白不堆叠装饰。', '底部横向排布三条卖点，最后以一条行动语收尾。'],
  textNotes: ['主标题：夏日上新 / 青柚气泡水。', '副标题：一口青柚，午后轻盈。', '卖点短句控制在 8–10 字，避免夸大功效。'],
  items: [
    {
      id: 'breakdown-color-main',
      label: '主色',
      value: '暖棕 + 奶油白 + 青柚绿',
      dimension: 'color',
      note: '暖色底衬托清爽果绿，保持低饱和。',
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
      value: '夏日上新 / 青柚气泡水',
      dimension: 'text',
      note: '两行断句，字号最大。',
      editable: true,
    },
    {
      id: 'breakdown-text-selling',
      label: '卖点文案',
      value: '真实青柚汁 / 0 蔗糖 / 330ml',
      dimension: 'text',
      note: '三条短句等宽排布，避免长段落。',
      editable: true,
    },
    {
      id: 'breakdown-text-cta',
      label: '行动语',
      value: '限时品尝夏日清爽',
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
  productName: '青柚气泡水',
  brand: '青柚',
  category: '低糖气泡饮料',
  targetUsers: ['午后想喝点清爽的年轻上班族', '关注低糖配方的学生与轻食人群'],
  sellingPoints: ['真实青柚汁添加，果香自然', '0 蔗糖 0 脂肪，每罐约 18 kcal', '细密气泡配微苦柚香，解腻不齁'],
  tone: '清爽、松弛、真诚',
  materialsComplete: true,
  missingMaterials: [],
  confirmed: true,
  note: '资料已补齐，可继续选择内容框架。',
}

export const detailHandoffMissing: ReferenceDetailHandoffCard = {
  productId: MISSING_MATERIALS_PRODUCT_ID,
  productName: '青柚气泡水 · 蜜桃限定',
  brand: '青柚',
  category: '低糖气泡饮料',
  targetUsers: [],
  sellingPoints: [],
  tone: '',
  materialsComplete: false,
  missingMaterials: ['规格与配料表', '卖点与证据', '实拍素材'],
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
    angle: '从“午后犯困又怕甜”切入',
    title: '午后想喝点甜的，又怕太负担？',
    subtitle: '一罐青柚气泡水，清爽接住下午三点',
    paragraphs: [
      '下午三点，嘴巴寂寞、脑袋发沉，奶茶太甜、白水太淡。',
      '青柚气泡水用真实青柚汁和细密气泡，给午后来一点清爽的果香与微苦回甘。',
    ],
    bullets: ['0 蔗糖 0 脂肪', '真实青柚汁添加', '每罐约 18 kcal'],
    cta: '把午后还给自己',
  },
  {
    id: 'B',
    label: 'B 版 · 场景代入',
    angle: '从“午后加冰”的真实时刻切入',
    title: '下午三点，\n给自己一罐青柚',
    subtitle: '加两块冰，听见气泡打开的声音',
    paragraphs: [
      '忙完一阵，拉开一罐青柚气泡水。',
      '细密气泡带着柚香升起来，像把午后的闷热轻轻推开。',
    ],
    bullets: ['午后加冰更清爽', '330ml 随身一罐', '微苦柚香，解腻不齁'],
    cta: '现在开一罐',
  },
  {
    id: 'C',
    label: 'C 版 · 成分实证',
    angle: '从配料与含量切入',
    title: '真青柚汁，\n细密气泡',
    subtitle: '看得懂的配料，才敢放心喝',
    paragraphs: [
      '每罐添加真实青柚汁，搭配细密气泡与微苦柚香。',
      '0 蔗糖、0 脂肪，每罐约 18 kcal，清爽有依据。',
    ],
    bullets: ['真实青柚汁', '0 蔗糖 0 脂肪', '约 18 kcal / 罐'],
    cta: '看懂配料，再下单',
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
    title: '下午三点，给自己一罐青柚',
    body: '真实青柚汁 × 细密气泡',
    bullets: ['午后加冰更清爽', '0 蔗糖 0 脂肪'],
    imageId: 'photo-front',
    note: '主视觉 + 一句核心利益点',
  },
  {
    id: 'screen-pain',
    index: 1,
    role: '痛点共鸣',
    layout: 'split',
    title: '想喝甜的，又怕太负担？',
    body: '奶茶太甜、白水太淡——午后的口渴，值得更清爽的答案。',
    bullets: ['0 蔗糖 0 脂肪', '每罐约 18 kcal'],
    imageId: 'photo-detail',
    note: '左右分栏：文案 + 细节图',
  },
  {
    id: 'screen-selling',
    index: 2,
    role: '卖点拆解',
    layout: 'cards',
    title: '三个理由，选这罐青柚',
    body: '真实果汁、细密气泡、低负担配方。',
    bullets: ['真实青柚汁添加', '细密气泡与微苦柚香', '330ml 随身一罐'],
    imageId: 'photo-angle-45',
    note: '三张卖点卡',
  },
  {
    id: 'screen-scene',
    index: 3,
    role: '场景证明',
    layout: 'quote',
    title: '午后加冰 / 通勤随身 / 朋友聚会',
    body: '“加冰之后柚香更清楚，甜度刚好不齁。”——示例用户反馈',
    bullets: ['午后加冰', '通勤随身', '朋友聚会'],
    imageId: 'scene-ice',
    note: '场景图 + 示例反馈',
  },
  {
    id: 'screen-specs',
    index: 4,
    role: '规格与行动',
    layout: 'specs',
    title: '规格一目了然',
    body: '330ml 罐装 · 0 蔗糖 · 0 脂肪 · 每罐约 18 kcal',
    bullets: ['配料：水、青柚汁、赤藓糖醇、二氧化碳、柠檬酸', '储存：阴凉干燥处，避免阳光直射'],
    imageId: 'photo-package',
    note: '规格表 + 行动按钮',
  },
]

export const sampleDetailPage: ReferenceDetailPageSample = {
  id: 'detail-demo-01',
  productId: DEMO_PRODUCT_ID,
  title: '青柚气泡水 · 电商详情页样张',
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
    title: '青柚气泡水 · 红白场景版',
    framework: 'scenario',
    copyVersionId: 'B',
    theme: 'red-white',
    previewImageId: 'detail-preview-red-white',
    versionLabel: '示例样张 v1.0',
  },
  {
    id: 'detail-history-warm-brown',
    title: '青柚气泡水 · 暖棕痛点版',
    framework: 'pain-point',
    copyVersionId: 'A',
    theme: 'warm-brown',
    previewImageId: 'detail-preview-warm-brown',
    versionLabel: '示例样张 v0.9',
  },
  {
    id: 'detail-history-deep-blue',
    title: '青柚气泡水 · 深蓝成分版',
    framework: 'ingredient-proof',
    copyVersionId: 'C',
    theme: 'deep-blue',
    previewImageId: 'detail-preview-deep-blue',
    versionLabel: '示例样张 v0.8',
  },
]
