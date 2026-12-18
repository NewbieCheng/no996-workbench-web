/**
 * U13 账号与资产 UI 参考 · 本地示例类型。
 * 仅用于展示个人配置、资产、用量与账本记录；不引用旧 Auth / API / 积分模型。
 */

export type LedgerFilter = 'all' | 'credit' | 'debit' | 'expert'
export type LedgerKind = 'credit' | 'debit'
export type LedgerCategory = 'system' | 'membership' | 'text' | 'image' | 'audio' | 'video'

export interface AccountProfile {
  displayName: string
  avatarText: string
  email: string
  uidLabel: string
  spaceLabel: string
  tenantName: string
  roleLabel: string
  workspaceName: string
  planName: string
  planRenewLabel: string
  joinedLabel: string
}

export interface AccountBalance {
  /** 永久积分（示例）。 */
  permanentPoints: number
  /** 本期 / 临时积分（示例），到期作废、优先抵扣。 */
  periodPoints: number
  /** 专家 / 高级积分（示例）。 */
  expertPoints: number
  periodExpiresLabel: string
}

export interface UsageItem {
  id: string
  label: string
  hint: string
  used: number
  limit: number
}

export interface LedgerItem {
  id: string
  title: string
  ownerLabel: string
  kind: LedgerKind
  category: LedgerCategory
  pointsDelta: number
  expertPointsDelta: number
  timeLabel: string
}

export interface ServiceNote {
  id: string
  title: string
  description: string
  example: string
}

export interface AccountReferenceState {
  ledgerFilter: LedgerFilter
  refreshCount: number
}

export type AccountReferenceAction =
  | { type: 'set-ledger-filter'; filter: LedgerFilter }
  | { type: 'refresh-assets' }
