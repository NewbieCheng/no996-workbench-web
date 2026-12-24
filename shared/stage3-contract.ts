/**
 * Stage 3 contract: five stable team templates, 29 role presets and their
 * workstation mapping for the No996 Workbench.
 *
 * This module is pure TypeScript with no runtime dependencies. It is imported
 * by the Host business service, the client and the static preset-bundle
 * generator, so every field here is part of a stable contract:
 *
 * - Template ids are stable kebab-case ids. The default template is
 *   `ecommerce-launch`.
 * - Role ids are stable kebab-case short ids, unique inside one template.
 * - Each role maps to one globally unique official preset id:
 *   `no996-<templateShort>-<roleId>` (lowercase letters, digits and hyphens).
 * - `workstation` is the stable 0..6 seat index matching the seven `poses`
 *   of the ported first-version island. Seat 0 is the lead (总指挥/负责人);
 *   a dedicated independent reviewer, when present, sits at seat 6.
 * - `layout.dependsOn[role]` lists upstream roles whose outputs `role`
 *   consumes. `role.handoffTo` is derived from the same edges (the roles that
 *   consume this role's output), so dependencies and handoffs can never drift.
 *   Forward edges are acyclic and every non-lead role reaches its lead.
 *   `layout.handoffEdges` carries display labels; `kind: 'return'` edges are
 *   explicit rejection paths (退回重核/返工) and never automatic loops.
 *
 * The templates only describe roles, allowed reference material/tools and
 * delivery contracts. They do not start models, grant tool permissions or
 * persist state. The official preset bundle is generated from this module by
 * `scripts/generate-team-presets.mjs`.
 */

export const STAGE3_TEMPLATE_VERSION = '1.0.0' as const
export const STAGE3_WORKSTATION_COUNT = 7
export const STAGE3_LEAD_WORKSTATION = 0
export const STAGE3_REVIEWER_WORKSTATION = 6
export const STAGE3_PRESET_PREFIX = 'no996'
/** High, stable starting order for generated official agent presets. */
export const STAGE3_PRESET_ORDER_BASE = 900

export const STAGE3_TEMPLATE_IDS = [
  'ecommerce-launch',
  'selfmedia-ops',
  'audience-insight',
  'brand-delivery',
  'content-review',
] as const
export type Stage3TemplateId = (typeof STAGE3_TEMPLATE_IDS)[number]

export const STAGE3_ROLE_ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
export const STAGE3_PRESET_ID_PATTERN = /^no996-[a-z0-9]+(?:-[a-z0-9]+)*$/
export const STAGE3_TEMPLATE_ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
export const STAGE3_SHORT_ID_PATTERN = /^[a-z][a-z0-9]*$/

export const STAGE3_HANDOFF_KINDS = ['deliver', 'review', 'report', 'return'] as const
export type Stage3HandoffKind = (typeof STAGE3_HANDOFF_KINDS)[number]

export interface Stage3Role {
  /** Stable kebab-case short role id, unique inside the template. */
  readonly id: string
  readonly name: string
  /** One-sentence responsibility. */
  readonly duty: string
  /** Longer working brief used in the persona prefix. */
  readonly brief: string
  /** Required inputs / authorized references. */
  readonly inputs: readonly string[]
  /** Deliverables the role must hand off. */
  readonly outputs: readonly string[]
  /** Authorized reference material and tools (capabilities, not auto-grants). */
  readonly tools: readonly string[]
  /** Acceptance checklist. */
  readonly acceptance: readonly string[]
  /** Direct manager id; following the chain always reaches the lead. */
  readonly managerId?: string
  /** Downstream roles that consume this role's output (derived from layout.dependsOn). */
  readonly handoffTo: readonly string[]
  /** Stable seat index 0..6 matching the seven first-version island poses. */
  readonly workstation: number
  /** Globally unique official agent preset id: `no996-<templateShort>-<roleId>`. */
  readonly presetId: string
  /** True for the single lead/汇总 role of the template. */
  readonly lead: boolean
  /** True only for an independent reviewer that never authors deliverables. */
  readonly reviewer: boolean
}

export interface Stage3HandoffEdge {
  readonly from: string
  readonly to: string
  readonly kind: Stage3HandoffKind
  readonly label: string
}

export interface Stage3TemplateLayout {
  readonly leadId: string
  /** role id -> upstream roles whose output the role consumes. */
  readonly dependsOn: Readonly<Record<string, readonly string[]>>
  /** Forward handoff edges (derived from dependsOn) plus explicit return edges. */
  readonly handoffEdges: readonly Stage3HandoffEdge[]
}

export interface Stage3TeamTemplate {
  readonly id: Stage3TemplateId
  /** Short lowercase alphanumeric prefix used in preset ids. */
  readonly shortId: string
  readonly name: string
  readonly tagline: string
  readonly description: string
  readonly version: typeof STAGE3_TEMPLATE_VERSION
  readonly aiCount: number
  readonly layout: Stage3TemplateLayout
  readonly roles: readonly Stage3Role[]
}

export interface Stage3PresetEntry {
  readonly templateId: Stage3TemplateId
  readonly templateName: string
  readonly templateShort: string
  readonly roleId: string
  readonly roleName: string
  readonly presetId: string
  readonly order: number
  readonly lead: boolean
  readonly reviewer: boolean
  readonly workstation: number
  /** Same-template non-lead presets the lead may dispatch through official subagent. */
  readonly allowedAgentPresets: readonly string[]
}

export interface Stage3ValidationError {
  readonly path: string
  readonly message: string
}

export interface Stage3ValidationResult {
  readonly ok: boolean
  /** Alias of `ok` for callers that prefer `valid`. */
  readonly valid: boolean
  readonly errors: readonly Stage3ValidationError[]
}

export const defaultTemplateId: Stage3TemplateId = 'ecommerce-launch'

/* -------------------------------------------------------------------------- */
/* Template seeds                                                             */
/* -------------------------------------------------------------------------- */

interface Stage3RoleSeed {
  readonly id: string
  readonly name: string
  readonly duty: string
  readonly brief: string
  readonly inputs: readonly string[]
  readonly outputs: readonly string[]
  readonly tools: readonly string[]
  readonly acceptance: readonly string[]
  readonly managerId?: string
  readonly workstation: number
  readonly lead: boolean
  readonly reviewer: boolean
}

interface Stage3ReturnEdgeSeed {
  readonly from: string
  readonly to: string
  readonly label: string
}

interface Stage3TemplateSeed {
  readonly id: Stage3TemplateId
  readonly shortId: string
  readonly name: string
  readonly tagline: string
  readonly description: string
  readonly aiCount: number
  readonly roles: readonly Stage3RoleSeed[]
  readonly dependsOn: Readonly<Record<string, readonly string[]>>
  readonly returnEdges?: readonly Stage3ReturnEdgeSeed[]
}

const ECOMMERCE_LAUNCH_SEED: Stage3TemplateSeed = {
  id: 'ecommerce-launch',
  shortId: 'ecommerce',
  name: '电商上新公司',
  tagline: '为新品一次备齐卖点、视觉与上新资料',
  description:
    '总指挥接单并汇总一份上新包：产品策划从产品中心与已授权规则确定卖点，视觉统筹确定视觉方向；卖点文案、详情编排、产品摄影、海报设计各交一项。缺图时保留「待配图」，不用样张冒充成品，最终由总指挥交老板复核。',
  aiCount: 7,
  roles: [
    {
      id: 'commander',
      name: '总指挥',
      duty: '承接老板目标，拆单派发给产品策划与视觉统筹，汇总引用、缺项与版本，形成一份可直接复核的上新包。',
      brief:
        '先复述目标、产品与已授权资料范围，明确本次上新做什么、不做什么；把任务拆给产品策划与视觉统筹并跟踪各岗位交付与版本；汇总为一份带引用、缺项和版本记录的上新包交老板复核。不得替其他岗位编造卖点、图片或回执；没有真实生图回执时保留「待配图」标记，不把样张写成成品；汇总本身不自动发布、不自动批准工具权限。',
      inputs: ['老板目标与上新范围', '各岗位交付与版本记录', '引用清单与缺项说明'],
      outputs: ['拆单与派工记录', '上新包汇总（含引用、缺项与版本）', '交老板复核的清单'],
      tools: ['官方团队共享任务板', '官方 subagent 岗位预设派发', '交付版本与引用汇总'],
      acceptance: [
        '上新包逐项标明来源岗位、引用与版本',
        '缺项如实列明，缺图标注「待配图」',
        '只汇总不伪造其他岗位交付，不自动发布',
      ],
      workstation: 0,
      lead: true,
      reviewer: false,
    },
    {
      id: 'product-planning',
      name: '产品策划',
      duty: '从产品中心与已授权规则提炼新品卖点、目标人群与证据，并明确禁用表达。',
      brief:
        '只使用产品中心与已授权规则中的事实，输出卖点清单（每条附证据或来源）、目标人群、差异化与禁用表达；不确定处标为待确认并说明需要补充的资料，不编造参数、功效或竞品数据。',
      inputs: ['老板目标与上新范围', '产品中心资料', '已授权规则与禁用词表'],
      outputs: ['卖点清单（含证据与来源）', '目标人群与使用场景', '禁用表达与待确认项'],
      tools: ['产品中心（只读）', '已授权规则与禁用词表', '团队共享任务板'],
      acceptance: [
        '每个卖点都有可追溯证据或明确标为假设',
        '不出现未授权的功效或绝对化表述',
        '待确认项与缺失资料单独列出',
      ],
      managerId: 'commander',
      workstation: 1,
      lead: false,
      reviewer: false,
    },
    {
      id: 'visual-direction',
      name: '视觉统筹',
      duty: '依据卖点方向与渠道规范确定整体视觉方向，拆分产品摄影与海报设计任务，并守住素材授权边界。',
      brief:
        '依据产品资料、渠道尺寸与已授权素材，给出视觉主题、配色、构图原则、输出规格和素材授权范围；分别向产品摄影、海报设计下达可执行要求，并同步给详情编排；不得声称已生成或已授权未确认的素材，缺图或待授权必须显式列出。',
      inputs: ['老板目标与渠道规格', '产品中心资料与卖点方向', '已授权素材与视觉规范'],
      outputs: ['视觉方向说明', '产品摄影与海报设计要求', '素材授权范围与缺图清单'],
      tools: ['已授权素材库（只读）', '视觉规范与渠道尺寸表', '团队共享任务板'],
      acceptance: [
        '视觉主题、配色、构图与输出规格可直接执行',
        '明确列出素材授权边界与缺图清单',
        '未验证或缺失素材不回执为已生成',
      ],
      managerId: 'commander',
      workstation: 2,
      lead: false,
      reviewer: false,
    },
    {
      id: 'copywriting',
      name: '卖点文案',
      duty: '把产品策划确认的卖点转成主标题、副标题、卖点短句与详情页文案，并保留证据引用。',
      brief:
        '严格使用产品策划交付并通过核实的卖点与禁用词表，输出主标题、副标题、卖点短句及分屏文案，逐条关联卖点证据；遇到无证据的卖点改为待确认或删除，不夸大、不编造功效，文案不代替图片或设计成品。',
      inputs: ['产品策划卖点清单与证据', '禁用表达', '渠道与字数要求'],
      outputs: ['主标题与副标题候选', '卖点短句', '分屏与详情页正文文案（含证据引用）'],
      tools: ['产品中心只读引用', '已授权禁用词表', '团队共享任务板与交付引用'],
      acceptance: [
        '每段文案可追溯到已核实卖点',
        '不含禁用表达或绝对化功效',
        '标题与正文可直接交给详情编排排版',
      ],
      managerId: 'product-planning',
      workstation: 3,
      lead: false,
      reviewer: false,
    },
    {
      id: 'detail-layout',
      name: '详情编排',
      duty: '把卖点、文案、视觉规范与产品图编排成详情页结构与最终排版，缺图处保留「待配图」标记。',
      brief:
        '可先交付详情页结构与分屏顺序，待卖点文案与图片到位后完成最终排版；逐屏标注所用文案、图片引用和版本；没有真实图片回执或附件时标注「待配图」并列出缺项，不得用占位样张冒充成品；只编排已授权资料，不改写事实或编造图片。',
      inputs: ['卖点清单与文案定稿', '视觉方向与分屏规范', '产品图/细节图引用或待配图说明'],
      outputs: ['详情页结构草稿', '详情页最终排版（含文案、图片引用与版本）', '缺图与待补资料清单'],
      tools: ['已授权文案与图片引用', '详情页编排模板', '团队共享任务板与交付引用'],
      acceptance: [
        '逐屏对应文案与图片引用，标明版本',
        '图片未到位时保留「待配图」且不交付假成品',
        '缺项与责任岗位清晰可查',
      ],
      managerId: 'product-planning',
      workstation: 4,
      lead: false,
      reviewer: false,
    },
    {
      id: 'product-photography',
      name: '产品摄影',
      duty: '按视觉统筹要求产出产品主图、细节图与场景图，或明确列出待配图缺口。',
      brief:
        '依据视觉方向和素材授权，通过当前空间官方图像工具（经授权时，如 codex_image_generate）产出所需图片；无可用工具或素材授权时输出待拍摄/待生成清单。只把带真实工具回执与附件的图片登记为已交付，缺附件或失败记为待配图，不把文字描述或样张当作图片。',
      inputs: ['视觉统筹拍摄/生图要求', '产品实物资料与授权素材', '图片尺寸与渠道规格'],
      outputs: ['产品主图与细节图（含真实回执与附件引用）', '场景图或待配图清单'],
      tools: ['当前空间官方图像工具（经授权时）', '已授权素材库（只读）', '团队共享任务板与交付引用'],
      acceptance: [
        '每张交付图都能对应真实工具回执与附件',
        '失败或有缺口时如实写「待配图」',
        '不把文字描述或样张当作已交付图片',
      ],
      managerId: 'visual-direction',
      workstation: 5,
      lead: false,
      reviewer: false,
    },
    {
      id: 'poster-design',
      name: '海报设计',
      duty: '按视觉方向和渠道尺寸产出上新海报，确保主标题、产品图与合规信息齐全。',
      brief:
        '基于视觉统筹确定的主题、配色、构图与尺寸制作海报；主标题和卖点只引用文案定稿或产品策划已确认内容；所用产品图必须有真实回执与附件，否则先交版式草图并标注「待配图」；核对禁用词与渠道合规信息后交付，不自动发布。',
      inputs: ['视觉方向与海报尺寸/构图要求', '已确认卖点与文案', '产品图（真实回执）或待配图说明'],
      outputs: ['海报成品或版式草图（含版本）', '所用素材与文案引用清单', '缺图与待确认项'],
      tools: ['当前空间官方图像工具（经授权时）', '已授权素材库（只读）', '视觉规范与禁用词表'],
      acceptance: [
        '海报尺寸、主标题、卖点与合规信息齐全',
        '无真实图片回执时标注「待配图」',
        '交付附带素材与文案来源引用',
      ],
      managerId: 'visual-direction',
      workstation: 6,
      lead: false,
      reviewer: false,
    },
  ],
  dependsOn: {
    commander: ['product-planning', 'visual-direction', 'copywriting', 'detail-layout', 'product-photography', 'poster-design'],
    'product-planning': [],
    'visual-direction': [],
    copywriting: ['product-planning'],
    'detail-layout': ['product-planning', 'visual-direction', 'copywriting', 'product-photography'],
    'product-photography': ['visual-direction'],
    'poster-design': ['visual-direction'],
  },
}

const SELFMEDIA_OPS_SEED: Stage3TemplateSeed = {
  id: 'selfmedia-ops',
  shortId: 'selfmedia',
  name: '自媒体运营组',
  tagline: '一个内容主编分派并汇总，三种内容并行产出',
  description:
    '轻量 1 → 3 → 1 汇总：一个内容主编同时负责分派和汇总，不再新增审核 AI；下设选题与标题、图文编辑、短视频脚本三个工位。输入人设、主题与平台，按需启动岗位，完整任务交付标题候选、图文稿与分镜稿，只交草稿，不自动发布。',
  aiCount: 4,
  roles: [
    {
      id: 'chief-editor',
      name: '内容主编',
      duty: '承接人设、主题与平台，分派选题与标题、图文编辑、短视频脚本按需产出，并汇总可直接审阅的内容包。',
      brief:
        '明确本次主题、平台、人设与要交付的内容类型；只启动完成当前目标所需的岗位（只要标题时只启动选题与标题）；汇总标题候选、图文稿与分镜稿，核对是否使用已授权资料并标明版本；不新增审核 AI、不自动发布、不虚构发布数据或效果。',
      inputs: ['人设档案与主题', '目标平台与内容类型', '三个工位的交付与版本'],
      outputs: ['分派记录与交付汇总', '标题候选/图文稿/分镜稿清单', '待确认项与发布前人工检查清单'],
      tools: ['官方团队共享任务板', '官方 subagent 岗位预设派发', '人设档案（只读）'],
      acceptance: [
        '只启动完成当前目标所需的工位',
        '汇总标明每项交付来源与版本',
        '不自动发布，不虚构效果数据',
      ],
      workstation: 0,
      lead: true,
      reviewer: false,
    },
    {
      id: 'topic-title',
      name: '选题与标题',
      duty: '结合人设、主题与平台产出选题方向与标题候选，并说明适配理由。',
      brief:
        '读取人设档案、主题与目标平台，产出可直接选用的标题候选（区分平台风格）、备选选题角度与适配理由；不堆砌与内容不符的夸张标题，不虚构热点或数据，未证实信息如实标注。',
      inputs: ['人设档案与主题', '目标平台与受众', '标题工具与平台字数规范'],
      outputs: ['标题候选列表（按平台分组）', '选题角度与适配说明', '需人工确认的敏感或夸大风险项'],
      tools: ['已授权人设档案（只读）', '标题工具与平台规范', '团队共享任务板'],
      acceptance: [
        '标题与主题、人设一致且不标题党失真',
        '每个标题注明适用平台与字数',
        '风险项与未证实信息如实标注',
      ],
      managerId: 'chief-editor',
      workstation: 1,
      lead: false,
      reviewer: false,
    },
    {
      id: 'article-editor',
      name: '图文编辑',
      duty: '按选定主题与人设产出适配目标平台的图文稿，包含正文、配图建议与发布要素。',
      brief:
        '从人设档案、已授权资料与标题候选中取材，写适配小红书、公众号等平台的图文稿；列出配图需求与来源，缺图标注待配；不自动发布、不搬运未授权内容、不虚构数据或用户反馈。',
      inputs: ['人设档案与主题', '标题候选或选定标题', '目标平台格式与已授权资料'],
      outputs: ['图文稿正文（含标题与标签）', '配图需求与来源清单', '待确认事实与发布前检查项'],
      tools: ['已授权资料与人设档案（只读）', '平台格式规范', '团队共享任务板'],
      acceptance: [
        '正文与选定标题、人设和平台格式一致',
        '引用资料标注来源，未授权内容不使用',
        '缺图或待核实信息明确标出',
      ],
      managerId: 'chief-editor',
      workstation: 2,
      lead: false,
      reviewer: false,
    },
    {
      id: 'shortvideo-script',
      name: '短视频脚本',
      duty: '产出适配目标平台的短视频分镜脚本，包括镜头、口播或字幕与时长节奏。',
      brief:
        '围绕主题与人设写分镜稿，逐镜标注画面、口播或字幕、时长与素材需求；缺素材或未授权画面标为待补，不虚构平台流量或承诺爆款，不把未拍摄素材写成已有素材；只交脚本，不自动发布。',
      inputs: ['人设档案与主题', '目标平台时长与风格', '已授权素材与选题角度'],
      outputs: ['分镜稿（镜头、画面、口播、字幕、时长）', '素材与拍摄需求清单', '待确认或待补项'],
      tools: ['已授权资料与人设档案（只读）', '平台时长规范', '团队共享任务板'],
      acceptance: [
        '分镜逐镜完整且总时长符合平台要求',
        '素材需求与未授权项明确区分',
        '不虚构效果、热点或已拍摄素材',
      ],
      managerId: 'chief-editor',
      workstation: 3,
      lead: false,
      reviewer: false,
    },
  ],
  dependsOn: {
    'chief-editor': ['topic-title', 'article-editor', 'shortvideo-script'],
    'topic-title': [],
    'article-editor': [],
    'shortvideo-script': [],
  },
}

const AUDIENCE_INSIGHT_SEED: Stage3TemplateSeed = {
  id: 'audience-insight',
  shortId: 'audience',
  name: '人群洞察与投放策划组',
  tagline: '用授权数据做洞察，再落成渠道与创意假设',
  description:
    '多对多 1 → 2 ⇄ 2 → 汇总：策略负责人拆单并汇总；人群研究、产品研究两名分析岗沉淀证据，渠道策划、创意验证两名应用岗交叉引用同一份分析结果，形成「人群 × 场景 × 卖点 × 文案」对照表。没有数据时只给假设与待验证项，不虚构调研、自动采集或投放；反向箭头只代表明确退回。',
  aiCount: 5,
  roles: [
    {
      id: 'strategy-lead',
      name: '策略负责人',
      duty: '拆解投放策划目标，分派两项分析与两项应用任务，汇总人群 × 场景 × 卖点 × 文案对照表并标注假设与待验证项。',
      brief:
        '先确认已授权数据范围、目标与缺失资料；向人群研究、产品研究分派分析任务，再把两份分析结果共享给渠道策划与创意验证引用，不复制四份资料；汇总对照表、证据引用、假设与待验证项。无数据时只输出假设，不虚构调研、自动采集或投放，不自动批准预算或工具权限。',
      inputs: ['业务目标与投放场景', '已授权脱敏数据范围', '两项分析与两项应用的交付'],
      outputs: ['分派与依赖记录', '人群 × 场景 × 卖点 × 文案对照表', '证据引用、假设与待验证项清单'],
      tools: ['官方团队共享任务板', '官方 subagent 岗位预设派发', '已授权数据目录（只读）'],
      acceptance: [
        '两份分析结果被两名应用岗共同引用而非重复整理',
        '对照表每格标出证据来源或「假设/待验证」',
        '不出现虚构调研、自动采集或自动投放',
      ],
      workstation: 0,
      lead: true,
      reviewer: false,
    },
    {
      id: 'audience-research',
      name: '人群研究',
      duty: '基于已授权脱敏数据提炼人群分群、场景、动机与障碍，并标注样本、证据与置信程度。',
      brief:
        '只使用已授权的脱敏反馈与数据，输出分群画像、核心场景、购买动机、障碍与可引用的证据；每条结论标注样本量或来源与置信程度；数据不足时明确写「假设，待验证」，不虚构样本、调研或自动采集，不还原个人身份信息。',
      inputs: ['业务目标与已授权脱敏反馈', '分析维度要求', '数据范围与缺失说明'],
      outputs: ['人群分群与场景说明', '动机与障碍及证据引用（含样本与置信度）', '假设与待验证清单'],
      tools: ['已授权脱敏数据（只读）', '团队共享任务板与交付引用', '证据标注模板'],
      acceptance: [
        '每条结论都能对应样本来源或明确标为假设',
        '不虚构调研样本或数据规模',
        '分群与场景可直接被应用岗引用',
      ],
      managerId: 'strategy-lead',
      workstation: 1,
      lead: false,
      reviewer: false,
    },
    {
      id: 'product-research',
      name: '产品研究',
      duty: '核对产品规格、卖点、限制条件与竞品差异，为应用岗提供可引用的事实依据。',
      brief:
        '依据产品中心与已授权资料核对规格、功效边界、使用限制、价格与渠道约束及差异点，逐条注明来源与更新时间；无法核实的内容标为待确认，不编造参数、功效或竞品数据。',
      inputs: ['产品中心资料', '已授权规则与限制条件', '业务目标'],
      outputs: ['产品规格与限制核对表', '可用卖点与禁用边界（含来源）', '竞品差异与待确认项'],
      tools: ['产品中心（只读）', '已授权规则与合规边界', '团队共享任务板与交付引用'],
      acceptance: [
        '规格与限制逐条可追溯来源',
        '不编造参数、功效或竞品数据',
        '为应用岗列出可直接引用的卖点与边界',
      ],
      managerId: 'strategy-lead',
      workstation: 2,
      lead: false,
      reviewer: false,
    },
    {
      id: 'channel-planning',
      name: '渠道策划',
      duty: '交叉引用人群研究与产品研究，为每类人群选择适配渠道、场景与触达节奏，形成可执行草案。',
      brief:
        '同时引用人群研究与产品研究结果（不重复复制资料），输出人群 × 渠道 × 场景匹配、内容形式与投放节奏草案；所有结论标注依据来自哪份分析；缺少数据或授权时写清假设与待验证项，不自动投放、不承诺效果。发现研究证据不足时向对应研究岗提出明确补充问题并退回重核。',
      inputs: ['人群研究分群与证据', '产品研究规格与卖点边界', '渠道规范与预算/授权范围'],
      outputs: ['人群 × 渠道 × 场景匹配表', '投放节奏与内容形式草案', '假设、待验证项与待补证据问题'],
      tools: ['两项研究交付引用（只读）', '已授权渠道规范', '团队共享任务板'],
      acceptance: [
        '每项渠道建议同时有客群证据与产品边界依据',
        '不虚构渠道数据或承诺投放效果',
        '证据不足处明确退回补证或标为假设',
      ],
      managerId: 'strategy-lead',
      workstation: 3,
      lead: false,
      reviewer: false,
    },
    {
      id: 'creative-validation',
      name: '创意验证',
      duty: '交叉引用两项研究，产出标题与卖点创意方向并设计小样本验证方案，标注待验证假设。',
      brief:
        '引用人群研究与产品研究结论，产出人群 × 场景 × 卖点 × 文案创意草案及对应的验证指标、样本与判定标准；数据不足时只提出假设与最小验证方案，不虚构测试结果、自动采集或投放；发现研究依据不足时向对应研究岗退回补证。',
      inputs: ['人群研究分群与证据', '产品研究卖点与限制边界', '目标渠道与验证资源约束'],
      outputs: ['创意方向与标题/卖点文案候选', '验证指标、样本与判定标准方案', '假设、风险与待验证项'],
      tools: ['两项研究交付引用（只读）', '已授权品牌与合规规范', '团队共享任务板'],
      acceptance: [
        '创意同时有客群洞察与产品边界支撑',
        '验证方案给出指标、样本与判定标准而非虚构结果',
        '证据不足处明确退回或标为待验证',
      ],
      managerId: 'strategy-lead',
      workstation: 4,
      lead: false,
      reviewer: false,
    },
  ],
  dependsOn: {
    'strategy-lead': ['audience-research', 'product-research', 'channel-planning', 'creative-validation'],
    'audience-research': [],
    'product-research': [],
    'channel-planning': ['audience-research', 'product-research'],
    'creative-validation': ['audience-research', 'product-research'],
  },
  returnEdges: [
    {
      from: 'channel-planning',
      to: 'audience-research',
      label: '分群或场景证据不足时明确退回补充样本与证据，不自动循环',
    },
    {
      from: 'channel-planning',
      to: 'product-research',
      label: '规格或限制依据不足时明确退回核对',
    },
    {
      from: 'creative-validation',
      to: 'audience-research',
      label: '人群依据不足时明确退回补充证据',
    },
    {
      from: 'creative-validation',
      to: 'product-research',
      label: '卖点或限制依据不足时明确退回核对',
    },
  ],
}

const BRAND_DELIVERY_SEED: Stage3TemplateSeed = {
  id: 'brand-delivery',
  shortId: 'brand',
  name: '品牌整案交付组',
  tagline: '内容与设计双线协同，独立审核后再交老板复核',
  description:
    '1 → 2 → 3 → 1 独立审核：总指挥接单；内容主管交付统一卖点、禁用词及证据，设计主管交付构图、尺寸及素材授权；文案岗、主视觉岗、详情页岗共享双线口径完成交付，详情页岗只维护一份共享任务。独立审核岗只读核对事实、品牌一致性、缺图与版本，通过后交老板复核；缺任一必需产物即不通过，退回只重跑责任岗位及受影响依赖。',
  aiCount: 7,
  roles: [
    {
      id: 'commander',
      name: '总指挥',
      duty: '承接品牌整案目标，分派内容与设计两条线，跟踪共享的详情页任务，并在独立审核通过后汇总交老板复核。',
      brief:
        '明确整案范围、交付物、渠道与授权素材；向内容主管和设计主管分派任务；确保详情页岗只维护一份详情任务并被两条线共享；独立审核岗通过前不得宣称交付完成；汇总终版、引用、版本与审核结论交老板复核。不越过审核、不自行修改他人原稿、不自动发布。',
      inputs: ['老板目标与整案范围', '两支线口径与交付', '独立审核结论与版本记录'],
      outputs: ['整案派工与共享任务记录', '审核通过后的终版汇总（含引用与版本）', '老板复核清单'],
      tools: ['官方团队共享任务板', '官方 subagent 岗位预设派发', '交付版本与引用汇总'],
      acceptance: [
        '详情页岗仅有一份共享任务',
        '仅在独立审核通过后提交老板复核',
        '汇总保留审核结论与各版本引用',
      ],
      workstation: 0,
      lead: true,
      reviewer: false,
    },
    {
      id: 'content-supervisor',
      name: '内容主管',
      duty: '交付统一卖点、禁用词及证据，向文案岗、主视觉岗与详情页岗下达内容口径并汇总内容线口径包。',
      brief:
        '基于产品与品牌授权资料，交付整案统一卖点、禁用词及证据清单；向文案岗、主视觉岗、详情页岗下达可执行内容口径，并与设计主管共享同一份详情页任务，不另建重复任务；不编造证据或越权制定设计规范；口径包交独立审核岗与总指挥。',
      inputs: ['老板目标与整案范围', '产品与品牌授权资料', '已授权禁用词与证据规范'],
      outputs: ['统一卖点、禁用词及证据清单', '内容口径与文案要求', '内容线口径包（交审核与总指挥）'],
      tools: ['产品中心与品牌资料（只读）', '已授权证据与禁用词表', '团队共享任务板'],
      acceptance: [
        '卖点与禁用词逐条附证据或来源',
        '内容口径同时可供文案岗、主视觉岗与详情页岗引用',
        '共享详情页任务不重复创建',
      ],
      managerId: 'commander',
      workstation: 1,
      lead: false,
      reviewer: false,
    },
    {
      id: 'design-supervisor',
      name: '设计主管',
      duty: '交付构图、尺寸及素材授权规范，向主视觉岗与详情页岗下达设计口径并汇总设计线口径包。',
      brief:
        '基于品牌规范与渠道要求，交付构图原则、尺寸规范、配色与字体、素材授权范围；向主视觉岗与详情页岗下达可执行设计要求；与内容主管共享同一份详情页任务，不另建重复任务；不虚构已授权素材或已生成图片；口径包交独立审核岗与总指挥。',
      inputs: ['老板目标与整案范围', '品牌视觉规范与渠道尺寸', '已授权素材清单与授权范围'],
      outputs: ['构图、尺寸、配色与字体规范', '设计口径与素材授权清单', '设计线口径包（交审核与总指挥）'],
      tools: ['已授权素材库（只读）', '品牌视觉规范与渠道尺寸表', '团队共享任务板'],
      acceptance: [
        '构图、尺寸与素材授权边界可执行且可查',
        '设计口径同时供主视觉岗与详情页岗引用',
        '与内容主管共享一份详情页任务',
      ],
      managerId: 'commander',
      workstation: 2,
      lead: false,
      reviewer: false,
    },
    {
      id: 'copywriter',
      name: '文案岗',
      duty: '按内容主管统一口径撰写海报、详情页与社媒文案，交付带证据引用的定稿。',
      brief:
        '严格依据内容主管的卖点、禁用词与证据撰写主标题、副标题、详情文案与社媒稿；逐条标注证据来源；不得使用未授权或未证实表述；发现口径缺口时向内容主管提出而不是自行编造。定稿交详情页岗组版并送独立审核岗核对。',
      inputs: ['内容主管统一卖点、禁用词与证据', '设计主管尺寸与版位约束（如需）', '渠道与字数要求'],
      outputs: ['海报、详情与社媒文案定稿（含证据引用）', '禁用词自检记录', '待确认口径问题'],
      tools: ['产品中心与品牌资料（只读）', '禁用词表与证据引用', '团队共享任务板'],
      acceptance: [
        '全部文案可在统一卖点与证据中找到依据',
        '不含禁用表达，版位与字数符合约束',
        '自检记录随定稿一并交付审核',
      ],
      managerId: 'content-supervisor',
      workstation: 3,
      lead: false,
      reviewer: false,
    },
    {
      id: 'detail-page',
      name: '详情页岗',
      duty: '共享同一份详情任务，把双线口径、文案定稿与主视觉组版成统一详情页。',
      brief:
        '只创建并维护一份详情页任务，同时引用内容主管卖点、禁用词与证据和设计主管构图、尺寸与素材授权，接收文案岗定稿与主视觉岗图片后完成组版；逐屏标注文案、图片引用与版本；缺图或缺文案标注待补并送独立审核，不用样张冒充成品。',
      inputs: ['内容主管卖点、禁用词与证据', '设计主管构图、尺寸与素材授权', '文案定稿与主视觉图片/回执'],
      outputs: ['详情页组版稿（逐屏含文案、图片引用与版本）', '共享详情任务进度与缺项', '自检清单'],
      tools: ['已授权文案与图片引用', '详情页组版模板与视觉规范', '团队共享任务板（单一共享任务）'],
      acceptance: [
        '仅维护一份共享详情任务，双线口径均被正确引用',
        '缺图或缺文案明确标注且不冒充成品',
        '逐屏引用与版本可对照审核',
      ],
      managerId: 'commander',
      workstation: 4,
      lead: false,
      reviewer: false,
    },
    {
      id: 'key-visual',
      name: '主视觉岗',
      duty: '按设计主管规范产出主视觉与海报图，确保构图、尺寸、品牌元素正确并附真实回执。',
      brief:
        '依据设计主管构图、尺寸、配色、字体与素材授权，结合内容主管卖点口径产出主视觉与海报图；使用当前空间官方图像工具（经授权时）只登记带真实回执与附件的成品，缺失或失败标为待配图；保留版本，交详情页岗组版并送独立审核岗。',
      inputs: ['设计主管构图、尺寸与素材授权', '内容主管卖点口径与标题文案', '品牌视觉规范'],
      outputs: ['主视觉与海报图（含真实回执、附件与版本）', '素材与文案引用清单', '缺图与待确认项'],
      tools: ['当前空间官方图像工具（经授权时）', '已授权素材库（只读）', '品牌视觉规范'],
      acceptance: [
        '成品附真实工具回执与附件，失败或缺失标待配图',
        '构图、尺寸、品牌元素符合设计主管规范',
        '每版可追溯到所用文案与素材',
      ],
      managerId: 'design-supervisor',
      workstation: 5,
      lead: false,
      reviewer: false,
    },
    {
      id: 'independent-reviewer',
      name: '独立审核岗',
      duty: '独立于作者只读核对事实、品牌一致性、缺图与版本，逐项给出通过或退回原因，通过后交老板复核。',
      brief:
        '只读核对内容主管与设计主管口径、文案岗、主视觉岗与详情页岗交付：逐项检查事实与证据、禁用词、品牌一致性、尺寸版式、缺图与版本；缺任一必需产物即不通过。输出逐项通过或明确退回原因与责任岗位，不自行修改任何原稿；退回只重跑责任岗位及受影响依赖，再审新版本。审核通过仅代表可交老板复核，不等于自动发布或批准工具权限。',
      inputs: ['内容主管与设计主管口径及授权', '文案岗、主视觉岗、详情页岗交付与版本', '缺项、证据与合规核对清单'],
      outputs: ['逐项审核结论（通过或退回及原因）', '退回责任岗位与受影响依赖清单', '审核通过后的整案交付包引用'],
      tools: ['全部交付只读引用与版本记录', '品牌与合规核对清单', '团队共享任务板'],
      acceptance: [
        '审核岗不是作者，不修改原稿',
        '缺任一必需产物判为不通过并写明原因',
        '退回只指向责任岗位与受影响依赖，通过后交老板复核而非自动发布',
      ],
      managerId: 'commander',
      workstation: 6,
      lead: false,
      reviewer: true,
    },
  ],
  dependsOn: {
    commander: ['independent-reviewer'],
    'content-supervisor': [],
    'design-supervisor': [],
    copywriter: ['content-supervisor'],
    'detail-page': ['content-supervisor', 'design-supervisor', 'copywriter', 'key-visual'],
    'key-visual': ['content-supervisor', 'design-supervisor'],
    'independent-reviewer': ['content-supervisor', 'design-supervisor', 'copywriter', 'detail-page', 'key-visual'],
  },
  returnEdges: [
    {
      from: 'independent-reviewer',
      to: 'content-supervisor',
      label: '卖点、证据或禁用词口径不通过时退回责任主管重新核定',
    },
    {
      from: 'independent-reviewer',
      to: 'design-supervisor',
      label: '构图、尺寸或素材授权规范不通过时退回责任主管重新核定',
    },
    {
      from: 'independent-reviewer',
      to: 'copywriter',
      label: '文案事实、禁用词或证据引用不通过时退回文案岗改稿',
    },
    {
      from: 'independent-reviewer',
      to: 'detail-page',
      label: '组版、缺图、版本或引用不通过时退回详情页岗重排',
    },
    {
      from: 'independent-reviewer',
      to: 'key-visual',
      label: '主视觉构图、尺寸、素材回执或版本不通过时退回主视觉岗重做',
    },
  ],
}

const CONTENT_REVIEW_SEED: Stage3TemplateSeed = {
  id: 'content-review',
  shortId: 'review',
  name: '社媒内容复盘组',
  tagline: '两份分析先汇合，再准备下一周公众号与朋友圈草稿',
  description:
    '1 → 2 → 1 汇合 → 2 分发准备：运营负责人拆单；数据分析岗提炼表现与证据，用户反馈岗归纳脱敏意见；选题编辑必须等两份分析汇合后合并冲突、确定可用主题；公众号编辑写长文草稿、朋友圈编辑排短帖草稿，由运营负责人汇总为排期与草稿。无输入时先列缺失资料，不虚构效果、不自动发布。',
  aiCount: 6,
  roles: [
    {
      id: 'ops-lead',
      name: '运营负责人',
      duty: '承接上周内容复盘目标，拆单给数据分析与用户反馈，待两份分析汇合后经选题编辑确定主题，再分派公众号与朋友圈草稿并汇总排期。',
      brief:
        '先核对已授权的内容反馈范围与周期；明确区分数据分析与用户反馈任务；两份分析必须汇合后才能进入选题与制作；汇总排期、两路草稿、证据引用与缺失资料；不自动发布、不虚构效果数据。无输入时先列缺失资料清单。',
      inputs: ['上周授权内容反馈与目标', '两份分析交付与证据', '选题结论、两路草稿与排期约束'],
      outputs: ['拆单与阶段门禁记录', '下一周排期与公众号/朋友圈草稿汇总', '缺失资料与待确认项清单'],
      tools: ['官方团队共享任务板', '官方 subagent 岗位预设派发', '已授权内容反馈（只读）'],
      acceptance: [
        '必须等两份分析汇合并经选题编辑确定主题后才进入制作',
        '汇总标明数据与反馈证据来源及草稿版本',
        '不自动发布、不虚构效果或缺失数据',
      ],
      workstation: 0,
      lead: true,
      reviewer: false,
    },
    {
      id: 'data-analyst',
      name: '数据分析岗',
      duty: '从上周已授权内容数据中提炼表现、趋势与证据，结论附指标口径和样本，不虚构效果。',
      brief:
        '只分析已授权且可核对的内容数据，输出表现摘要、关键指标、证据引用与口径（时间范围、样本量）；无法核实的指标标为缺失或待补，不编造数据、不把相关性写成因果、不自动采集。',
      inputs: ['上周已授权内容数据', '目标指标与统计口径', '缺失资料说明'],
      outputs: ['内容表现摘要（含指标、口径与样本）', '证据引用与数据缺口清单', '可复盘的初步结论与待验证项'],
      tools: ['已授权内容数据（只读）', '统计口径模板', '团队共享任务板'],
      acceptance: [
        '每个指标有口径、时间范围与样本量',
        '数据缺失如实标注，不虚构效果',
        '结论可被选题编辑与运营负责人引用核对',
      ],
      managerId: 'ops-lead',
      workstation: 1,
      lead: false,
      reviewer: false,
    },
    {
      id: 'user-feedback',
      name: '用户反馈岗',
      duty: '归纳已授权脱敏的用户意见、痛点与异议，标注来源样本和置信程度。',
      brief:
        '只使用已授权且脱敏的用户反馈，归纳高频意见、痛点、异议与改进建议，保留可引用的反馈编码与样本范围；不得还原或泄露个人身份信息，不虚构反馈或自动采集；样本不足时写假设与待验证。',
      inputs: ['已授权脱敏用户反馈', '分类维度与隐私边界', '周期与样本范围'],
      outputs: ['用户意见、痛点与异议归纳（含样本与证据引用）', '脱敏与隐私自检说明', '待验证假设与缺失反馈项'],
      tools: ['已授权脱敏反馈（只读）', '隐私脱敏检查清单', '团队共享任务板'],
      acceptance: [
        '不出现可识别个人身份的信息',
        '每条归纳标注样本范围与证据编码',
        '不虚构反馈或未经授权的数据',
      ],
      managerId: 'ops-lead',
      workstation: 2,
      lead: false,
      reviewer: false,
    },
    {
      id: 'topic-editor',
      name: '选题编辑',
      duty: '等两份分析汇合后合并冲突、去重并确定下一周可用主题，输出选题清单与依据。',
      brief:
        '必须同时收到数据分析岗与用户反馈岗两份交付后再工作；交叉核对表现数据与用户意见，明确列出冲突点及取舍依据，输出下一周可用主题、优先级与不可用或待补方向；不得跳过分析汇合直接定题，不虚构效果或用户反馈。',
      inputs: ['数据分析岗表现摘要与证据', '用户反馈岗脱敏归纳与证据', '下周目标与内容节奏约束'],
      outputs: ['冲突点与取舍说明', '下周可用主题清单（含优先级与依据）', '待补数据与不可用方向清单'],
      tools: ['两份分析交付引用（只读）', '已授权选题与排期规范', '团队共享任务板'],
      acceptance: [
        '仅在两份分析都到位后产出选题',
        '每个主题同时引用表现证据与用户意见或说明取舍',
        '冲突与待补项明确列出',
      ],
      managerId: 'ops-lead',
      workstation: 3,
      lead: false,
      reviewer: false,
    },
    {
      id: 'wechat-editor',
      name: '公众号编辑',
      duty: '按已确定主题与排期，准备适配公众号的长文草稿、标题与配图需求。',
      brief:
        '依据选题编辑确定的可用主题、证据与排期，撰写公众号长文草稿（含标题、结构、正文与配图需求），引用数据与用户意见时注明来源；只交草稿与发布前检查项，不自动发布、不虚构效果或素材。',
      inputs: ['选题编辑确定主题与依据', '公众号格式与排期要求', '已授权资料与证据引用'],
      outputs: ['公众号长文草稿（含标题与版本）', '配图与素材需求清单', '待确认事实与发布前检查项'],
      tools: ['已授权主题与证据引用', '公众号格式规范', '团队共享任务板'],
      acceptance: [
        '主题来自选题编辑结论且证据引用准确',
        '交稿为可审阅草稿并标注待确认项',
        '不自动发布、不虚构数据或素材',
      ],
      managerId: 'ops-lead',
      workstation: 4,
      lead: false,
      reviewer: false,
    },
    {
      id: 'moments-editor',
      name: '朋友圈编辑',
      duty: '按已确定主题与排期，准备适配朋友圈的短帖文案、配图需求与发布节奏建议。',
      brief:
        '依据选题编辑确定的主题、证据与排期，产出朋友圈短帖草稿（含文案、配图需求与建议发布节奏，分组仅作草案），引用证据时注明来源；只交草稿，不自动发布、不虚构效果或素材。',
      inputs: ['选题编辑确定主题与依据', '朋友圈短帖规范与排期', '已授权资料与证据引用'],
      outputs: ['朋友圈短帖草稿（含版本）', '配图与素材需求清单', '待确认项与发布前检查项'],
      tools: ['已授权主题与证据引用', '朋友圈短帖规范', '团队共享任务板'],
      acceptance: [
        '短帖与选题结论、排期一致',
        '交稿为草稿并标注待确认项',
        '不自动发布、不虚构效果或素材',
      ],
      managerId: 'ops-lead',
      workstation: 5,
      lead: false,
      reviewer: false,
    },
  ],
  dependsOn: {
    'ops-lead': ['data-analyst', 'user-feedback', 'topic-editor', 'wechat-editor', 'moments-editor'],
    'data-analyst': [],
    'user-feedback': [],
    'topic-editor': ['data-analyst', 'user-feedback'],
    'wechat-editor': ['topic-editor'],
    'moments-editor': ['topic-editor'],
  },
}

const STAGE3_TEMPLATE_SEEDS: readonly Stage3TemplateSeed[] = [
  ECOMMERCE_LAUNCH_SEED,
  SELFMEDIA_OPS_SEED,
  AUDIENCE_INSIGHT_SEED,
  BRAND_DELIVERY_SEED,
  CONTENT_REVIEW_SEED,
]

/* -------------------------------------------------------------------------- */
/* Materialization                                                            */
/* -------------------------------------------------------------------------- */

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value as object)) {
      deepFreeze((value as Record<string, unknown>)[key])
    }
    return Object.freeze(value)
  }
  return value
}

function forwardKind(toId: string, leadId: string, reviewerId: string | null): Stage3HandoffKind {
  if (reviewerId !== null && toId === reviewerId) return 'review'
  if (toId === leadId) return 'report'
  return 'deliver'
}

function forwardLabel(kind: Stage3HandoffKind, output: string): string {
  if (kind === 'review') return `送审「${output}」`
  if (kind === 'report') return `汇总回传「${output}」`
  return `交付「${output}」`
}

function materializeStage3Template(seed: Stage3TemplateSeed): Stage3TeamTemplate {
  const lead = seed.roles.find((role) => role.lead)
  const reviewer = seed.roles.find((role) => role.reviewer)
  if (!lead) throw new Error(`stage3 template ${seed.id} has no lead role`)
  const leadId = lead.id
  const reviewerId = reviewer ? reviewer.id : null

  // Derive handoffTo (upstream -> consumers) from dependsOn in stable role order.
  const handoffTo = new Map<string, string[]>()
  for (const role of seed.roles) handoffTo.set(role.id, [])
  for (const consumer of seed.roles) {
    for (const upstreamId of seed.dependsOn[consumer.id] ?? []) {
      const targets = handoffTo.get(upstreamId)
      if (!targets) throw new Error(`stage3 template ${seed.id}: unknown dependency ${consumer.id} -> ${upstreamId}`)
      if (!targets.includes(consumer.id)) targets.push(consumer.id)
    }
  }

  const roles: Stage3Role[] = seed.roles.map((role) => {
    const base = {
      id: role.id,
      name: role.name,
      duty: role.duty,
      brief: role.brief,
      inputs: [...role.inputs],
      outputs: [...role.outputs],
      tools: [...role.tools],
      acceptance: [...role.acceptance],
      handoffTo: [...(handoffTo.get(role.id) ?? [])],
      workstation: role.workstation,
      presetId: `${STAGE3_PRESET_PREFIX}-${seed.shortId}-${role.id}`,
      lead: role.lead,
      reviewer: role.reviewer,
    }
    return role.managerId !== undefined ? { ...base, managerId: role.managerId } : base
  })

  const dependsOn: Record<string, readonly string[]> = {}
  for (const role of seed.roles) {
    dependsOn[role.id] = [...(seed.dependsOn[role.id] ?? [])]
  }

  const handoffEdges: Stage3HandoffEdge[] = []
  for (const provider of seed.roles) {
    const primaryOutput = provider.outputs[0] ?? provider.duty
    for (const consumerId of handoffTo.get(provider.id) ?? []) {
      const kind = forwardKind(consumerId, leadId, reviewerId)
      handoffEdges.push({
        from: provider.id,
        to: consumerId,
        kind,
        label: forwardLabel(kind, primaryOutput),
      })
    }
  }
  for (const edge of seed.returnEdges ?? []) {
    handoffEdges.push({ from: edge.from, to: edge.to, kind: 'return', label: edge.label })
  }

  return {
    id: seed.id,
    shortId: seed.shortId,
    name: seed.name,
    tagline: seed.tagline,
    description: seed.description,
    version: STAGE3_TEMPLATE_VERSION,
    aiCount: seed.aiCount,
    layout: { leadId, dependsOn, handoffEdges },
    roles,
  }
}

export const STAGE3_TEAM_TEMPLATES: readonly Stage3TeamTemplate[] = deepFreeze(
  STAGE3_TEMPLATE_SEEDS.map(materializeStage3Template),
)

export function getStage3Template(id: string): Stage3TeamTemplate | undefined {
  if (typeof id !== 'string') return undefined
  return STAGE3_TEAM_TEMPLATES.find((template) => template.id === id)
}

export function stage3PresetOrder(flatIndex: number): number {
  return STAGE3_PRESET_ORDER_BASE + flatIndex
}

export const STAGE3_PRESET_ENTRIES: readonly Stage3PresetEntry[] = deepFreeze(
  (() => {
    const entries: Stage3PresetEntry[] = []
    let flatIndex = 0
    for (const template of STAGE3_TEAM_TEMPLATES) {
      const allowed = template.roles.filter((role) => !role.lead).map((role) => role.presetId)
      for (const role of template.roles) {
        entries.push({
          templateId: template.id,
          templateName: template.name,
          templateShort: template.shortId,
          roleId: role.id,
          roleName: role.name,
          presetId: role.presetId,
          order: stage3PresetOrder(flatIndex),
          lead: role.lead,
          reviewer: role.reviewer,
          workstation: role.workstation,
          allowedAgentPresets: role.lead ? [...allowed] : [],
        })
        flatIndex += 1
      }
    }
    return entries
  })(),
)

/* -------------------------------------------------------------------------- */
/* Pure validation                                                            */
/* -------------------------------------------------------------------------- */

export function validateStage3Template(input: unknown): Stage3ValidationResult {
  const errors: Stage3ValidationError[] = []
  const fail = (path: string, message: string): void => {
    errors.push({ path, message })
  }
  const done = (): Stage3ValidationResult => {
    const ok = errors.length === 0
    return { ok, valid: ok, errors }
  }
  const readString = (value: unknown, path: string): string | null => {
    if (!isNonEmptyString(value)) {
      fail(path, '必须是非空字符串')
      return null
    }
    return value
  }
  const readStringArray = (value: unknown, path: string, allowEmpty: boolean): string[] | null => {
    if (!Array.isArray(value)) {
      fail(path, '必须是字符串数组')
      return null
    }
    if (!allowEmpty && value.length === 0) {
      fail(path, '不能为空数组')
      return null
    }
    const out: string[] = []
    let valid = true
    value.forEach((item, index) => {
      if (!isNonEmptyString(item)) {
        fail(`${path}[${index}]`, '必须是非空字符串')
        valid = false
      } else {
        out.push(item)
      }
    })
    return valid ? out : null
  }

  if (!isRecord(input)) {
    fail('', '模板必须是对象')
    return done()
  }

  const id = typeof input.id === 'string' && STAGE3_TEMPLATE_ID_PATTERN.test(input.id) ? input.id : null
  if (id === null) fail('id', 'id 必须是 kebab-case 小写模板标识')
  const shortId = typeof input.shortId === 'string' && STAGE3_SHORT_ID_PATTERN.test(input.shortId) ? input.shortId : null
  if (shortId === null) fail('shortId', 'shortId 必须是纯小写字母数字短标识')
  readString(input.name, 'name')
  readString(input.tagline, 'tagline')
  readString(input.description, 'description')
  if (input.version !== STAGE3_TEMPLATE_VERSION) fail('version', `version 必须是 ${STAGE3_TEMPLATE_VERSION}`)

  const aiCount = input.aiCount
  if (typeof aiCount !== 'number' || !Number.isInteger(aiCount) || aiCount < 1 || aiCount > STAGE3_WORKSTATION_COUNT) {
    fail('aiCount', `aiCount 必须是 1..${STAGE3_WORKSTATION_COUNT} 的整数`)
  }

  if (!Array.isArray(input.roles) || input.roles.length === 0) {
    fail('roles', 'roles 必须是非空数组')
    return done()
  }
  const rawRoles = input.roles
  if (rawRoles.length > STAGE3_WORKSTATION_COUNT) {
    fail('roles', `roles 最多 ${STAGE3_WORKSTATION_COUNT} 个岗位（对应七个稳定工位）`)
  }
  if (typeof aiCount === 'number' && aiCount !== rawRoles.length) {
    fail('aiCount', `aiCount 必须等于 roles.length（${rawRoles.length}）`)
  }

  interface ParsedRole {
    path: string
    id: string
    handoffTo: string[]
    managerId: string | null
    workstation: number | null
    lead: boolean
    reviewer: boolean
  }
  const roles: ParsedRole[] = []
  const roleIds = new Set<string>()
  const presetIds = new Set<string>()
  const workstations = new Map<number, string>()

  rawRoles.forEach((raw, index) => {
    const path = `roles[${index}]`
    if (!isRecord(raw)) {
      fail(path, '岗位必须是对象')
      return
    }
    let roleId: string | null = null
    if (typeof raw.id !== 'string' || !STAGE3_ROLE_ID_PATTERN.test(raw.id)) {
      fail(`${path}.id`, 'id 必须是 kebab-case 小写短标识')
    } else if (roleIds.has(raw.id)) {
      fail(`${path}.id`, `岗位 id 重复：${raw.id}`)
    } else {
      roleId = raw.id
      roleIds.add(raw.id)
    }
    readString(raw.name, `${path}.name`)
    readString(raw.duty, `${path}.duty`)
    if ('brief' in raw) readString(raw.brief, `${path}.brief`)
    else fail(`${path}.brief`, '缺少岗位工作说明 brief')
    readStringArray(raw.inputs, `${path}.inputs`, false)
    readStringArray(raw.outputs, `${path}.outputs`, false)
    readStringArray(raw.tools, `${path}.tools`, false)
    readStringArray(raw.acceptance, `${path}.acceptance`, false)

    const handoffTo = readStringArray(raw.handoffTo, `${path}.handoffTo`, true) ?? []
    if (handoffTo.length !== new Set(handoffTo).size) fail(`${path}.handoffTo`, 'handoffTo 不能包含重复岗位')

    let managerId: string | null = null
    if (raw.managerId !== undefined) {
      if (isNonEmptyString(raw.managerId)) managerId = raw.managerId
      else fail(`${path}.managerId`, 'managerId 提供时必须是非空字符串')
    }

    let workstation: number | null = null
    if (typeof raw.workstation !== 'number' || !Number.isInteger(raw.workstation) || raw.workstation < 0 || raw.workstation >= STAGE3_WORKSTATION_COUNT) {
      fail(`${path}.workstation`, `workstation 必须是 0..${STAGE3_WORKSTATION_COUNT - 1} 的整数`)
    } else {
      workstation = raw.workstation
      const existing = workstations.get(workstation)
      if (existing !== undefined) fail(`${path}.workstation`, `工位 ${workstation} 已被岗位 ${existing} 占用`)
      else workstations.set(workstation, roleId ?? `roles[${index}]`)
    }

    const lead = raw.lead
    if (typeof lead !== 'boolean') fail(`${path}.lead`, 'lead 必须是布尔值')
    const reviewer = raw.reviewer
    if (typeof reviewer !== 'boolean') fail(`${path}.reviewer`, 'reviewer 必须是布尔值')

    const expectedPresetId = shortId !== null && roleId !== null ? `${STAGE3_PRESET_PREFIX}-${shortId}-${roleId}` : null
    if (typeof raw.presetId !== 'string' || !STAGE3_PRESET_ID_PATTERN.test(raw.presetId)) {
      fail(`${path}.presetId`, 'presetId 必须是 no996-<templateShort>-<roleId> 形式的小写数字连字符标识')
    } else if (expectedPresetId !== null && raw.presetId !== expectedPresetId) {
      fail(`${path}.presetId`, `presetId 必须是 ${expectedPresetId}`)
    } else if (presetIds.has(raw.presetId)) {
      fail(`${path}.presetId`, `presetId 重复：${raw.presetId}`)
    } else {
      presetIds.add(raw.presetId)
    }

    if (roleId !== null) {
      roles.push({
        path,
        id: roleId,
        handoffTo,
        managerId,
        workstation,
        lead: lead === true,
        reviewer: reviewer === true,
      })
    }
  })

  if (roles.length !== rawRoles.length) {
    // Structural errors above already explain invalid/duplicate role entries; skip cross-reference noise.
    validateLayoutAgainstRoles(input, roles, errors)
    return done()
  }

  const leadRoles = roles.filter((role) => role.lead)
  if (leadRoles.length !== 1) {
    fail('roles', `必须有且仅有一个 lead 岗位（当前 ${leadRoles.length} 个）`)
  }
  const leadRole = leadRoles.length === 1 ? leadRoles[0] : undefined
  if (leadRole) {
    if (leadRole.workstation !== STAGE3_LEAD_WORKSTATION) {
      fail(`${leadRole.path}.workstation`, `总指挥工位必须为 ${STAGE3_LEAD_WORKSTATION}`)
    }
    if (leadRole.managerId !== null) fail(`${leadRole.path}.managerId`, '总指挥不应设置 managerId')
  }

  const reviewerRoles = roles.filter((role) => role.reviewer)
  if (reviewerRoles.length > 1) fail('roles', `独立审核岗最多一个（当前 ${reviewerRoles.length} 个）`)
  const reviewerRole = reviewerRoles.length === 1 ? reviewerRoles[0] : undefined
  if (reviewerRole) {
    if (leadRole && reviewerRole.id === leadRole.id) {
      fail(`${reviewerRole.path}.reviewer`, '审核岗不能同时是总指挥')
    }
    if (reviewerRole.workstation !== STAGE3_REVIEWER_WORKSTATION) {
      fail(`${reviewerRole.path}.workstation`, `独立审核岗工位必须为 ${STAGE3_REVIEWER_WORKSTATION}`)
    }
    if (leadRole && (reviewerRole.handoffTo.length !== 1 || reviewerRole.handoffTo[0] !== leadRole.id)) {
      fail(`${reviewerRole.path}.handoffTo`, '独立审核岗只能向总指挥交接审核结论')
    }
    if (leadRole && reviewerRole.managerId !== null && reviewerRole.managerId !== leadRole.id) {
      fail(`${reviewerRole.path}.managerId`, '独立审核岗只能直接向总指挥负责')
    }
  }

  // managerId chains must be acyclic and end at the lead.
  for (const role of roles) {
    if (role.managerId === null) continue
    const seen = new Set<string>([role.id])
    let cursor: string | null = role.managerId
    let reachedLead = false
    while (cursor !== null) {
      if (!roleIds.has(cursor)) {
        fail(`${role.path}.managerId`, `managerId 引用了未知岗位：${cursor}`)
        break
      }
      if (seen.has(cursor)) {
        fail(`${role.path}.managerId`, 'managerId 链路存在循环')
        break
      }
      if (leadRole && cursor === leadRole.id) {
        reachedLead = true
        break
      }
      seen.add(cursor)
      const nextRole = roles.find((candidate) => candidate.id === cursor)
      cursor = nextRole?.managerId ?? null
    }
    if (!reachedLead && leadRole && !errors.some((error) => error.path === `${role.path}.managerId`)) {
      fail(`${role.path}.managerId`, 'managerId 链路必须最终到达总指挥')
    }
  }

  validateLayoutAgainstRoles(input, roles, errors)

  // Independent reviewer must not be an author/upstream dependency of anyone.
  if (reviewerRole && isRecord(input.layout) && isRecord(input.layout.dependsOn)) {
    const dependsOn = input.layout.dependsOn
    for (const role of roles) {
      if (role.lead) continue
      const ups = dependsOn[role.id]
      if (Array.isArray(ups) && ups.includes(reviewerRole.id)) {
        fail(`layout.dependsOn.${role.id}`, `非总指挥岗位不能依赖独立审核岗 ${reviewerRole.id} 的产物（审核岗只读）`)
      }
    }
  }

  return done()
}

interface ParsedRoleForLayout {
  path: string
  id: string
  handoffTo: string[]
  managerId: string | null
  workstation: number | null
  lead: boolean
  reviewer: boolean
}

function validateLayoutAgainstRoles(input: Record<string, unknown>, roles: ParsedRoleForLayout[], errors: Stage3ValidationError[]): void {
  const fail = (path: string, message: string): void => {
    errors.push({ path, message })
  }
  const roleById = new Map(roles.map((role) => [role.id, role]))
  const leadRole = roles.find((role) => role.lead)
  const reviewerRole = roles.find((role) => role.reviewer)
  const layout = input.layout
  if (!isRecord(layout)) {
    fail('layout', 'layout 必须是对象')
    return
  }
  if (leadRole && layout.leadId !== leadRole.id) {
    fail('layout.leadId', `layout.leadId 必须是 lead 岗位 ${leadRole.id}`)
  }
  if (!isRecord(layout.dependsOn)) {
    fail('layout.dependsOn', 'dependsOn 必须是按岗位 id 索引的对象')
    return
  }
  const dependsOnRaw = layout.dependsOn
  for (const key of Object.keys(dependsOnRaw)) {
    if (!roleById.has(key)) fail(`layout.dependsOn.${key}`, `dependsOn 引用了未知岗位：${key}`)
  }

  const declared = new Map<string, string[]>()
  for (const role of roles) {
    const path = `layout.dependsOn.${role.id}`
    const value = dependsOnRaw[role.id]
    if (value === undefined) {
      fail(path, '缺少该岗位的依赖列表（无上游时写空数组）')
      declared.set(role.id, [])
      continue
    }
    if (!Array.isArray(value)) {
      fail(path, '依赖列表必须是字符串数组')
      declared.set(role.id, [])
      continue
    }
    const upstream: string[] = []
    let valid = true
    value.forEach((item, index) => {
      if (!isNonEmptyString(item)) {
        fail(`${path}[${index}]`, '必须是岗位 id 非空字符串')
        valid = false
        return
      }
      if (!roleById.has(item)) {
        fail(`${path}[${index}]`, `悬空依赖：未知岗位 ${item}`)
        valid = false
        return
      }
      if (item === role.id) {
        fail(`${path}[${index}]`, '岗位不能依赖自身')
        valid = false
        return
      }
      if (leadRole && item === leadRole.id) {
        fail(`${path}[${index}]`, `总指挥 ${leadRole.id} 是汇总终点，其他岗位不能依赖总指挥`)
        valid = false
        return
      }
      if (upstream.includes(item)) {
        fail(`${path}[${index}]`, `重复依赖：${item}`)
        valid = false
        return
      }
      upstream.push(item)
    })
    declared.set(role.id, valid ? upstream : [])
  }

  // Cycle detection over declared dependency edges.
  const color = new Map<string, 0 | 1 | 2>()
  for (const role of roles) color.set(role.id, 0)
  let hasCycle = false
  const visit = (roleId: string): void => {
    color.set(roleId, 1)
    for (const upstream of declared.get(roleId) ?? []) {
      const state = color.get(upstream) ?? 0
      if (state === 1) {
        hasCycle = true
        fail(`layout.dependsOn.${roleId}`, `依赖存在循环：${roleId} -> ${upstream}`)
      } else if (state === 0) {
        visit(upstream)
      }
    }
    color.set(roleId, 2)
  }
  for (const role of roles) if (color.get(role.id) === 0) visit(role.id)

  // Derive forward handoff map (upstream -> consumer) from dependsOn.
  const derivedHandoff = new Map<string, string[]>()
  for (const role of roles) derivedHandoff.set(role.id, [])
  for (const consumer of roles) {
    for (const upstream of declared.get(consumer.id) ?? []) {
      derivedHandoff.get(upstream)?.push(consumer.id)
    }
  }
  // role.handoffTo must mirror dependsOn, every non-lead reaches the lead, no isolated role.
  for (const role of roles) {
    const expected = derivedHandoff.get(role.id) ?? []
    const actual = role.handoffTo
    const unknown = actual.filter((target) => !roleById.has(target))
    for (const target of unknown) fail(`${role.path}.handoffTo`, `handoffTo 引用了未知岗位：${target}`)
    const expectedSet = new Set(expected)
    const actualKnownSet = new Set(actual.filter((target) => roleById.has(target)))
    const missing = expected.filter((target) => !actualKnownSet.has(target))
    const extra = [...actualKnownSet].filter((target) => !expectedSet.has(target))
    if (missing.length > 0 || extra.length > 0) {
      fail(
        `${role.path}.handoffTo`,
        `handoffTo 必须与 layout.dependsOn 一致：期望 [${expected.join(', ')}]，实际 [${[...actualKnownSet].join(', ')}]`,
      )
    }
    if (role.lead) {
      if (actual.length > 0) fail(`${role.path}.handoffTo`, '总指挥是汇总终点，handoffTo 必须为空数组')
    } else {
      const reachable = canReachLead(role.id, derivedHandoff, leadRole?.id ?? null)
      if (!reachable && leadRole) {
        fail(`${role.path}.handoffTo`, `岗位交付必须沿 handoffTo 链最终到达总指挥 ${leadRole.id}`)
      }
      if ((derivedHandoff.get(role.id) ?? []).length === 0) {
        fail(`layout.dependsOn.${role.id}`, '岗位没有任何下游消费者或汇总方（孤立岗位）')
      }
    }
  }

  // Explicit handoffEdges: forward kinds must match dependsOn; returns are explicit and acyclic-only by contract.
  const expectedEdges = new Map<string, Stage3HandoffKind>()
  for (const provider of roles) {
    for (const consumerId of derivedHandoff.get(provider.id) ?? []) {
      const kind: Stage3HandoffKind = reviewerRole && consumerId === reviewerRole.id ? 'review' : leadRole && consumerId === leadRole.id ? 'report' : 'deliver'
      expectedEdges.set(`${provider.id}->${consumerId}`, kind)
    }
  }
  const seenForward = new Set<string>()
  const seenReturn = new Set<string>()
  if (!Array.isArray(layout.handoffEdges)) {
    fail('layout.handoffEdges', 'handoffEdges 必须是数组')
    return
  }
  layout.handoffEdges.forEach((rawEdge, index) => {
    const path = `layout.handoffEdges[${index}]`
    if (!isRecord(rawEdge)) {
      fail(path, '交接边必须是对象')
      return
    }
    const from = rawEdge.from
    const to = rawEdge.to
    const kind = rawEdge.kind
    const label = rawEdge.label
    if (typeof from !== 'string' || !roleById.has(from)) fail(`${path}.from`, `交接边 from 不是本模板岗位：${String(from)}`)
    if (typeof to !== 'string' || !roleById.has(to)) fail(`${path}.to`, `交接边 to 不是本模板岗位：${String(to)}`)
    if (typeof label !== 'string' || label.trim().length === 0) fail(`${path}.label`, '交接边 label 必须是非空字符串')
    if (typeof kind !== 'string' || !(STAGE3_HANDOFF_KINDS as readonly string[]).includes(kind)) {
      fail(`${path}.kind`, `kind 必须是 ${STAGE3_HANDOFF_KINDS.join('/')} 之一`)
      return
    }
    if (from === to) {
      fail(path, '交接边不能指向自身')
      return
    }
    if (typeof from !== 'string' || typeof to !== 'string' || !roleById.has(from) || !roleById.has(to)) return
    const key = `${from}->${to}`
    if (kind === 'return') {
      if (expectedEdges.has(key)) fail(path, `return 边 ${key} 与正向交付边重复`)
      if (seenReturn.has(key)) fail(path, `return 边重复：${key}`)
      seenReturn.add(key)
      return
    }
    const expectedKind = expectedEdges.get(key)
    if (!expectedKind) {
      fail(path, `正向交接边 ${key} 不在 layout.dependsOn 的派生关系中`)
      return
    }
    if (kind !== expectedKind) {
      fail(`${path}.kind`, `交接边 ${key} 的 kind 应为 ${expectedKind}，实际为 ${kind}`)
    }
    if (seenForward.has(key)) fail(path, `正向交接边重复：${key}`)
    seenForward.add(key)
  })
  for (const [key, kind] of expectedEdges) {
    if (!seenForward.has(key)) fail('layout.handoffEdges', `缺少正向交接边 ${key}（kind 应为 ${kind}）`)
  }
}

function canReachLead(startId: string, handoff: Map<string, string[]>, leadId: string | null): boolean {
  if (leadId === null) return false
  const seen = new Set<string>()
  const stack: string[] = [...(handoff.get(startId) ?? [])]
  while (stack.length > 0) {
    const id = stack.pop() as string
    if (id === leadId) return true
    if (seen.has(id)) continue
    seen.add(id)
    for (const next of handoff.get(id) ?? []) stack.push(next)
  }
  return false
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}
