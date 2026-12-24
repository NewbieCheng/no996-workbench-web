import type { PanelConfig } from '../shared/types.ts'
export const config: PanelConfig = {
  kind: 'legal-review',
  storagePageId: 'dept-legal-review',
  title: '合规审核',
  subtitle: '广告法禁用词、证据依据与素材授权独立复核',
  presetId: 'no996-review',
  skillId: 'no996-dept-legal-compliance',
  primaryCta: '发起合规复核',
  topicLabel: '待审内容标题',
  topicPlaceholder: '例如：秋季新品公众号首发长文 / 30 秒宣传片口播',
  bodyLabel: '待审正文 / 物料摘要',
  bodyPlaceholder: '粘贴待核查的文案、标题、详情页卖点、视频口播或图片回执说明…',
  notesLabel: '来源依据 / 授权说明（可选）',
  notesPlaceholder: '例如：检测报告链接、字体/图片授权说明、活动规则截止时间等',
  checkGroupLabel: '审查维度',
  checks: [
    { id: 'ad-words', label: '广告禁用词与绝对化用语' },
    { id: 'evidence', label: '功效 / 数据 / 背书依据' },
    { id: 'copyright', label: '版权与素材授权回执' },
    { id: 'consistency', label: '跨图文音视频一致性' },
    { id: 'risk', label: '价格 / 赠品 / 履约歧义' },
  ],
}
