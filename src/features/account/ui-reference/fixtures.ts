import type {
  AccountBalance,
  AccountProfile,
  LedgerItem,
  ServiceNote,
  UsageItem,
} from './types.ts'

/**
 * U13 账号与资产 UI 参考 · 本地虚构样例。
 * 名称、邮箱、UID、余额、用量与流水均为虚构演示数据，不对应任何真实账号或账本。
 */

export const UI_ACCOUNT_TITLE = '账号与资产'
export const UI_ACCOUNT_DESCRIPTION =
  '管理您的登录账号与可用积分资产。当前为本地虚构个人配置预览，不读取真实登录态、不请求账号接口。'
export const ACCOUNT_SAMPLE_PERIOD_LABEL = '2026-12 账期（示例）'
export const ACCOUNT_SAMPLE_NOTICE =
  '所有积分划扣均受实时账本监控，操作透明可查。本页为虚构示例说明，不读取或写入任何真实账本。'

export const DEMO_ACCOUNT_PROFILE: AccountProfile = {
  displayName: '林小满（虚构）',
  avatarText: '满',
  email: 'lin.xiaoman@demo.example',
  uidLabel: '#100086（示例）',
  spaceLabel: '个人空间',
  tenantName: '小满内容工作室（虚构）',
  roleLabel: '内容主理人',
  workspaceName: '默认工作区 · 虚构素材间',
  planName: '进阶版（示例）',
  planRenewLabel: '2027-01-05 续费（示例）',
  joinedLabel: '2026-03-18 加入（示例）',
}

export const DEMO_ACCOUNT_BALANCE: AccountBalance = {
  permanentPoints: 1280,
  periodPoints: 320,
  expertPoints: 80,
  periodExpiresLabel: '2026-12-31 23:59',
}

export const DEMO_USAGE_ITEMS: readonly UsageItem[] = [
  {
    id: 'usage-text',
    label: '文本与脚本创作',
    hint: '按输出字数估算（示例口径）',
    used: 120,
    limit: 600,
  },
  {
    id: 'usage-image',
    label: '图片与海报生成',
    hint: '按生成张数与分辨率估算（示例口径）',
    used: 140,
    limit: 400,
  },
  {
    id: 'usage-audio',
    label: '配音与音频合成',
    hint: '按合成时长估算（示例口径）',
    used: 60,
    limit: 200,
  },
  {
    id: 'usage-video',
    label: '短视频与数字人',
    hint: '按生成时长估算（示例口径）',
    used: 60,
    limit: 200,
  },
]

export const DEMO_LEDGER_ITEMS: readonly LedgerItem[] = [
  {
    id: 'ledger-001',
    title: '进阶版月度积分入账（示例）',
    ownerLabel: '会员权益示例',
    kind: 'credit',
    category: 'membership',
    pointsDelta: 320,
    expertPointsDelta: 0,
    timeLabel: '2026-12-16 09:00',
  },
  {
    id: 'ledger-002',
    title: 'AI 海报生成 · 4 张（示例）',
    ownerLabel: '小满内容工作室（虚构）',
    kind: 'debit',
    category: 'image',
    pointsDelta: -80,
    expertPointsDelta: 0,
    timeLabel: '2026-12-15 18:42',
  },
  {
    id: 'ledger-003',
    title: '配音工坊合成 · 3 条（示例）',
    ownerLabel: '小满内容工作室（虚构）',
    kind: 'debit',
    category: 'audio',
    pointsDelta: -36,
    expertPointsDelta: 0,
    timeLabel: '2026-12-15 15:10',
  },
  {
    id: 'ledger-004',
    title: '积分补充包入账（示例）',
    ownerLabel: '系统流水（示例）',
    kind: 'credit',
    category: 'system',
    pointsDelta: 1000,
    expertPointsDelta: 0,
    timeLabel: '2026-12-14 11:05',
  },
  {
    id: 'ledger-005',
    title: '短视频脚本优化 · 12 次（示例）',
    ownerLabel: '小满内容工作室（虚构）',
    kind: 'debit',
    category: 'text',
    pointsDelta: -120,
    expertPointsDelta: 0,
    timeLabel: '2026-12-13 20:18',
  },
  {
    id: 'ledger-006',
    title: '数字人口播视频 · 1 条（示例）',
    ownerLabel: '小满内容工作室（虚构）',
    kind: 'debit',
    category: 'video',
    pointsDelta: -160,
    expertPointsDelta: 0,
    timeLabel: '2026-12-12 16:30',
  },
]

export const DEMO_SERVICE_NOTES: readonly ServiceNote[] = [
  {
    id: 'service-points',
    title: '点数智能扣减',
    description: '文本工具、文案撰写按词量消耗点数，多模态视听合成按生成时长计费。',
    example: '示例口径：一条 60 秒配音约消耗 12 点，具体以真实计费规则为准；本页仅展示说明。',
  },
  {
    id: 'service-voice',
    title: '声音克隆与数字人定制',
    description: '支持深度还原个人音色与真人形象，专属训练包独立配置生效。',
    example: '示例口径：训练包消耗单独列示，本页不展示真实报价，也不发起训练或合成。',
  },
]

export function createInitialAccountProfile(): AccountProfile {
  return { ...DEMO_ACCOUNT_PROFILE }
}

export function createInitialAccountBalance(): AccountBalance {
  return { ...DEMO_ACCOUNT_BALANCE }
}

export function createInitialUsageItems(): UsageItem[] {
  return DEMO_USAGE_ITEMS.map((item) => ({ ...item }))
}

export function createInitialLedgerItems(): LedgerItem[] {
  return DEMO_LEDGER_ITEMS.map((item) => ({ ...item }))
}

export function createInitialServiceNotes(): ServiceNote[] {
  return DEMO_SERVICE_NOTES.map((item) => ({ ...item }))
}
