import type {
  BenefitHighlight,
  BillingCycle,
  MembershipPlanOffer,
  MembershipSwitchPreview,
  PlanBenefitRow,
  PlanTierId,
  RechargePack,
} from './types.ts'

/**
 * U13 会员方案 UI 参考 · 本地虚构样例。
 * 所有价格、方案名称、权益与积分包仅用于界面演示，不构成真实商品或支付要约。
 */

export const UI_MEMBERSHIP_TITLE = '会员方案'
export const UI_MEMBERSHIP_DESCRIPTION =
  '查看方案、权益与切换确认的预览态。当前为本地虚构套餐示例，不接入真实支付、二维码或自动续费。'

export const MEMBERSHIP_BALANCE_SAMPLE = {
  spaceLabel: '个人空间（虚构）',
  totalAvailablePoints: 1600,
  periodPoints: 320,
  permanentPoints: 1280,
  periodExpiresLabel: '2026-12-31 23:59',
  balanceAsOfLabel: '2026-12-17 10:00（示例快照）',
} as const

export const MEMBERSHIP_SAMPLE_CURRENT: {
  planId: PlanTierId
  cycle: BillingCycle
  renewLabel: string
  sinceLabel: string
  accountLabel: string
  autoRenewLabel: string
} = {
  planId: 'plus',
  cycle: 'monthly',
  renewLabel: '2027-01-05 续费（示例）',
  sinceLabel: '2026-03-18 起（示例）',
  accountLabel: '林小满（虚构）的个人空间',
  autoRenewLabel: '示例自动续费说明：真实会员的续费规则以实际服务为准，本页不启用自动扣费。',
}

export const BILLING_CYCLE_OPTIONS: readonly { value: BillingCycle; label: string; hint: string }[] = [
  { value: 'monthly', label: '月付', hint: '按月预览价格，灵活调整' },
  { value: 'yearly', label: '年付', hint: '按年预览价格，示例优惠更划算' },
]

export const PLAN_ORDER: readonly PlanTierId[] = ['starter', 'plus', 'pro', 'team']

export const MEMBERSHIP_PLANS: readonly MembershipPlanOffer[] = [
  {
    id: 'starter',
    name: '体验版',
    tagline: '轻量体验创作工具，适合偶尔记录灵感。',
    highlight: '零门槛体验',
    recommended: false,
    monthlyPrice: 0,
    yearlyPrice: 0,
    monthlyPoints: 50,
    features: [
      '每月 50 示例积分',
      '基础图文与文案工具',
      '500 MB 示例素材空间',
      '1 台设备使用',
      '社区帮助与新手引导',
    ],
  },
  {
    id: 'plus',
    name: '进阶版',
    tagline: '个人创作者常用，覆盖图文、海报与配音。',
    highlight: '均衡之选',
    recommended: false,
    monthlyPrice: 39,
    yearlyPrice: 359,
    monthlyPoints: 320,
    features: [
      '每月 320 示例积分（本期优先抵扣）',
      '解锁图文、海报与配音进阶能力',
      '10 GB 示例素材空间',
      '2 台设备同时使用',
      '工作日在线支持',
    ],
  },
  {
    id: 'pro',
    name: '专业版',
    tagline: '高频内容产出，更多额度与高清导出。',
    highlight: '高频创作推荐',
    recommended: true,
    monthlyPrice: 99,
    yearlyPrice: 899,
    monthlyPoints: 800,
    features: [
      '每月 800 示例积分',
      '高清导出与专业模板示例',
      '50 GB 示例素材空间',
      '3 台设备同时使用',
      '优先在线支持',
      '专属风格配置示例',
    ],
  },
  {
    id: 'team',
    name: '团队版',
    tagline: '小团队协作与统一素材空间示例。',
    highlight: '小团队协作',
    recommended: false,
    monthlyPrice: 299,
    yearlyPrice: 2699,
    monthlyPoints: 2600,
    features: [
      '每月 2,600 示例积分',
      '团队成员共享示例素材空间',
      '200 GB 示例素材空间',
      '10 台设备同时使用',
      '专属服务通道',
      '集中账单与成员管理示例',
    ],
  },
]

export function planById(planId: PlanTierId): MembershipPlanOffer {
  return MEMBERSHIP_PLANS.find((plan) => plan.id === planId) ?? MEMBERSHIP_PLANS[1]!
}

export const PLAN_BENEFIT_ROWS: readonly PlanBenefitRow[] = [
  {
    id: 'benefit-points',
    name: '每月积分额度',
    hint: '本期积分优先抵扣，具体以示例说明为准',
    values: {
      starter: '50 点 / 月',
      plus: '320 点 / 月',
      pro: '800 点 / 月',
      team: '2,600 点 / 月',
    },
  },
  {
    id: 'benefit-tools',
    name: '创作能力',
    hint: '不同方案展示不同能力层级',
    values: {
      starter: '基础图文与文案',
      plus: '图文 / 海报 / 配音进阶',
      pro: '全部创作工具 + 高清导出',
      team: '全部工具 + 团队协作',
    },
  },
  {
    id: 'benefit-storage',
    name: '素材空间',
    hint: '素材库容量按方案示例展示',
    values: {
      starter: '500 MB',
      plus: '10 GB',
      pro: '50 GB',
      team: '200 GB',
    },
  },
  {
    id: 'benefit-devices',
    name: '同时使用设备',
    hint: '仅作权益对比说明',
    values: {
      starter: '1 台',
      plus: '2 台',
      pro: '3 台',
      team: '10 台',
    },
  },
  {
    id: 'benefit-support',
    name: '服务支持',
    hint: '不同支持渠道的示例层级',
    values: {
      starter: '社区帮助',
      plus: '工作日在线支持',
      pro: '优先在线支持',
      team: '专属服务通道',
    },
  },
]

export const MEMBERSHIP_BENEFIT_HIGHLIGHTS: readonly BenefitHighlight[] = [
  {
    id: 'benefit-highlight-quota',
    title: '创作额度',
    description: '每月示例积分用于图文、海报、配音与视频等能力，本期积分优先抵扣。',
  },
  {
    id: 'benefit-highlight-tools',
    title: '专业工具',
    description: '专业版及以上包含高清导出、专业模板与多风格配置示例，适合高频内容产出。',
  },
  {
    id: 'benefit-highlight-storage',
    title: '素材与空间',
    description: '素材空间随方案提升，团队版支持成员共享示例素材空间与集中管理。',
  },
  {
    id: 'benefit-highlight-support',
    title: '服务支持',
    description: '从社区帮助到专属服务通道，按方案提供不同级别的示例服务支持。',
  },
]

export const RECHARGE_PACKS: readonly RechargePack[] = [
  {
    id: 'pack-light',
    name: '轻量积分包',
    points: 100,
    bonusPoints: 0,
    price: 9,
    hint: '适合临时补充少量积分（示例）',
  },
  {
    id: 'pack-standard',
    name: '标准积分包',
    points: 500,
    bonusPoints: 30,
    price: 39,
    tag: '人气示例',
    hint: '日常创作补充，含 30 点示例赠送积分',
  },
  {
    id: 'pack-pro',
    name: '专业积分包',
    points: 1200,
    bonusPoints: 120,
    price: 89,
    tag: '更划算示例',
    hint: '高频创作补充，含 120 点示例赠送积分',
  },
]

export function rechargePackById(packId: string): RechargePack | undefined {
  return RECHARGE_PACKS.find((pack) => pack.id === packId)
}

export function createInitialSwitchPreview(): MembershipSwitchPreview {
  return { planId: 'pro', billingCycle: 'monthly' }
}

export function clonePlans(): MembershipPlanOffer[] {
  return MEMBERSHIP_PLANS.map((plan) => ({ ...plan, features: [...plan.features] }))
}

export function cloneBenefitRows(): PlanBenefitRow[] {
  return PLAN_BENEFIT_ROWS.map((row) => ({ ...row, values: { ...row.values } }))
}

export function cloneRechargePacks(): RechargePack[] {
  return RECHARGE_PACKS.map((pack) => ({ ...pack }))
}
