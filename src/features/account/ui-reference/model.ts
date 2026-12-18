import type {
  AccountBalance,
  AccountReferenceAction,
  AccountReferenceState,
  LedgerFilter,
  LedgerItem,
  UsageItem,
} from './types.ts'

/** U13 账号与资产 UI 参考 · 纯函数与内存 reducer（无 React / DOM / 网络 / 存储 / 时间 / 随机）。 */

export function formatPoints(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0
  const sign = safe < 0 ? '-' : ''
  const digits = String(Math.abs(safe)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${sign}${digits}`
}

export function formatSignedPoints(delta: number): string {
  const safe = Number.isFinite(delta) ? Math.round(delta) : 0
  return `${safe > 0 ? '+' : ''}${formatPoints(safe)} 点`
}

/** 总可用积分 = 永久积分 + 本期 / 临时积分；专家积分单独展示。 */
export function totalAvailablePoints(balance: AccountBalance): number {
  return balance.permanentPoints + balance.periodPoints
}

export function usagePercent(item: UsageItem): number {
  if (!Number.isFinite(item.used) || !Number.isFinite(item.limit) || item.limit <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((item.used / item.limit) * 100)))
}

export function totalUsageUsed(items: readonly UsageItem[]): number {
  return items.reduce((sum, item) => sum + (Number.isFinite(item.used) ? item.used : 0), 0)
}

export function totalUsageLimit(items: readonly UsageItem[]): number {
  return items.reduce((sum, item) => sum + (Number.isFinite(item.limit) ? item.limit : 0), 0)
}

export function filterLedgers(ledgers: readonly LedgerItem[], filter: LedgerFilter): LedgerItem[] {
  if (filter === 'credit') return ledgers.filter((item) => item.kind === 'credit' && item.pointsDelta > 0)
  if (filter === 'debit') return ledgers.filter((item) => item.kind === 'debit' && item.pointsDelta < 0)
  if (filter === 'expert') return ledgers.filter((item) => item.expertPointsDelta !== 0)
  return [...ledgers]
}

export interface LedgerTotals {
  creditTotal: number
  debitTotal: number
  netTotal: number
  expertNet: number
}

export function ledgerTotals(ledgers: readonly LedgerItem[]): LedgerTotals {
  let creditTotal = 0
  let debitTotal = 0
  let expertNet = 0
  for (const item of ledgers) {
    if (item.pointsDelta > 0) creditTotal += item.pointsDelta
    else if (item.pointsDelta < 0) debitTotal += item.pointsDelta
    expertNet += item.expertPointsDelta
  }
  return { creditTotal, debitTotal, netTotal: creditTotal + debitTotal, expertNet }
}

export const LEDGER_FILTERS: readonly { value: LedgerFilter; label: string }[] = [
  { value: 'all', label: '全部记录' },
  { value: 'credit', label: '入账' },
  { value: 'debit', label: '消耗' },
  { value: 'expert', label: '专家积分' },
]

export function ledgerFilterLabel(filter: LedgerFilter): string {
  return LEDGER_FILTERS.find((item) => item.value === filter)?.label ?? '全部记录'
}

export function ledgerEmptyCopy(filter: LedgerFilter): { title: string; body: string } {
  if (filter === 'expert') {
    return {
      title: '暂无专家积分流水（示例）',
      body: '当前账期没有专家 / 高级积分变动记录。可切换回“全部记录”查看常规积分流水。',
    }
  }
  if (filter === 'credit') {
    return {
      title: '暂无入账记录（示例）',
      body: '当前筛选下没有积分入账流水，可切换其他筛选条件查看示例账本。',
    }
  }
  if (filter === 'debit') {
    return {
      title: '暂无消耗记录（示例）',
      body: '当前筛选下没有积分扣减流水，可切换其他筛选条件查看示例账本。',
    }
  }
  return {
    title: '暂无新的账本扣减记录',
    body: '使用各类 AI 创作工具后，变动记录将展示在此处；当前页面仅提供示例示例流水。',
  }
}

export function createInitialAccountState(): AccountReferenceState {
  return { ledgerFilter: 'all', refreshCount: 0 }
}

export function accountReferenceReducer(
  state: AccountReferenceState,
  action: AccountReferenceAction,
): AccountReferenceState {
  switch (action.type) {
    case 'set-ledger-filter':
      return { ...state, ledgerFilter: action.filter }
    case 'refresh-assets':
      return { ...state, refreshCount: state.refreshCount + 1 }
    default:
      return state
  }
}
