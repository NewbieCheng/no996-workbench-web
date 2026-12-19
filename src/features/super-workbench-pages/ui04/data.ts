/**
 * UI-04 离线预览样例：记忆与知识库九视图共用。
 *
 * 这里的所有规则、提案、图谱节点与文档均为虚构样例，仅用于展示圆角版布局与页内状态；
 * 不来自 MyBrain、memory-engine、真实会话或磁盘文件，也不代表任何真实授权范围。
 */

export type ScopeLevel = 'global' | 'project' | 'session'

export interface MemoryRule {
  readonly id: string
  readonly title: string
  readonly summary: string
  readonly content: string
  readonly scope: ScopeLevel
  readonly category: string
  readonly source: string
  readonly evidence: string
  readonly updated: string
  readonly tags: readonly string[]
  readonly citation: string
}

/** 五条已确认规则样例；其中“人设与写作偏好”默认不参与注入，用来演示“全局入口不等于全部注入”。 */
export const SAMPLE_RULES: readonly MemoryRule[] = [
  {
    id: 'rule-tone',
    title: '表达克制',
    summary: '未经确认的功效不得写入文案，先写具体感受再补依据。',
    content: '未经确认的功效不得写入文案。描述产品时先写具体感受，再补充产品资料中的依据；不使用夸张、绝对化或制造焦虑的表述。',
    scope: 'global',
    category: '表达规范',
    source: '品牌表达规范 · 人工确认',
    evidence: '品牌表达规范 · 第 2 版 · 3.2 节',
    updated: '示例 · 12-16 10:20',
    tags: ['文案', '合规'],
    citation: '我的记忆 / 表达克制 / 全局',
  },
  {
    id: 'rule-style',
    title: '人设与写作偏好',
    summary: '先写场景，再解释产品特点；克制、具体、不夸张。',
    content: '先写场景，再解释产品特点。语气克制、具体，不堆砌感叹号；面向城市通勤人群时优先选择轻松、有生活感的细节。',
    scope: 'global',
    category: '写作风格',
    source: '内容顾问人设卡 · 人工确认',
    evidence: '人设与写作风格 / 内容顾问人设卡 / 当前版本',
    updated: '示例 · 12-15 16:08',
    tags: ['人设', '口吻'],
    citation: '我的记忆 / 人设与写作偏好 / 全局',
  },
  {
    id: 'rule-fact',
    title: '产品事实',
    summary: '青柚气泡水使用清爽、微苦、细密气泡的口感描述。',
    content: '青柚气泡水使用“清爽、微苦、细密气泡”的口感描述，不延伸为功效承诺；规格、价格与活动信息必须引用对应版本的正式资料。',
    scope: 'project',
    category: '产品事实',
    source: '青柚气泡水产品说明 · 第 3 版',
    evidence: '产品与规则 / 青柚气泡水产品说明 / 口感段落',
    updated: '示例 · 12-15 09:42',
    tags: ['产品', '口感', '规格'],
    citation: '我的记忆 / 产品事实 / 青柚气泡水上新',
  },
  {
    id: 'rule-project',
    title: '项目约束',
    summary: '新品海报需完成品牌和商品两项审核后才能发布。',
    content: '新品海报需完成品牌和商品两项审核后才能进入发布物料。审核失败退回原岗位修改并保留上一版记录；送审时附上引用资料的版本号。',
    scope: 'project',
    category: '项目约束',
    source: '新品审核清单 · 第 4 版',
    evidence: '产品与规则 / 新品审核清单 / 双审核要求',
    updated: '示例 · 12-13 14:26',
    tags: ['项目', '审核'],
    citation: '我的记忆 / 项目约束 / 青柚气泡水上新',
  },
  {
    id: 'rule-review',
    title: '本次审稿临时要求',
    summary: '审稿意见按“事实、表达、结构”排序，优先指出缺依据表述。',
    content: '本轮审稿意见按“事实、表达、结构”的顺序给出，优先指出缺乏依据的功效表述；这是本次会话的临时补充，不写入正式记忆。',
    scope: 'session',
    category: '临时要求',
    source: '当前会话 · 用户补充（示例）',
    evidence: '离线预览未绑定真实会话，此处仅展示临时要求样例',
    updated: '示例 · 12-16 11:05',
    tags: ['审稿', '临时'],
    citation: '我的记忆 / 本次审稿临时要求 / 当前会话',
  },
]

export interface ScopeDefinition {
  readonly id: ScopeLevel
  readonly label: string
  readonly caption: string
  readonly description: string
  readonly useMode: string
  readonly visibility: string
  readonly boundary: string
}

export const SCOPE_DEFINITIONS: readonly ScopeDefinition[] = [
  {
    id: 'global',
    label: '全局',
    caption: '通用工作方法与表达规范',
    description: '对所有工具可见，作为可引用的通用规范；但不会全部自动注入，仍需显式引用，或按项目授权进入召回候选。',
    useMode: '显式引用，或授权后进入召回候选',
    visibility: '所有项目与工具（示例）',
    boundary: '全局入口只代表可被找到，不代表每次对话都会带入。',
  },
  {
    id: 'project',
    label: '项目',
    caption: '仅「青柚气泡水上新」',
    description: '只属于指定项目。切换到其他项目时不可见，也不会进入召回候选；项目资料与手册同样按此边界隔离。',
    useMode: '仅在选中该项目时作为召回候选',
    visibility: '仅项目参与岗位（示例）',
    boundary: '作用范围越窄，使用对象越具体；跨项目不会自动共享。',
  },
  {
    id: 'session',
    label: '当前会话',
    caption: '本次审稿的临时要求',
    description: '只作用于当前会话的临时补充，不写入正式记忆，新会话不会继承。离线预览不绑定真实会话，这里仅展示样例。',
    useMode: '当前会话内临时生效，不持久化',
    visibility: '仅当前会话（预览中未绑定）',
    boundary: '临时要求随会话结束失效，若要长期生效须走人工确认。',
  },
]

/** 默认启用情况：全局人设偏好默认关闭，用来体现“不自动注入”。 */
export const DEFAULT_SCOPE_ENABLED: Readonly<Record<string, boolean>> = {
  'rule-tone': true,
  'rule-style': false,
  'rule-fact': true,
  'rule-project': true,
  'rule-review': true,
}

export type ProposalStatus = 'pending' | 'ignored' | 'staged'

export interface MemoryProposal {
  readonly id: string
  readonly title: string
  readonly kind: string
  readonly source: string
  readonly sourceDetail: string
  readonly capturedAt: string
  readonly scope: ScopeLevel
  readonly scopeLabel: string
  readonly before: string
  readonly after: string
  readonly why: string
  readonly evidence: string
  readonly riskNote: string
  readonly sensitive: boolean
  readonly tags: readonly string[]
}

export const SAMPLE_PROPOSALS: readonly MemoryProposal[] = [
  {
    id: 'proposal-taste',
    title: '口感表达偏好',
    kind: '表达偏好',
    source: '团队沟通',
    sourceDetail: '青柚气泡水上新 · 品牌审核',
    capturedAt: '示例 · 12-16 15:40',
    scope: 'global',
    scopeLabel: '全局 · 候选',
    before: '现行写法：先介绍产品卖点，再补充场景与口感。',
    after: '候选写法：先写饮用场景与口感感受，再解释产品特点；不使用夸张感叹。',
    why: '自动捕获在团队沟通中发现“先场景后口感”被反复建议。',
    evidence: '摘录（虚构示例）：“开头的场景可以再具体一点，先让读者感受到气泡和微苦。”',
    riskNote: '仅调整表达顺序，不改变产品事实；仍需手动确认后才可写入。',
    sensitive: false,
    tags: ['表达', '人设'],
  },
  {
    id: 'proposal-flow',
    title: '海报送审流程',
    kind: '流程规则',
    source: '项目复盘',
    sourceDetail: '青柚气泡水上新 · 总指挥',
    capturedAt: '示例 · 12-15 18:05',
    scope: 'project',
    scopeLabel: '项目 · 青柚气泡水上新',
    before: '现行规则：新品海报需完成品牌和商品两项审核后才能进入发布物料。',
    after: '候选补充：送审前由主责岗位附上引用资料的出处与版本号；退回后保留上一版物料的审核记录。',
    why: '项目复盘里多次出现“版本对不上、旧稿找不到”的讨论。',
    evidence: '摘录（虚构示例）：“下次送审前把引用的版本写清楚，退回时就不用来回找旧稿。”',
    riskNote: '涉及项目流程，仅对参与成员可见，需项目负责人确认。',
    sensitive: false,
    tags: ['流程', '审核'],
  },
  {
    id: 'proposal-price',
    title: '价格与赠品表述口径',
    kind: '产品事实',
    source: '产品资料校对',
    sourceDetail: '青柚气泡水上新 · 商品审核',
    capturedAt: '示例 · 12-14 11:20',
    scope: 'project',
    scopeLabel: '项目 · 青柚气泡水上新',
    before: '现行资料：常见问答口径暂未规定价格与赠品的表述方式。',
    after: '候选写法：提及价格或赠品时，应同时标注适用规格与活动有效期，并以正式资料为准。',
    why: '校对中发现问答示例缺少规格与有效期说明。',
    evidence: '摘录（虚构示例）：“这个价格要写清楚是几罐装，活动到哪天。”',
    riskNote: '涉及价格、规格与有效期等高敏感信息，必须人工核对正式资料后才可确认。',
    sensitive: true,
    tags: ['事实', '高敏感'],
  },
]

export type GraphNodeKind = 'product' | 'persona' | 'rule' | 'fact' | 'project' | 'process'

export const GRAPH_KIND_LABELS: Readonly<Record<GraphNodeKind, string>> = {
  product: '产品',
  persona: '人设',
  rule: '规则',
  fact: '事实',
  project: '项目',
  process: '流程',
}

export interface GraphNode {
  readonly id: string
  readonly label: string
  readonly kind: GraphNodeKind
  /** 在 100 × 60 的示例坐标系中的位置。 */
  readonly x: number
  readonly y: number
  readonly summary: string
  readonly detail: string
  readonly source: string
  readonly scopeLabel: string
  readonly updated: string
  readonly draftTitle: string
  readonly citation: string
  readonly tags: readonly string[]
}

export const GRAPH_NODES: readonly GraphNode[] = [
  {
    id: 'node-drink',
    label: '青柚气泡水',
    kind: 'product',
    x: 50,
    y: 28,
    summary: '示例中心节点：把口感事实、品牌用语与上市海报要求连在一起。',
    detail: '围绕这款虚构的示例饮品，记忆节点把产品资料、表达规范与项目要求连在一起。选择相邻节点可以查看各自的来源与适用范围。',
    source: '青柚气泡水产品说明 · 第 3 版',
    scopeLabel: '工作区正式典藏',
    updated: '示例 · 12-15',
    draftTitle: '青柚气泡水产品说明',
    citation: '产品与规则 / 青柚气泡水产品说明 / 第 3 版',
    tags: ['产品', '中心节点'],
  },
  {
    id: 'node-tone',
    label: '内容风格',
    kind: 'persona',
    x: 22,
    y: 12,
    summary: '先写场景，再解释产品特点；克制、具体、不夸张。',
    detail: '来自人设档案的表达规范，用于社交文案参考；它会影响表达顺序与口吻，但不会自动改写你的草稿。',
    source: '内容顾问人设卡 · 当前版本',
    scopeLabel: '全局 · 人设与写作偏好',
    updated: '示例 · 12-15',
    draftTitle: '内容顾问人设卡',
    citation: '人设与写作风格 / 内容顾问人设卡 / 当前版本',
    tags: ['人设', '风格偏好'],
  },
  {
    id: 'node-words',
    label: '品牌用语',
    kind: 'rule',
    x: 78,
    y: 12,
    summary: '未经确认的功效不得写入文案；用词以品牌表达规范为准。',
    detail: '已确认的全局表达规范，与“表达克制”规则指向同一来源。属于全局可引用范围，但仍需显式引用或授权后才会进入上下文。',
    source: '品牌表达规范 · 第 2 版',
    scopeLabel: '全局 · 通用表达规范',
    updated: '示例 · 12-12',
    draftTitle: '品牌表达规范',
    citation: '产品与规则 / 品牌表达规范 / 第 2 版',
    tags: ['规则', '合规'],
  },
  {
    id: 'node-poster',
    label: '上市海报',
    kind: 'project',
    x: 88,
    y: 35,
    summary: '新品海报需完成品牌与商品两项审核后才能进入发布物料。',
    detail: '属于“青柚气泡水上新（示例项目）”的项目约束。离开该项目后，相关节点不会被其他项目读取或召回。',
    source: '新品审核清单 · 第 4 版',
    scopeLabel: '项目 · 青柚气泡水上新',
    updated: '示例 · 12-13',
    draftTitle: '新品审核清单',
    citation: '产品与规则 / 新品审核清单 / 第 4 版',
    tags: ['项目', '约束'],
  },
  {
    id: 'node-taste',
    label: '口感',
    kind: 'fact',
    x: 31,
    y: 48,
    summary: '清爽、微苦、细密气泡，是可引用的口感描述。',
    detail: '产品事实节点，只记录可感知的口感描述，不包含功效结论。引用时需保留产品说明的版本出处。',
    source: '青柚气泡水产品说明 · 第 3 版',
    scopeLabel: '项目 · 青柚气泡水上新',
    updated: '示例 · 12-15',
    draftTitle: '青柚气泡水产品说明',
    citation: '产品与规则 / 青柚气泡水产品说明 / 第 3 版',
    tags: ['产品事实', '口感'],
  },
  {
    id: 'node-checklist',
    label: '审核清单',
    kind: 'process',
    x: 68,
    y: 49,
    summary: '送审前核对资料出处、版本号与双审核岗位。',
    detail: '项目流程节点，承接海报送审要求。它描述的是审核步骤，不是工具执行权限；业务审核不能替代原生工具授权。',
    source: '审核流程手册 · 第 1 版',
    scopeLabel: '项目 · 项目专项资料',
    updated: '示例 · 12-09',
    draftTitle: '审核流程手册',
    citation: '项目资料与手册 / 审核流程手册 / 第 1 版',
    tags: ['流程', '审核'],
  },
]

export interface GraphEdge {
  readonly from: string
  readonly to: string
  readonly label: string
}

export const GRAPH_EDGES: readonly GraphEdge[] = [
  { from: 'node-drink', to: 'node-tone', label: '人设表达' },
  { from: 'node-drink', to: 'node-words', label: '用语规范' },
  { from: 'node-drink', to: 'node-taste', label: '产品事实' },
  { from: 'node-drink', to: 'node-poster', label: '项目背景' },
  { from: 'node-drink', to: 'node-checklist', label: '审核依据' },
  { from: 'node-tone', to: 'node-taste', label: '表达方式' },
  { from: 'node-words', to: 'node-taste', label: '描述用词' },
  { from: 'node-poster', to: 'node-checklist', label: '送审要求' },
]

export type DocCategory = 'corpus' | 'styles' | 'manuals'

export interface DocCategoryDefinition {
  readonly id: DocCategory
  readonly label: string
  readonly kicker: string
  readonly description: string
}

export const DOC_CATEGORIES: readonly DocCategoryDefinition[] = [
  { id: 'corpus', label: '产品与规则', kicker: '工作区正式典藏', description: '产品说明、规格表与品牌规范' },
  { id: 'styles', label: '人设与写作风格', kicker: '个人人设与写作风格集', description: '账号定位、口吻示例与代表作' },
  { id: 'manuals', label: '项目资料与手册', kicker: '项目专项资料', description: '项目简报、活动方案与交付要求' },
]

export interface DocSection {
  readonly heading: string
  readonly text: string
}

export interface DocCheckItem {
  readonly id: string
  readonly label: string
  readonly done: boolean
}

export interface KnowledgeDoc {
  readonly id: string
  readonly title: string
  /** 书脊上的短题名，只用于 3D 书架。 */
  readonly spine: string
  readonly category: DocCategory
  readonly kind: string
  readonly version: string
  readonly updated: string
  readonly owner: string
  readonly minutes: number
  readonly summary: string
  readonly sections: readonly DocSection[]
  readonly tags: readonly string[]
  readonly citation: string
  /** 仅“产品与规则”页展示的可引用规则句。 */
  readonly rules?: readonly string[]
  /** 仅“项目资料与手册”页展示的执行清单样例。 */
  readonly checklist?: readonly DocCheckItem[]
  /** 仅“人设与写作风格”页展示的代表样例片段（虚构）。 */
  readonly sampleExcerpt?: string
}

export const SAMPLE_DOCS: readonly KnowledgeDoc[] = [
  {
    id: 'doc-product',
    title: '青柚气泡水产品说明',
    spine: '产品说明',
    category: 'corpus',
    kind: '产品说明',
    version: '第 3 版',
    updated: '示例 · 12-15',
    owner: '产品组',
    minutes: 3,
    summary: '记录虚构产品“青柚气泡水”的口感描述、规格与引用边界；功效类表述不在资料范围内。',
    sections: [
      { heading: '口感', text: '清爽、微苦，气泡细密。对外只使用这三种可感知描述，不延伸为功效承诺。' },
      { heading: '规格', text: '净含量 330ml，每箱 12 罐；以上为离线预览虚构样例，不代表真实商品信息。' },
      { heading: '使用边界', text: '价格、赠品与活动信息需引用对应版本资料；本说明不包含价格与有效期。' },
    ],
    tags: ['产品', '规格', '口感'],
    citation: '产品与规则 / 青柚气泡水产品说明 / 第 3 版',
    rules: [
      '口感只使用“清爽、微苦、细密气泡”三种描述。',
      '不把口感感受延伸为功效承诺。',
    ],
  },
  {
    id: 'doc-brand',
    title: '品牌表达规范',
    spine: '品牌规范',
    category: 'corpus',
    kind: '品牌手册',
    version: '第 2 版',
    updated: '示例 · 12-12',
    owner: '品牌审核',
    minutes: 2,
    summary: '定义品牌语气、用词边界与禁用表述，是“表达克制”等全局规则的来源文档。',
    sections: [
      { heading: '语气', text: '克制、具体、有生活感；先描述可感知的细节，再补充产品资料里的依据。' },
      { heading: '用词边界', text: '不使用绝对化承诺、无资料支持的功效描述，也不用制造焦虑的催促式措辞。' },
      { heading: '审核方式', text: '文案类内容先由品牌审核确认表达，再由对应业务岗位复核事实引用。' },
    ],
    tags: ['品牌', '表达', '审核'],
    citation: '产品与规则 / 品牌表达规范 / 第 2 版',
    rules: [
      '未经确认的功效不得写入文案。',
      '先写具体感受，再补充产品依据。',
      '审核意见区分事实、表达与结构。',
    ],
  },
  {
    id: 'doc-audit',
    title: '新品审核清单',
    spine: '审核清单',
    category: 'corpus',
    kind: '流程文档',
    version: '第 4 版',
    updated: '示例 · 12-10',
    owner: '总指挥',
    minutes: 2,
    summary: '列出新品海报进入发布物料前的双审核要求，以及退回修改时的版本保留方式。',
    sections: [
      { heading: '双审核', text: '新品海报需完成品牌审核与商品审核两项确认，缺一项不得进入发布物料。' },
      { heading: '退回与原岗', text: '审核失败退回原岗位修改，重新提交时保留上一版记录，便于对照审核意见。' },
      { heading: '送审材料', text: '送审包附上引用资料的出处与版本号，并说明本版相较上一版的改动。' },
    ],
    tags: ['审核', '流程', '版本'],
    citation: '产品与规则 / 新品审核清单 / 第 4 版',
    rules: [
      '新品海报需完成品牌、商品双审核。',
      '审核失败退回原岗位，并保留上一版记录。',
    ],
  },
  {
    id: 'doc-faq',
    title: '常见问答口径',
    spine: '问答口径',
    category: 'corpus',
    kind: '问答卡',
    version: '第 1 版',
    updated: '示例 · 12-09',
    owner: '私域销售',
    minutes: 2,
    summary: '汇总社群与私域里高频出现的口味、储存与规格问答；价格与活动信息仍需核对正式资料。',
    sections: [
      { heading: '口味问答', text: '可以用“清爽、微苦、细密气泡”回答口感问题，不替用户判断是否适合某种身体状况。' },
      { heading: '储存建议', text: '按产品包装标注的储存方式回答；本示例资料不提供真实保质期结论。' },
      { heading: '价格与赠品', text: '提及价格或赠品时，应同时标注适用规格与活动有效期，并以正式资料为准。' },
    ],
    tags: ['问答', '规格', '口径'],
    citation: '产品与规则 / 常见问答口径 / 第 1 版',
    rules: [
      '价格与赠品表述须标注规格和有效期（示例口径，待人工核对）。',
    ],
  },
  {
    id: 'doc-persona',
    title: '内容顾问人设卡',
    spine: '人设卡',
    category: 'styles',
    kind: '账号档案',
    version: '当前版本',
    updated: '示例 · 12-16',
    owner: '内容创作',
    minutes: 2,
    summary: '账号定位、面向人群与口吻关键词的单一档案；产品说明与项目手册不在这里维护。',
    sections: [
      { heading: '定位', text: '面向关注清爽饮品与轻生活方式的城市通勤人群，用具体的生活场景介绍产品与口味。' },
      { heading: '口吻关键词', text: '克制、具体、先场景后特点、不夸张。' },
      { heading: '边界', text: '人设只影响表达方式，不替代产品事实与项目约束；涉及规格与功效时回到对应资料来源。' },
    ],
    tags: ['人设', '定位', '口吻'],
    citation: '人设与写作风格 / 内容顾问人设卡 / 当前版本',
  },
  {
    id: 'doc-sample',
    title: '短文写作示例',
    spine: '写作样例',
    category: 'styles',
    kind: '代表样例',
    version: '示例 03',
    updated: '示例 · 12-11',
    owner: '内容创作',
    minutes: 2,
    summary: '一篇从生活场景切入的虚构短文案样例，用来示意“先场景、后口感”的写法。',
    sections: [
      { heading: '为什么收录', text: '开头先给出具体场景与感受，没有先列卖点，也没有使用夸张感叹。' },
      { heading: '可借鉴之处', text: '用“冰箱门打开”的细节让气泡感具体可感，再引出青柚与微苦。' },
      { heading: '注意事项', text: '样例仅示表达方式，不代表真实发布内容；引用时不要照搬具体承诺。' },
    ],
    tags: ['样例', '场景', '口吻'],
    citation: '人设与写作风格 / 短文写作示例 / 示例 03',
    sampleExcerpt: '冰箱门打开的那一秒，气泡先冒出来。青柚的清爽里带一点微苦，适合下班后慢慢喝。\n—— 虚构示例片段，不代表真实发布内容。',
  },
  {
    id: 'doc-lexicon',
    title: '品牌用词规范',
    spine: '用词规范',
    category: 'styles',
    kind: '风格指南',
    version: '第 2 版',
    updated: '示例 · 12-08',
    owner: '品牌审核',
    minutes: 1,
    summary: '推荐词与慎用词的小型对照表，帮助写作时快速找到克制、具体的表达。',
    sections: [
      { heading: '推荐词', text: '清爽、微苦、细密、轻松、下班后、慢慢喝。' },
      { heading: '慎用词', text: '“绝了”“必入”“瞬间解腻”等夸张或带功效暗示的表述。' },
      { heading: '使用方式', text: '本表只作为风格参考，不覆盖品牌表达规范；正式审核仍以规范文档为准。' },
    ],
    tags: ['用词', '规范', '风格'],
    citation: '人设与写作风格 / 品牌用词规范 / 第 2 版',
  },
  {
    id: 'doc-voice',
    title: '口吻对照表',
    spine: '口吻对照',
    category: 'styles',
    kind: '风格指南',
    version: '第 1 版',
    updated: '示例 · 12-07',
    owner: '内容创作',
    minutes: 2,
    summary: '把同一层意思的“更建议写法”与“尽量避免写法”并排对照，供改稿时参考。',
    sections: [
      { heading: '更建议', text: '“下班路上来一罐，清爽里有一点微苦。”——具体、克制、有场景。' },
      { heading: '尽量避免', text: '“全网都在喝！一口惊艳，疲惫瞬间消失！”——夸张、空泛、带功效暗示。' },
      { heading: '使用说明', text: '对照表只用于改写表达，不新增产品事实；涉及功效的句子直接删除。' },
    ],
    tags: ['口吻', '对照', '改写'],
    citation: '人设与写作风格 / 口吻对照表 / 第 1 版',
  },
  {
    id: 'doc-brief',
    title: '夏日上新简报',
    spine: '上新简报',
    category: 'manuals',
    kind: '项目简报',
    version: '示例项目 · 夏季',
    updated: '示例 · 12-14',
    owner: '项目负责人',
    minutes: 3,
    summary: '“青柚气泡水上新（示例项目）”的目标、范围与节奏，仅在当前项目内可见。',
    sections: [
      { heading: '项目目标', text: '为虚构的示例新品整理一套一致的上市物料：主图、海报与商品详情说明。' },
      { heading: '范围与节奏', text: '先完成产品资料与审核清单核对，再进入主图拍摄与海报文案；所有时间为示例占位，不代表真实排期。' },
      { heading: '交付与审核', text: '海报与详情文案提交前需经过品牌审核与商品审核；退回修改保留上一版记录。' },
    ],
    tags: ['简报', '范围', '节奏'],
    citation: '项目资料与手册 / 青柚气泡水上新 / 夏日上新简报',
  },
  {
    id: 'doc-audit-manual',
    title: '审核流程手册',
    spine: '审核手册',
    category: 'manuals',
    kind: '流程规范',
    version: '第 1 版',
    updated: '示例 · 12-09',
    owner: '总指挥',
    minutes: 3,
    summary: '说明送审、退回、重提与版本记录的通用步骤；适用于所有参与项目的岗位。',
    sections: [
      { heading: '送审', text: '主责岗位提交物料时附上引用资料、出处与版本号，并写清本版改动。' },
      { heading: '退回', text: '审核意见区分“必须修改”和“可选建议”；失败内容退回原岗位，不跨岗位转发原始文件。' },
      { heading: '重提', text: '修改后重新提交，保留上一版，便于对照意见确认是否已处理。' },
    ],
    tags: ['送审', '退回', '版本'],
    citation: '项目资料与手册 / 审核流程手册 / 第 1 版',
    checklist: [
      { id: 'audit-1', label: '整理送审包并标出引用出处', done: true },
      { id: 'audit-2', label: '确认品牌审核与商品审核岗位', done: false },
      { id: 'audit-3', label: '记录退回原因与对应版本', done: false },
    ],
  },
  {
    id: 'doc-shotlist',
    title: '主图拍摄清单',
    spine: '拍摄清单',
    category: 'manuals',
    kind: '执行清单',
    version: '示例清单',
    updated: '示例 · 12-13',
    owner: '视觉设计',
    minutes: 2,
    summary: '主图拍摄所需的画面清单与道具核对项；这里仅展示清单，不发起真实拍摄或上传。',
    sections: [
      { heading: '画面要求', text: '白底主图突出瓶身与气泡细节；口感细节用杯壁水珠与气泡表现，不做夸张特效。' },
      { heading: '道具核对', text: '青柚切片、透明杯、冷藏水珠与浅色桌布；避免出现未授权的品牌标识。' },
      { heading: '交付命名', text: '按“项目-物料-版本”命名示例文件，并在送审时注明引用资料版本。' },
    ],
    tags: ['主图', '拍摄', '执行'],
    citation: '项目资料与手册 / 青柚气泡水上新 / 主图拍摄清单',
    checklist: [
      { id: 'shot-1', label: '白底主图：瓶身正面 1 张', done: true },
      { id: 'shot-2', label: '口味细节：杯壁与气泡 2 张', done: false },
      { id: 'shot-3', label: '使用场景：下班后桌面 1 张', done: false },
      { id: 'shot-4', label: '道具与杯型核对完成', done: false },
    ],
  },
  {
    id: 'doc-retro',
    title: '上市复盘纪要',
    spine: '复盘纪要',
    category: 'manuals',
    kind: '项目复盘',
    version: '示例纪要',
    updated: '示例 · 12-06',
    owner: '总指挥',
    minutes: 2,
    summary: '记录示例项目里的有效做法与待改进点；其中流程建议仅为候选提案，确认前不改正式规则。',
    sections: [
      { heading: '有效做法', text: '先核对资料版本再写文案，减少了审核阶段的来回确认。' },
      { heading: '待改进', text: '送审包的版本号记录不统一；旧稿偶尔需要手工对照。' },
      { heading: '待确认提案', text: '“海报送审流程”已生成待确认提案，只有人工确认后才会写入正式记忆。' },
    ],
    tags: ['复盘', '提案', '流程'],
    citation: '项目资料与手册 / 青柚气泡水上新 / 上市复盘纪要',
  },
]

export interface ManualProject {
  readonly id: string
  readonly name: string
  readonly phase: string
  readonly updated: string
  readonly note: string
  readonly facts: readonly { readonly label: string; readonly value: string }[]
  readonly docIds: readonly string[]
}

export const SAMPLE_PROJECTS: readonly ManualProject[] = [
  {
    id: 'project-launch',
    name: '青柚气泡水上新',
    phase: '上市物料待审核',
    updated: '示例 · 12-16',
    note: '项目专属简报、执行清单与通用流程手册都可以在这里查阅。',
    facts: [
      { label: '项目阶段', value: '上市物料待审核' },
      { label: '资料范围', value: '仅参与该项目的岗位可见（示例）' },
      { label: '更新时间', value: '示例 · 12-16' },
    ],
    docIds: ['doc-brief', 'doc-audit-manual', 'doc-shotlist', 'doc-retro'],
  },
  {
    id: 'project-summer',
    name: '夏季社媒选题',
    phase: '选题整理中',
    updated: '示例 · 12-14',
    note: '该项目暂无专属简报与执行清单（示例空态）；目前只引用通用的审核流程手册，专属资料待补充。',
    facts: [
      { label: '项目阶段', value: '选题整理中' },
      { label: '资料范围', value: '仅参与该项目的岗位可见（示例）' },
      { label: '更新时间', value: '示例 · 12-14' },
    ],
    docIds: ['doc-audit-manual'],
  },
]

export interface StylePersona {
  readonly monogram: string
  readonly name: string
  readonly role: string
  readonly positioning: string
  readonly keywords: readonly string[]
}

export const STYLE_PERSONA: StylePersona = {
  monogram: '柚',
  name: '青柚内容顾问（示例）',
  role: '内容创作 · 虚构人设',
  positioning: '面向关注清爽饮品的城市通勤人群，用具体的生活场景介绍产品和口味。',
  keywords: ['克制', '具体', '先场景后特点', '不夸张'],
}

export interface StylePreference {
  readonly id: string
  readonly scene: string
  readonly prefer: string
  readonly avoid: string
}

export const STYLE_PREFERENCES: readonly StylePreference[] = [
  {
    id: 'open',
    scene: '开头',
    prefer: '用一个具体、有生活感的场景带入',
    avoid: '空泛地喊“必入”“绝了”',
  },
  {
    id: 'taste',
    scene: '描述口感',
    prefer: '用清爽、微苦、细密气泡等可感知的表述',
    avoid: '把口感延伸为功效承诺',
  },
  {
    id: 'cta',
    scene: '行动提示',
    prefer: '给一个轻量、可执行的小建议',
    avoid: '催促式、制造焦虑的措辞',
  },
]
