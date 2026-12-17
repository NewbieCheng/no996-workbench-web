/**
 * U13 会员方案 UI 参考 · 本地虚构类型。
 * 方案、价格、权益、积分包与当前会员状态全部为演示样例，不对应真实商品、订单或支付。
 */

export type PlanTierId = 'starter' | 'plus' | 'pro' | 'team'
export type BillingCycle = 'monthly' | 'yearly'

export interface MembershipPlanOffer {
  id: PlanTierId
  name: string
  tagline: string
  highlight: string
  recommended: boolean
  monthlyPrice: number
  yearlyPrice: number
  /** 每月包含的示例积分。 */
  monthlyPoints: number
  features: string[]
}

export interface PlanBenefitRow {
  id: string
  name: string
  values: Record<PlanTierId, string>
  hint: string
}

export interface BenefitHighlight {
  id: string
  title: string
  description: string
}

export interface RechargePack {
  id: string
  name: string
  points: number
  bonusPoints: number
  price: number
  tag?: string
  hint: string
}

export interface MembershipSwitchPreview {
  planId: PlanTierId
  billingCycle: BillingCycle
}

export interface MembershipReferenceState {
  /** 当前示例会员方案与它的实际计费周期。 */
  currentPlanId: PlanTierId
  currentCycle: BillingCycle
  /** 正在对比 / 预览切换的目标方案与目标计费周期。 */
  selectedPlanId: PlanTierId
  previewCycle: BillingCycle
  confirmOpen: boolean
  lastSwitchPreview: MembershipSwitchPreview | null
  selectedPackId: string | null
  refreshCount: number
}

export type MembershipAction =
  | { type: 'set-billing-cycle'; cycle: BillingCycle }
  | { type: 'select-plan'; planId: PlanTierId }
  | { type: 'open-confirm' }
  | { type: 'close-confirm' }
  | { type: 'confirm-switch' }
  | { type: 'reset-selection' }
  | { type: 'reset-preview' }
  | { type: 'refresh-points' }
  | { type: 'select-recharge-pack'; packId: string }
