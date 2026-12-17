import {
  MEMBERSHIP_PLANS,
  MEMBERSHIP_SAMPLE_CURRENT,
  PLAN_ORDER,
  planById,
  rechargePackById,
} from './fixtures.ts'
import type {
  BillingCycle,
  MembershipAction,
  MembershipPlanOffer,
  MembershipReferenceState,
  PlanTierId,
} from './types.ts'

/** U13 会员方案 UI 参考 · 纯函数与内存 reducer（无 React / DOM / 网络 / 支付 / 存储 / 时间 / 随机）。 */

export function formatPriceAmount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? formatPointsCount(rounded) : rounded.toFixed(1)
}

export function formatCurrency(value: number): string {
  return `¥${formatPriceAmount(value)}`
}

export function formatPointsCount(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0
  return String(safe).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function billingCycleLabel(cycle: BillingCycle): string {
  return cycle === 'monthly' ? '月付' : '年付'
}

export function planRank(planId: PlanTierId): number {
  const index = PLAN_ORDER.indexOf(planId)
  return index < 0 ? 0 : index
}

export function planPriceForCycle(plan: MembershipPlanOffer, cycle: BillingCycle): number {
  return cycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice
}

export function planPriceLabel(plan: MembershipPlanOffer, cycle: BillingCycle): string {
  return `${formatCurrency(planPriceForCycle(plan, cycle))} / ${cycle === 'monthly' ? '月' : '年'}`
}

export function planMonthlyEquivalent(plan: MembershipPlanOffer, cycle: BillingCycle): number {
  if (cycle === 'monthly') return plan.monthlyPrice
  return Math.round((plan.yearlyPrice / 12) * 10) / 10
}

export function planYearlySavings(plan: MembershipPlanOffer): number {
  if (plan.monthlyPrice <= 0 || plan.yearlyPrice <= 0) return 0
  return Math.max(0, Math.round(plan.monthlyPrice * 12 - plan.yearlyPrice))
}

export function planPriceFootnote(plan: MembershipPlanOffer, cycle: BillingCycle): string {
  if (plan.monthlyPrice <= 0) return '基础功能免费示例 · 无需付款方式'
  if (cycle === 'monthly') return '按月计费示例 · 可随时预览切换'
  const equivalent = formatCurrency(planMonthlyEquivalent(plan, cycle))
  const savings = formatCurrency(planYearlySavings(plan))
  return `折合 ${equivalent} / 月 · 年付立省 ${savings}（示例）`
}

export function planPointsLabel(plan: MembershipPlanOffer): string {
  return `每月 ${formatPointsCount(plan.monthlyPoints)} 示例积分`
}

export function isPlanSwitchable(state: MembershipReferenceState): boolean {
  return state.selectedPlanId !== state.currentPlanId || state.previewCycle !== state.currentCycle
}

export function planCtaLabel(state: MembershipReferenceState, planId: PlanTierId): string {
  const sameAsCurrent = planId === state.currentPlanId
  if (sameAsCurrent && state.previewCycle === state.currentCycle) return '当前示例方案'
  if (planId === state.selectedPlanId) return '已选中 · 查看下方确认'
  if (sameAsCurrent && state.previewCycle !== state.currentCycle) return '切换计费周期'
  if (planRank(planId) > planRank(state.currentPlanId)) return '升级到此方案'
  if (planRank(planId) < planRank(state.currentPlanId)) return '切换到此方案'
  return '选择此方案'
}

export interface PlanFeatureDiff {
  added: string[]
  removed: string[]
  pointsDelta: number
}

export function comparePlans(currentPlanId: PlanTierId, targetPlanId: PlanTierId): PlanFeatureDiff {
  const current = planById(currentPlanId)
  const target = planById(targetPlanId)
  const added = target.features.filter((feature) => !current.features.includes(feature))
  const removed = current.features.filter((feature) => !target.features.includes(feature))
  return {
    added,
    removed,
    pointsDelta: target.monthlyPoints - current.monthlyPoints,
  }
}

export type SwitchKind = 'none' | 'cycle' | 'upgrade' | 'downgrade' | 'change'

export function switchKind(
  currentPlanId: PlanTierId,
  targetPlanId: PlanTierId,
  currentCycle: BillingCycle,
  targetCycle: BillingCycle,
): SwitchKind {
  if (currentPlanId === targetPlanId && currentCycle === targetCycle) return 'none'
  if (currentPlanId === targetPlanId) return 'cycle'
  const currentRank = planRank(currentPlanId)
  const targetRank = planRank(targetPlanId)
  if (targetRank > currentRank) return 'upgrade'
  if (targetRank < currentRank) return 'downgrade'
  return 'change'
}

export function switchKindLabel(kind: SwitchKind): string {
  if (kind === 'upgrade') return '升级方案'
  if (kind === 'downgrade') return '降低方案'
  if (kind === 'cycle') return '调整计费周期'
  if (kind === 'change') return '切换方案'
  return '保持当前方案'
}

export interface SwitchPreviewSummary {
  kind: SwitchKind
  kindLabel: string
  fromPlan: MembershipPlanOffer
  toPlan: MembershipPlanOffer
  fromCycle: BillingCycle
  toCycle: BillingCycle
  fromPriceLabel: string
  toPriceLabel: string
  fromPointsLabel: string
  toPointsLabel: string
  pointsDelta: number
  addedFeatures: string[]
  removedFeatures: string[]
  effectiveNote: string
}

export function buildSwitchPreview(state: MembershipReferenceState): SwitchPreviewSummary {
  const fromPlan = planById(state.currentPlanId)
  const toPlan = planById(state.selectedPlanId)
  const kind = switchKind(state.currentPlanId, state.selectedPlanId, state.currentCycle, state.previewCycle)
  const diff = comparePlans(state.currentPlanId, state.selectedPlanId)
  const upgrading = kind === 'upgrade'
  const downgrading = kind === 'downgrade'
  return {
    kind,
    kindLabel: switchKindLabel(kind),
    fromPlan,
    toPlan,
    fromCycle: state.currentCycle,
    toCycle: state.previewCycle,
    fromPriceLabel: planPriceLabel(fromPlan, state.currentCycle),
    toPriceLabel: planPriceLabel(toPlan, state.previewCycle),
    fromPointsLabel: planPointsLabel(fromPlan),
    toPointsLabel: planPointsLabel(toPlan),
    pointsDelta: diff.pointsDelta,
    // 升级时展示目标层级全部权益；降级时列出当前层级不再保留的权益；仅换周期时为空。
    addedFeatures: upgrading ? [...toPlan.features] : [],
    removedFeatures: downgrading ? [...fromPlan.features] : [],
    effectiveNote: '确认后仅更新当前页面的“当前示例方案”预览；不创建真实订单、不扣费、不改动真实会员权益。',
  }
}

export function createInitialMembershipState(): MembershipReferenceState {
  return {
    currentPlanId: MEMBERSHIP_SAMPLE_CURRENT.planId,
    currentCycle: MEMBERSHIP_SAMPLE_CURRENT.cycle,
    selectedPlanId: 'pro',
    previewCycle: 'monthly',
    confirmOpen: false,
    lastSwitchPreview: null,
    selectedPackId: null,
    refreshCount: 0,
  }
}

export function membershipReferenceReducer(
  state: MembershipReferenceState,
  action: MembershipAction,
): MembershipReferenceState {
  switch (action.type) {
    case 'set-billing-cycle':
      return { ...state, previewCycle: action.cycle, confirmOpen: false }
    case 'select-plan':
      return { ...state, selectedPlanId: action.planId, confirmOpen: false }
    case 'open-confirm':
      return isPlanSwitchable(state) ? { ...state, confirmOpen: true } : { ...state, confirmOpen: false }
    case 'close-confirm':
      return { ...state, confirmOpen: false }
    case 'confirm-switch': {
      if (!state.confirmOpen || !isPlanSwitchable(state)) {
        return { ...state, confirmOpen: false }
      }
      return {
        ...state,
        currentPlanId: state.selectedPlanId,
        currentCycle: state.previewCycle,
        confirmOpen: false,
        lastSwitchPreview: {
          planId: state.selectedPlanId,
          billingCycle: state.previewCycle,
        },
      }
    }
    case 'reset-selection':
      return {
        ...state,
        selectedPlanId: state.currentPlanId,
        previewCycle: state.currentCycle,
        confirmOpen: false,
      }
    case 'reset-preview':
      return createInitialMembershipState()
    case 'refresh-points':
      return { ...state, refreshCount: state.refreshCount + 1 }
    case 'select-recharge-pack':
      return rechargePackById(action.packId)
        ? { ...state, selectedPackId: action.packId }
        : state
    default:
      return state
  }
}

export { MEMBERSHIP_PLANS, MEMBERSHIP_SAMPLE_CURRENT }
