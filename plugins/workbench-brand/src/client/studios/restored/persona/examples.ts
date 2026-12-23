/**
 * 建立人设页的示例草稿、开场提示与内置种子人设卡。
 * 示例与种子仅作初始展示/主动选用数据，不冒充正式档案或 AI 结果。
 */
import type { ModuleValues, PackagingId, PersonaDraft, PersonaMode, PersonaPhase, PersonaProfile, PersonaSeedCard, PositioningId } from './types.ts'
import { emptyDraft, emptyModuleValues, normalizePersonaDraft } from './draft.ts'

export const EXAMPLE_DRAFT: Partial<PersonaProfile> = {
  industry: '内容营销',
  role: '内容运营顾问',
  primaryBusiness: '为小团队提供选题梳理与内容流程咨询',
  targetClients: '刚开始做短视频的小微企业主',
  clientPainPoints: '选题乱、表达口径不统一',
  desiredImage: '专业、亲切，不夸大结果',
  additionalInfo: '曾协助团队整理选题流程，日常分享内容策划方法。',
  publicName: '示例名称（占位）',
  occupation: '内容营销领域的内容运营顾问，从业 5 年',
  audiences: '刚开始做短视频的小微企业主',
  products: '选题梳理与内容流程咨询',
  delivery: '按周期沟通并交付选题表与内容流程建议；不承诺播放量。',
}

export const PERSONA_EXAMPLE_INTRO = '我是林峰博士，大健康研究院院长，也有自己的生产工厂。我们帮大健康品牌方和渠道商从零开始做产品，提供研发、生产、供应链和产品策划一体化服务。'

/** Fixed baseline timestamp keeps SSR and client card dates deterministic. */
export const PERSONA_SEED_UPDATED_AT = Date.UTC(2026, 0, 1, 9, 0, 0)
export const PERSONA_OPENING_TITLE = '当前正在建立人设'
export const PERSONA_OPENING_CONTENT = '当前正在建立人设'
export const PERSONA_OPENING_SOURCE = '助手开场提示'

export function makeSeedDraft(input: {
  readonly id: string
  readonly profile: Partial<PersonaProfile>
  readonly modules?: Partial<ModuleValues>
  readonly mode?: PersonaMode
  readonly phase?: PersonaPhase
  readonly selectedPositioning?: PositioningId | ''
  readonly selectedPackaging?: PackagingId | ''
}): PersonaDraft {
  const base = emptyModuleValues()
  return normalizePersonaDraft({
    cardId: input.id,
    profile: { ...emptyDraft(), ...input.profile },
    modules: input.modules ? { ...base, ...input.modules } : base,
    mode: input.mode ?? 'simple',
    phase: input.phase ?? 'questionnaire',
    selectedPositioning: input.selectedPositioning ?? '',
    selectedPackaging: input.selectedPackaging ?? '',
  })
}

export const PERSONA_SEED_CARDS: readonly PersonaSeedCard[] = [
  {
    id: 'default-content',
    name: '内容表达默认人设',
    versionLabel: '默认',
    tagline: '把专业经验写成清楚、可信、可持续的内容口径',
    styleTags: ['专业克制', '不夸大结果', '具体可验证'],
    isDefault: true,
    updatedAt: PERSONA_SEED_UPDATED_AT,
    draft: makeSeedDraft({
      id: 'default-content',
      mode: 'advanced',
      phase: 'profile',
      selectedPositioning: 'A',
      selectedPackaging: 'professional',
      profile: {
        publicName: '内容表达默认人设',
        industry: '内容创作与营销',
        role: '内容表达顾问',
        occupation: '内容创作与营销领域的内容表达顾问，协助个人与小团队建立稳定表达口径',
        primaryBusiness: '梳理账号定位、选题框架与表达边界，交付可复用的内容规范',
        targetClients: '刚开始持续输出的小微企业主与独立创作者',
        audiences: '刚开始持续输出的小微企业主与独立创作者',
        clientPainPoints: '选题分散、口径前后不一致、容易写成夸张营销话术',
        clientSituations: '准备开新账号或复盘旧内容时，不确定该用什么身份和语气',
        desiredImage: '专业、克制、具体，不承诺结果',
        products: '定位说明、选题框架与表达红线清单',
        delivery: '按周期沟通并交付文字规范；不承诺播放量、涨粉或成交结果。',
        platforms: '公众号、小红书、视频号',
        keyword1: '克制',
        keyword2: '具体',
        keyword3: '可复用',
        contentThemes: '选题方法、表达口径、案例复盘与资料来源说明',
        personaRedlines: '不虚构资历与案例，不冒充行业权威',
        contentRedlines: '不使用绝对化功效承诺，不搬运未核实资料',
        styleRedlines: '不说教、不贩卖焦虑、不堆砌形容词',
        paidStatus: 'yes',
        accountGoals: ['influence', 'consult'],
      },
      modules: {
        advantages: {
          '真实优势': '长期整理内容流程，能把零散经验收敛为可复用表达规范',
          '可放大的竞争力': '用真实案例与资料来源支撑观点，少用口号',
        },
        audience: {
          '核心客户': '刚开始持续输出的小微企业主与独立创作者',
          '典型场景': '开新账号或统一多个平台的表达口径',
          '三大痛点': '选题乱、语气飘、承诺过度',
          '当前替代方案及其不足': '模仿同行爆款，难以形成自己的身份边界',
          '购买动机': '希望内容稳定、可信、可长期坚持',
        },
        positioning: {
          '基础身份': '内容表达顾问',
          '核心优势': '把专业经验转成可复用表达规范',
          '精准用户': '小微企业主与独立创作者',
          '核心需求': '稳定且可信的内容口径',
          '细分赛道': '内容创作与营销',
          '差异化价值': '克制、具体、可核查',
          '可信背书': '公开的选题流程与案例复盘',
          '产品承接': '定位说明与表达红线清单',
          '一句话专业定位': '帮小团队把真实本事讲清楚、讲稳定',
          '三个人格标签': '专业、克制、具体',
          '一句记忆点表达': '不夸大结果，只交付可复用的表达口径',
        },
        packaging: {
          '账号昵称建议': '内容表达默认人设',
          '账号简介': '整理账号定位、选题框架与表达边界，输出克制可信的内容规范。',
          '置顶内容主题': '如何建立不夸大的表达口径',
        },
        redlines: {
          '人设红线': '不虚构资历与案例，不冒充行业权威',
          '内容红线': '不承诺播放量或成交结果，不搬运未核实资料',
          '风格红线': '不说教、不贩卖焦虑',
        },
      },
    }),
  },
  {
    id: 'default-advisor',
    name: '专业顾问默认人设',
    versionLabel: '默认',
    tagline: '面向中小团队的专业咨询身份与清晰交付边界',
    styleTags: ['证据优先', '边界清晰', '结构化交付'],
    isDefault: true,
    updatedAt: PERSONA_SEED_UPDATED_AT,
    draft: makeSeedDraft({
      id: 'default-advisor',
      mode: 'advanced',
      phase: 'profile',
      selectedPositioning: 'A',
      selectedPackaging: 'professional',
      profile: {
        publicName: '专业顾问默认人设',
        industry: '专业服务与咨询',
        role: '业务咨询顾问',
        occupation: '专业服务与咨询领域的业务咨询顾问，关注流程梳理与可落地交付',
        primaryBusiness: '为中小团队梳理业务流程、决策依据与交付边界，输出结构化建议',
        targetClients: '需要理清流程与职责的中小团队负责人',
        audiences: '需要理清流程与职责的中小团队负责人',
        clientPainPoints: '目标多而散、职责重叠、缺少可核查的交付标准',
        clientSituations: '团队扩张或项目交付出现返工时',
        desiredImage: '严谨、务实、边界清晰',
        products: '流程诊断、交付清单与复盘建议',
        delivery: '按阶段提交诊断文档与行动清单；不代替客户作经营决策，不提供法律、医疗等专业意见。',
        keyword1: '严谨',
        keyword2: '务实',
        keyword3: '有边界',
        contentThemes: '流程梳理方法、交付验收标准与复盘记录',
        personaRedlines: '不宣称具备未持有的资质，不代替客户作经营决策',
        contentRedlines: '不公开客户敏感信息，不给出绝对化收益承诺',
        styleRedlines: '不居高临下、不制造紧迫感',
        paidStatus: 'yes',
        accountGoals: ['consult', 'service'],
      },
      modules: {
        advantages: {
          '真实优势': '能把模糊需求拆成可确认的阶段目标与验收清单',
          '可放大的竞争力': '每条建议都标明依据与适用边界',
        },
        audience: {
          '核心客户': '中小团队负责人与项目负责人',
          '典型场景': '扩张期职责重构、交付返工复盘',
          '三大痛点': '职责重叠、标准不清、复盘无依据',
          '当前替代方案及其不足': '临时开会协调，结论难沉淀',
          '购买动机': '减少反复沟通，获得可执行的交付框架',
        },
        positioning: {
          '基础身份': '业务咨询顾问',
          '核心优势': '把模糊需求拆成可验收的阶段产出',
          '精准用户': '中小团队负责人',
          '核心需求': '清晰的流程与交付标准',
          '细分赛道': '专业服务与咨询',
          '差异化价值': '证据优先、边界明确',
          '可信背书': '阶段文档与复盘记录',
          '产品承接': '流程诊断与交付清单',
          '一句话专业定位': '帮中小团队把协作流程说清、把交付边界定稳',
          '三个人格标签': '严谨、务实、有边界',
          '一句记忆点表达': '先确认边界，再谈方案',
        },
        packaging: {
          '账号昵称建议': '专业顾问默认人设',
          '账号简介': '梳理团队流程、决策依据与交付边界，输出结构化建议。',
          '置顶内容主题': '一份可执行的交付边界清单',
        },
        redlines: {
          '人设红线': '不虚构资质与成功案例',
          '内容红线': '不披露客户敏感信息，不承诺绝对化收益',
          '风格红线': '不说教、不制造紧迫感',
        },
      },
    }),
  },
  {
    id: 'preview-simple',
    name: '轻量表达预览',
    versionLabel: '简易版',
    tagline: '三问起步，快速搭出一句可读的身份介绍',
    styleTags: ['轻量', '亲和', '一句话定位'],
    isDefault: false,
    updatedAt: PERSONA_SEED_UPDATED_AT,
    draft: makeSeedDraft({
      id: 'preview-simple',
      mode: 'simple',
      phase: 'questionnaire',
      profile: {
        publicName: '轻量表达预览',
        industry: '教育培训',
        role: '学习方法陪跑者',
        primaryBusiness: '帮职场新人整理学习与复盘节奏',
        targetClients: '刚入职、想建立稳定学习习惯的职场新人',
        clientPainPoints: '资料收藏很多，却很少真正用起来',
        desiredImage: '亲和、实用、不说教',
      },
      modules: {
        positioning: {
          '一句话专业定位': '把复杂的学习资料整理成每周可完成的小步骤',
          '三个人格标签': '亲和、实用、耐心',
        },
      },
    }),
  },
  {
    id: 'preview-archive',
    name: '完整档案预览',
    versionLabel: '档案版',
    tagline: '五模块结构齐全的人物档案，可直接核对与归档',
    styleTags: ['结构化', '可追溯', '完整字段'],
    isDefault: false,
    updatedAt: PERSONA_SEED_UPDATED_AT,
    draft: makeSeedDraft({
      id: 'preview-archive',
      mode: 'advanced',
      phase: 'profile',
      selectedPositioning: 'B',
      selectedPackaging: 'differentiated',
      profile: {
        publicName: '完整档案预览',
        industry: '零售与电商',
        role: '选品与门店运营顾问',
        occupation: '零售与电商领域的选品与门店运营顾问，关注小体量门店的可持续经营',
        primaryBusiness: '梳理选品逻辑、陈列节奏与门店复盘指标',
        targetClients: '社区小店与刚起步的个体经营者',
        audiences: '社区小店与刚起步的个体经营者',
        clientPainPoints: '进货凭感觉、库存积压、缺少复盘口径',
        clientSituations: '换季选品或门店复购下滑时',
        desiredImage: '扎实、透明、贴近门店实际',
        products: '选品清单、陈列建议与月度复盘表',
        delivery: '按月交付选品与复盘文档；不承诺销量或毛利率。',
        platforms: '小红书、视频号',
        keyword1: '选品',
        keyword2: '复盘',
        keyword3: '门店',
        contentThemes: '选品记录、货架调整与真实经营复盘',
        personaRedlines: '不虚构门店经营数据',
        contentRedlines: '不承诺固定销量或利润',
        styleRedlines: '不制造焦虑、不夸大个案',
      },
      modules: {
        advantages: {
          '真实优势': '长期记录社区门店的选品与复购变化',
          '可放大的竞争力': '用可核查的月度复盘代替笼统经验',
        },
        audience: {
          '核心客户': '社区小店与个体经营者',
          '典型场景': '换季选品、库存清理与复购复盘',
          '三大痛点': '进货凭感觉、库存积压、指标不清',
          '当前替代方案及其不足': '照搬大店陈列，成本与客群不匹配',
          '购买动机': '减少压货，形成稳定的经营节奏',
        },
        positioning: {
          '基础身份': '选品与门店运营顾问',
          '核心优势': '贴近小体量门店的真实经营记录',
          '精准用户': '社区小店经营者',
          '核心需求': '可持续的选品与复盘方法',
          '细分赛道': '零售与电商',
          '差异化价值': '只讲可核查的门店过程指标',
          '可信背书': '连续月度复盘样本',
          '产品承接': '选品清单与月度复盘表',
          '一句话专业定位': '帮社区小店用可复盘的步骤选品与调整陈列',
          '三个人格标签': '扎实、透明、务实',
          '一句记忆点表达': '先把库存说清，再谈增长',
        },
        packaging: {
          '账号昵称建议': '完整档案预览',
          '账号简介': '记录社区小店的选品、陈列与复盘过程，不承诺销量。',
          '置顶内容主题': '换季选品前的三项检查',
        },
        redlines: {
          '人设红线': '不虚构经营数据与门店案例',
          '内容红线': '不承诺固定销量或毛利率',
          '风格红线': '不制造焦虑、不夸大个案',
        },
      },
    }),
  },
  {
    id: 'preview-dialogue',
    name: '对话口吻预览',
    versionLabel: '对话版',
    tagline: '聚焦对话语气、开场与表达边界的口吻卡',
    styleTags: ['对话感', '温和', '有边界'],
    isDefault: false,
    updatedAt: PERSONA_SEED_UPDATED_AT,
    draft: makeSeedDraft({
      id: 'preview-dialogue',
      mode: 'simple',
      phase: 'profile',
      profile: {
        publicName: '对话口吻预览',
        industry: '专业服务与咨询',
        role: '表达与沟通陪练',
        primaryBusiness: '陪用户把复杂想法拆成温和、清楚的对话表达',
        targetClients: '需要频繁沟通协作的团队与个人',
        desiredImage: '温和、清楚、不过度承诺',
        taboos: '不替用户下结论，不使用压迫式话术',
        personaRedlines: '不冒充用户本人，不虚构共同经历',
        contentRedlines: '不输出未经核实的结论，不承诺结果',
        styleRedlines: '不居高临下、不喊口号、不制造紧迫感',
      },
      modules: {
        positioning: {
          '一句话专业定位': '把复杂想法整理成温和且边界清楚的对话表达',
          '一句记忆点表达': '先听清，再说准',
          '三个人格标签': '温和、清楚、有边界',
        },
        packaging: {
          '账号简介': '陪你练习清楚、温和、有边界的日常与工作对话。',
        },
        redlines: {
          '人设红线': '不冒充用户本人，不虚构共同经历',
          '内容红线': '不输出未经核实的结论',
          '风格红线': '不居高临下、不喊口号、不制造紧迫感',
        },
      },
    }),
  },
]
