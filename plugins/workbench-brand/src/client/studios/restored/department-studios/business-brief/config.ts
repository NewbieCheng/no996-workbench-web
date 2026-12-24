import type { PanelConfig } from '../shared/types.ts'
export const config: PanelConfig = {
  kind: 'business-brief',
  storagePageId: 'dept-business-brief',
  title: '商务提案',
  subtitle: '合作渠道策略、客户简报与权益沟通话术',
  presetId: 'no996-business',
  skillId: 'no996-dept-business-brief',
  primaryCta: '生成商务提案',
  topicLabel: '合作主题 / 目标客户',
  topicPlaceholder: '例如：秋季新品达人分销合作简报 / 门店联营提案',
  bodyLabel: '产品卖点与合作背景',
  bodyPlaceholder: '填写产品核心卖点、目标人群、报价或返佣政策边界…',
  notesLabel: '渠道约束 / 交付要求（可选）',
  notesPlaceholder: '例如：账期要求、期望上线节奏、需协同法务或内容部的事项',
  checkGroupLabel: '目标渠道',
  checks: [
    { id: 'private', label: '私域社群' },
    { id: 'kol', label: '达人分销' },
    { id: 'retail', label: '门店联营' },
    { id: 'b2b', label: '企业大客户' },
  ],
}
