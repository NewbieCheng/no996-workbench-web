/**
 * Single source of truth linking every visible workbench department to real
 * native DSH presets and real callable Skills (either existing `studio-skills/*`
 * or bundled Skills generated into `plugins/workbench-team-presets/skills/*`).
 *
 * Pure static metadata + bundled SKILL.md definitions only: grants no runtime
 * permissions, starts no model calls, and holds no secrets.
 */

export type DepartmentSkillSource = 'studio-skills' | 'team-presets'

export interface DepartmentSkillRef {
  readonly id: string
  readonly name: string
  readonly source: DepartmentSkillSource
  readonly summary: string
}

export interface DepartmentSkillDef {
  readonly id: string
  readonly name: string
  readonly badgeChar: string
  readonly summary: string
  readonly accent: string
  readonly presetId: string
  readonly requiredTools: readonly string[]
  readonly skills: readonly DepartmentSkillRef[]
}

export interface BundledTeamSkillDef {
  readonly id: string
  readonly name: string
  readonly version: string
  readonly description: string
  readonly departmentId: string
  readonly presetId: string
  readonly content: string
}

export const BUNDLED_TEAM_SKILLS: readonly BundledTeamSkillDef[] = Object.freeze([
  Object.freeze({
    id: 'no996-dept-business-brief',
    name: '商务合作与渠道提案',
    version: '1.0.0',
    departmentId: 'dept-biz',
    presetId: 'no996-business',
    description: '按目标客群、产品卖点与渠道政策生成结构化商务合作简报、渠道分层方案与客户沟通话术。',
    content: [
      '# 商务合作与渠道提案（商务部）',
      '',
      '## 适用场景',
      '- 制定新品上市渠道分层策略、重点合作伙伴简报、联名/分销提案摘要与客户跟进话术。',
      '',
      '## 输入清单',
      '1. 产品/项目名称与核心卖点（优先引用已授权的知识库资料或产品中心内容）。',
      '2. 目标渠道类型（如私域社群、达人分销、门店联营、企业大客户）。',
      '3. 合作目标、周期与不可突破的商务边界（报价/返佣/账期/授权范围）。',
      '',
      '## 输出结构（Markdown）',
      '1. **提案摘要**：一句话说明合作价值与预期目标。',
      '2. **渠道分层与优先级**：按投入产出与适配度拆分为优先/试点/储备三档。',
      '3. **核心合作权益与话术**：面向决策人的开场亮点、价值点与常见异议回应。',
      '4. **执行里程碑与分工**：需与内容部、视觉设计部、法务审核部交接的事项。',
      '5. **待确认事项与风险**：明确标注缺少依据的假设与待老板拍板项。',
      '',
      '## 硬性边界',
      '- 严禁虚构真实客户名、成交数字、合同条款或未经授权的价格承诺。',
      '- 涉及宣传合规或合同措辞时，必须交由法务审核部（`no996-dept-legal-compliance`）独立复核。',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'no996-dept-legal-compliance',
    name: '广告法与素材合规独立复核',
    version: '1.0.0',
    departmentId: 'dept-legal',
    presetId: 'no996-review',
    description: '只读核查待发图文、脚本与视觉回执中的广告法禁用词、绝对化用语、素材授权与跨物料一致性，出具独立复核意见单。',
    content: [
      '# 广告法与素材合规独立复核（法务审核部）',
      '',
      '## 适用场景',
      '- 新品全渠道发布前的文案、短视频口播、海报回执、商务对外提案与详情页的独立复核。',
      '',
      '## 核查维度',
      '1. **广告禁用词与绝对化用语**：排查「最/第一/唯一/国家级/根治/零风险/百分百」等高风险表述。',
      '2. **功效、数据与背书依据**：所有数值、对比、认证与案例必须标明可核实来源，无依据项标记「待补证」。',
      '3. **版权与素材授权**：核对图片/字体/音频/人物肖像来源说明与回执状态；缺少真实附件回执一律标为「未核验」。',
      '4. **跨物料一致性**：核对文案、标题、主视觉卖点、视频字幕与商务口径是否冲突。',
      '5. **商业与履约风险**：检查价格、赠品、退款、活动截止时间等表述是否存在歧义。',
      '',
      '## 输出格式（独立复核意见单）',
      '- **结论**：`通过` / `有条件通过（需修订）` / `退回重做`',
      '- **风险等级**：`低` / `中` / `高`',
      '- **逐项问题表**：位置/原句 → 风险类别 → 修订建议',
      '- **未核验项**：明确列出因缺少原件或回执而无法核验的部分。',
      '',
      '## 硬性边界',
      '- 严格独立于创作者，**只读核对，不直接篡改原稿，不自审**。',
      '- 本复核意见仅供内部风控参考，不替代执业律师或正式法务签发的法律意见书。',
    ].join('\n'),
  }),
])

export const DEPARTMENT_SKILLS: readonly DepartmentSkillDef[] = Object.freeze([
  Object.freeze({
    id: 'dept-biz',
    name: '商务部',
    badgeChar: '商',
    summary: '合作渠道策略与客户简报',
    accent: '#6366f1',
    presetId: 'no996-business',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze([
      Object.freeze({
        id: 'no996-dept-business-brief',
        name: '商务合作与渠道提案',
        source: 'team-presets',
        summary: '渠道分层、合作权益、客户简报与异议回应话术',
      }),
      Object.freeze({
        id: 'no996-studio-material-organize',
        name: '资料整理与摘要',
        source: 'studio-skills',
        summary: '整合外部参考与产品信息为可交接素材清单',
      }),
    ]),
  }),
  Object.freeze({
    id: 'dept-content',
    name: '内容部',
    badgeChar: '文',
    summary: '多平台文案、脚本与公众号长文',
    accent: '#8b5cf6',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze([
      Object.freeze({
        id: 'no996-studio-wechat-article-generate',
        name: '公众号长文生成',
        source: 'studio-skills',
        summary: '基于切入点与大纲输出公众号发布长文',
      }),
      Object.freeze({
        id: 'no996-studio-xiaohongshu-generate',
        name: '小红书笔记生成',
        source: 'studio-skills',
        summary: '按种草结构生成小红书正文与标签',
      }),
      Object.freeze({
        id: 'no996-studio-moments-day',
        name: '朋友圈当日文案',
        source: 'studio-skills',
        summary: '按当天素材一次生成日常分享与观点表达两版朋友圈文案',
      }),
      Object.freeze({
        id: 'no996-studio-viral-titles',
        name: '爆款标题生成',
        source: 'studio-skills',
        summary: '多角度产出高点击率备选标题',
      }),
    ]),
  }),
  Object.freeze({
    id: 'dept-visual',
    name: '视觉设计部',
    badgeChar: '图',
    summary: 'Codex 生图主视觉与电商海报',
    accent: '#ec4899',
    presetId: 'no996-image',
    requiredTools: Object.freeze(['skill', 'codex_image_generate']),
    skills: Object.freeze([
      Object.freeze({
        id: 'no996-studio-posters-plan',
        name: '模板海报方案',
        source: 'studio-skills',
        summary: '生成海报构图、文案层级与出图提示方案',
      }),
      Object.freeze({
        id: 'no996-studio-poster-remake-plan',
        name: '海报复刻方案',
        source: 'studio-skills',
        summary: '基于参考图拆解版式与复刻指令',
      }),
      Object.freeze({
        id: 'no996-studio-product-images-plan',
        name: '产品细节图方案',
        source: 'studio-skills',
        summary: '规划多场景商品细节图与卖点标注',
      }),
      Object.freeze({
        id: 'no996-studio-detail-page-plan',
        name: '电商详情页规划',
        source: 'studio-skills',
        summary: '拆解详情页屏序、卖点节奏与视觉模块',
      }),
    ]),
  }),
  Object.freeze({
    id: 'dept-video',
    name: '视频制作部',
    badgeChar: '影',
    summary: '不加班剪辑 · 分镜字幕动效成片',
    accent: '#f97316',
    presetId: 'openfilm-video-editing',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze([
      Object.freeze({
        id: 'no996-studio-video-script',
        name: '口播短视频脚本',
        source: 'studio-skills',
        summary: '生成黄金开头、分镜节奏与口播逐字稿',
      }),
      Object.freeze({
        id: 'no996-studio-live-script',
        name: '直播脚本',
        source: 'studio-skills',
        summary: '规划直播流程话术、转品与互动节点',
      }),
      Object.freeze({
        id: 'no996-studio-voice-rewrite',
        name: '配音稿润色',
        source: 'studio-skills',
        summary: '优化停顿、重音与朗读顺畅度',
      }),
    ]),
  }),
  Object.freeze({
    id: 'dept-product',
    name: '产品运营部',
    badgeChar: '产',
    summary: '卖点提炼与知识资产归档',
    accent: '#0ea5e9',
    presetId: 'no996-product-ops',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze([
      Object.freeze({
        id: 'no996-studio-product-positioning',
        name: '产品定位分析',
        source: 'studio-skills',
        summary: '提炼核心人群、差异化价值与使用场景',
      }),
      Object.freeze({
        id: 'no996-studio-product-selling-points',
        name: '产品卖点提炼',
        source: 'studio-skills',
        summary: '将功能参数转化为可传播卖点清单',
      }),
      Object.freeze({
        id: 'no996-studio-persona-intro',
        name: '一句话人设生成',
        source: 'studio-skills',
        summary: '用一段自我介绍生成完整人设档案，未知项标待补充',
      }),
    ]),
  }),
  Object.freeze({
    id: 'dept-legal',
    name: '法务审核部',
    badgeChar: '审',
    summary: '商业风险与发布前独立复核',
    accent: '#10b981',
    presetId: 'no996-review',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze([
      Object.freeze({
        id: 'no996-dept-legal-compliance',
        name: '广告法与素材合规复核',
        source: 'team-presets',
        summary: '排查禁用词、证据缺失、授权风险与物料一致性',
      }),
      Object.freeze({
        id: 'no996-studio-review-draft',
        name: '通用独立审校',
        source: 'studio-skills',
        summary: '对照需求逐项审校图文成果并输出返工意见',
      }),
    ]),
  }),
])

export function getDepartmentSkillsById(departmentId: string): DepartmentSkillDef | undefined {
  return DEPARTMENT_SKILLS.find((dept) => dept.id === departmentId)
}

export function getDepartmentSkillsByName(departmentName: string): DepartmentSkillDef | undefined {
  return DEPARTMENT_SKILLS.find((dept) => dept.name === departmentName)
}
