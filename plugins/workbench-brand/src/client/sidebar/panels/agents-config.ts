/**
 * Static capability preset catalog shown by the read-only「智能体」overview.
 * These are display labels for native presets owned by the team-presets
 * package; the panel never creates or launches them.
 */
export interface CapabilityPresetBrief {
  readonly id: string
  readonly name: string
  readonly role: string
  readonly summary: string
  readonly badge: string
}

export const ACTIVE_CAPABILITY_PRESETS: readonly CapabilityPresetBrief[] = [
  {
    id: 'no996-team-lead',
    name: '团队主管',
    role: '编排与派工',
    summary: '创建共享任务板、分派子成员并汇总最终交付。',
    badge: '主控',
  },
  {
    id: 'no996-advisor', name: '总参谋', role: '分析与汇总', badge: '参谋',
    summary: '梳理目标与验收标准，核对各部门成果并汇总未完成项。',
  },
  {
    id: 'no996-dispatcher', name: '调度员', role: '分工与跟进', badge: '协调',
    summary: '梳理任务依赖、跟进交接与阻塞，由主管统一创建成员。',
  },
  {
    id: 'no996-business', name: '商务部', role: '客户与渠道', badge: '商务',
    summary: '整理客户资料，拟定渠道合作策略和商务提案。',
  },
  {
    id: 'no996-product-ops', name: '产品运营部', role: '定位与运营', badge: '产品',
    summary: '分析产品定位、用户画像和卖点，为内容与视觉制作提供依据。',
  },
  {
    id: 'no996-text',
    name: '文本创作',
    role: '文案 / 标题 / 脚本',
    summary: '执行 37 个创作工坊文本 Skill 并输出结构化候选稿。',
    badge: '文本',
  },
  {
    id: 'no996-image',
    name: '视觉生图',
    role: 'Codex 生图与修图',
    summary: '通过 dsh-codex-subscription 调用 codex_image_generate 出图并核验附件回执。',
    badge: '生图',
  },
  {
    id: 'no996-review',
    name: '独立审核',
    role: '合规与验收复核',
    summary: '对文案、脚本与交付物执行独立事实核查与风险退回。',
    badge: '审核',
  },
  {
    id: 'openfilm-video-editing',
    name: '视频剪辑',
    role: '视频创作台联动',
    summary: '来自 @newbiecheng/dsh-no996-editor 预设，联动「视频创作台」面板制作成片。',
    badge: '视频',
  },
]
