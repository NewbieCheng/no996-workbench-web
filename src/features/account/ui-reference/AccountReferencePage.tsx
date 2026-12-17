import { useReducer, useState } from 'react'
import {
  Coins,
  FileText,
  Gift,
  Image as ImageIcon,
  Info,
  Mic,
  ReceiptText,
  RefreshCw,
  Sparkles,
  Video,
  Wallet,
  X,
} from 'lucide-react'
import {
  UI_REFERENCE_LABEL,
  createPreviewNotice,
  previewFooterNote,
  type UiPreviewNotice,
} from '../../../local/ui-reference/index.ts'
import {
  ACCOUNT_SAMPLE_NOTICE,
  ACCOUNT_SAMPLE_PERIOD_LABEL,
  DEMO_ACCOUNT_BALANCE,
  DEMO_ACCOUNT_PROFILE,
  DEMO_LEDGER_ITEMS,
  DEMO_SERVICE_NOTES,
  DEMO_USAGE_ITEMS,
  UI_ACCOUNT_DESCRIPTION,
  UI_ACCOUNT_TITLE,
} from './fixtures.ts'
import {
  LEDGER_FILTERS,
  accountReferenceReducer,
  createInitialAccountState,
  filterLedgers,
  formatPoints,
  formatSignedPoints,
  ledgerEmptyCopy,
  ledgerTotals,
  totalAvailablePoints,
  totalUsageLimit,
  totalUsageUsed,
  usagePercent,
} from './model.ts'
import type {
  AccountReferenceState,
  LedgerCategory,
  LedgerFilter,
} from './types.ts'
import './account-reference.css'

export interface AccountReferencePageProps {
  /** 可选外部提示接收器：每次页面产生 UI 预览提示时回调。 */
  onNotice?: (notice: UiPreviewNotice) => void
  /** 仅供本地预览 / SSR 测试注入起始纯状态；不传即使用确定的初始样例。 */
  initialState?: AccountReferenceState
}

interface PageNotice {
  text: string
}

function ledgerCategoryIcon(category: LedgerCategory) {
  switch (category) {
    case 'membership':
      return <Sparkles size={15} />
    case 'text':
      return <FileText size={15} />
    case 'image':
      return <ImageIcon size={15} />
    case 'audio':
      return <Mic size={15} />
    case 'video':
      return <Video size={15} />
    default:
      return <ReceiptText size={15} />
  }
}

/**
 * U13 账号与资产 UI 参考（独立页面，默认导出，无必填 props）。
 *
 * 覆盖：虚构个人配置、空间与方案信息、总可用 / 临时 / 永久 / 专家积分、
 * 本期用量进度、增值服务与资产说明、近期账本记录及筛选 / 空态、
 * 充值入口与刷新资产的预览反馈。所有数据为局部只读虚构样例，不调用旧 Auth、API 或存储。
 */
export default function AccountReferencePage({
  onNotice,
  initialState,
}: AccountReferencePageProps = {}) {
  const [state, dispatch] = useReducer(
    accountReferenceReducer,
    initialState,
    (seed: AccountReferenceState | undefined): AccountReferenceState =>
      seed ?? createInitialAccountState(),
  )
  const [notice, setNotice] = useState<PageNotice | null>(null)

  const profile = DEMO_ACCOUNT_PROFILE
  const balance = DEMO_ACCOUNT_BALANCE
  const usageItems = DEMO_USAGE_ITEMS
  const ledgers = DEMO_LEDGER_ITEMS
  const services = DEMO_SERVICE_NOTES

  const totalPoints = totalAvailablePoints(balance)
  const filteredLedgers = filterLedgers(ledgers, state.ledgerFilter)
  const totals = ledgerTotals(ledgers)
  const usedTotal = totalUsageUsed(usageItems)
  const limitTotal = totalUsageLimit(usageItems)
  const overallPercent = limitTotal > 0 ? Math.min(100, Math.round((usedTotal / limitTotal) * 100)) : 0
  const emptyCopy = ledgerEmptyCopy(state.ledgerFilter)

  function notify(noticeValue: UiPreviewNotice) {
    setNotice({ text: noticeValue.text })
    onNotice?.(noticeValue)
  }

  function handleMembershipEntry() {
    notify(
      createPreviewNotice('前往积分充值与会员方案', {
        target: profile.displayName,
        effect: '仅展示账号页中的入口位置；会员方案、权益与切换确认请查看独立会员方案 UI 参考。本页不跳转、不充值。',
      }),
    )
  }

  function handleRefresh() {
    dispatch({ type: 'refresh-assets' })
    notify(
      createPreviewNotice('刷新资产', {
        target: profile.displayName,
        effect: `已重新展示本地示例余额、用量与流水（第 ${state.refreshCount + 1} 次预览刷新），未请求任何真实账号接口。`,
      }),
    )
  }

  function handleSetFilter(filter: LedgerFilter) {
    dispatch({ type: 'set-ledger-filter', filter })
  }

  return (
    <section className="accref-root" data-testid="account-reference-page">
      <header className="accref-header">
        <div className="accref-header__main">
          <div className="accref-title-row">
            <h1 className="accref-title">{UI_ACCOUNT_TITLE}</h1>
            <span className="accref-badge">{UI_REFERENCE_LABEL}</span>
            <span className="accref-badge accref-badge--soft">虚构个人配置</span>
            {state.refreshCount > 0 ? (
              <span className="accref-badge accref-badge--soft" data-testid="account-refresh-count">
                预览刷新 ×{state.refreshCount}
              </span>
            ) : null}
          </div>
          <p className="accref-subtitle">{UI_ACCOUNT_DESCRIPTION}</p>
        </div>
        <div className="accref-header__actions">
          <button type="button" className="accref-btn accref-btn--primary" onClick={handleMembershipEntry}>
            <Sparkles size={14} /> 充值积分
          </button>
          <button type="button" className="accref-btn accref-btn--outline" onClick={handleRefresh}>
            <RefreshCw size={14} /> 刷新资产
          </button>
        </div>
      </header>

      {notice ? (
        <div className="accref-notice" role="status" data-testid="account-page-notice">
          <span className="accref-notice__icon" aria-hidden="true">
            <Info size={16} />
          </span>
          <p>{notice.text}</p>
          <button
            type="button"
            className="accref-icon-btn"
            aria-label="关闭页面提示"
            onClick={() => setNotice(null)}
          >
            <X size={14} />
          </button>
        </div>
      ) : null}

      <section className="accref-card accref-account-card">
        <div className="accref-card__head">
          <div>
            <h2 className="accref-section-title">当前登录账户</h2>
            <p className="accref-section-desc">
              虚构个人资料与空间配置 · 不读取真实登录状态，不展示任何真实账号凭据或密钥。
            </p>
          </div>
          <span className="accref-chip accref-chip--plan">
            <Sparkles size={12} /> {profile.planName}
          </span>
        </div>

        <div className="accref-identity">
          <span className="accref-avatar" aria-hidden="true">
            {profile.avatarText}
          </span>
          <div className="accref-identity__copy">
            <div className="accref-identity__name-row">
              <strong>{profile.displayName}</strong>
              <span className="accref-chip">{profile.roleLabel}</span>
              <span className="accref-chip accref-chip--verified">示例已核验标记</span>
            </div>
            <span className="accref-identity__mail">{profile.email}（虚构邮箱）</span>
            <span className="accref-identity__joined">开通于 {profile.joinedLabel}</span>
          </div>
          <div className="accref-identity__space">
            <span>当前空间</span>
            <strong>{profile.spaceLabel}</strong>
            <small>{profile.tenantName}</small>
          </div>
        </div>

        <dl className="accref-meta-grid">
          <div className="accref-meta">
            <dt>用户 UID</dt>
            <dd>{profile.uidLabel}</dd>
          </div>
          <div className="accref-meta">
            <dt>所在空间</dt>
            <dd>{profile.spaceLabel}</dd>
          </div>
          <div className="accref-meta">
            <dt>所属主体</dt>
            <dd>{profile.tenantName}</dd>
          </div>
          <div className="accref-meta">
            <dt>默认工作区</dt>
            <dd>{profile.workspaceName}</dd>
          </div>
          <div className="accref-meta">
            <dt>当前方案</dt>
            <dd>{profile.planName}</dd>
          </div>
          <div className="accref-meta">
            <dt>下次续费</dt>
            <dd>{profile.planRenewLabel}</dd>
          </div>
        </dl>

        <div className="accref-assets-grid" aria-label="资产概览">
          <article className="accref-asset accref-asset--primary" data-testid="asset-total">
            <div className="accref-asset__top">
              <span className="accref-asset__label">总可用积分</span>
              <span className="accref-asset__icon">
                <Coins size={17} />
              </span>
            </div>
            <div className="accref-asset__value">
              <strong>{formatPoints(totalPoints)}</strong>
              <span>点</span>
            </div>
            <p className="accref-asset__hint">
              永久 {formatPoints(balance.permanentPoints)} 点 + 本期 {formatPoints(balance.periodPoints)} 点（示例）
            </p>
          </article>

          <article className="accref-asset accref-asset--period" data-testid="asset-period">
            <div className="accref-asset__top">
              <span className="accref-asset__label">临时 / 本期积分</span>
              <span className="accref-asset__icon">
                <Sparkles size={17} />
              </span>
            </div>
            <div className="accref-asset__value">
              <strong>{formatPoints(balance.periodPoints)}</strong>
              <span>点</span>
            </div>
            <p className="accref-asset__hint">
              到期 {balance.periodExpiresLabel} · 消费时优先抵扣（示例）
            </p>
          </article>

          <article className="accref-asset" data-testid="asset-permanent">
            <div className="accref-asset__top">
              <span className="accref-asset__label">永久积分</span>
              <span className="accref-asset__icon">
                <Wallet size={17} />
              </span>
            </div>
            <div className="accref-asset__value">
              <strong>{formatPoints(balance.permanentPoints)}</strong>
              <span>点</span>
            </div>
            <p className="accref-asset__hint">不过期，本期积分用尽后继续抵扣（示例）</p>
          </article>

          <article className="accref-asset" data-testid="asset-expert">
            <div className="accref-asset__top">
              <span className="accref-asset__label">专家 / 高级积分</span>
              <span className="accref-asset__icon">
                <Gift size={17} />
              </span>
            </div>
            <div className="accref-asset__value">
              <strong>{formatPoints(balance.expertPoints)}</strong>
              <span>点</span>
            </div>
            <p className="accref-asset__hint">独立展示，用于高级能力体验的示例资产</p>
          </article>
        </div>
      </section>

      <div className="accref-two-col">
        <section className="accref-card accref-usage-card">
          <div className="accref-card__head">
            <div>
              <h2 className="accref-section-title">本期资产用量</h2>
              <p className="accref-section-desc">
                {ACCOUNT_SAMPLE_PERIOD_LABEL} · 已用 {formatPoints(usedTotal)} / {formatPoints(limitTotal)} 点（示例额度，不接入真实计费）。
              </p>
            </div>
            <span className="accref-chip">
              <Wallet size={12} /> 已用 {overallPercent}%
            </span>
          </div>

          <div className="accref-usage-summary">
            <div>
              <span>本期合计已用</span>
              <strong>
                {formatPoints(usedTotal)} <small>/ {formatPoints(limitTotal)} 点</small>
              </strong>
            </div>
            <div className="accref-bar accref-bar--lg" role="progressbar" aria-label="本期用量合计" aria-valuemin={0} aria-valuemax={100} aria-valuenow={overallPercent}>
              <span style={{ width: `${overallPercent}%` }} />
            </div>
          </div>

          <ul className="accref-usage-list">
            {usageItems.map((item) => {
              const percent = usagePercent(item)
              return (
                <li key={item.id} className="accref-usage-row">
                  <div className="accref-usage-row__head">
                    <div className="accref-usage-row__copy">
                      <strong>{item.label}</strong>
                      <span>{item.hint}</span>
                    </div>
                    <span className="accref-usage-row__value">
                      {formatPoints(item.used)} / {formatPoints(item.limit)} 点 · {percent}%
                    </span>
                  </div>
                  <div
                    className="accref-bar"
                    role="progressbar"
                    aria-label={`${item.label}用量`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                  >
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="accref-footnote">
            用量条仅展示虚构统计，按固定样例绘制，不根据真实调用实时变化。
          </p>
        </section>

        <section className="accref-card accref-services-card">
          <div className="accref-card__head">
            <div>
              <h2 className="accref-section-title">增值服务与资产说明</h2>
              <p className="accref-section-desc">透明清晰的点数消耗与能力计费（示例说明）。</p>
            </div>
            <span className="accref-chip">示例规则</span>
          </div>

          <ul className="accref-service-list">
            {services.map((service, index) => (
              <li key={service.id} className="accref-service">
                <span className="accref-service__icon" aria-hidden="true">
                  {index === 0 ? <Wallet size={20} /> : <Gift size={20} />}
                </span>
                <div className="accref-service__copy">
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <span className="accref-service__example">{service.example}</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="accref-inline-note">
            <Info size={15} />
            <span>{ACCOUNT_SAMPLE_NOTICE}</span>
          </div>
        </section>
      </div>

      <section className="accref-card accref-ledger-card">
        <div className="accref-ledger-head">
          <div>
            <h2 className="accref-section-title">近期账本记录</h2>
            <p className="accref-section-desc">
              最新 6 条虚构积分流水；当前筛选「{LEDGER_FILTERS.find((item) => item.value === state.ledgerFilter)?.label ?? '全部记录'}」。
            </p>
          </div>
          <div className="accref-ledger-head__right">
            <div className="accref-ledger-totals" aria-label="示例账本合计">
              <span>
                入账 <strong className="is-credit">+{formatPoints(totals.creditTotal)} 点</strong>
              </span>
              <span>
                消耗 <strong className="is-debit">{formatPoints(totals.debitTotal)} 点</strong>
              </span>
            </div>
            <div className="accref-filter-bar" role="tablist" aria-label="筛选账本记录">
              {LEDGER_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  role="tab"
                  aria-selected={state.ledgerFilter === filter.value}
                  className={`accref-filter${state.ledgerFilter === filter.value ? ' is-active' : ''}`}
                  onClick={() => handleSetFilter(filter.value)}
                >
                  {filter.label}
                  {filter.value === 'expert' ? (
                    <span className="accref-filter__count">0</span>
                  ) : filter.value === 'all' ? (
                    <span className="accref-filter__count">{ledgers.length}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredLedgers.length > 0 ? (
          <ul className="accref-ledger-list" data-testid="account-ledger-list">
            {filteredLedgers.map((item) => (
              <li key={item.id} className="accref-ledger-row" data-testid="account-ledger-row">
                <span className={`accref-ledger-icon accref-ledger-icon--${item.category}`} aria-hidden="true">
                  {ledgerCategoryIcon(item.category)}
                </span>
                <div className="accref-ledger-row__copy">
                  <strong>{item.title}</strong>
                  <span>
                    {item.ownerLabel} · {item.timeLabel}
                  </span>
                </div>
                <div className="accref-ledger-row__amount">
                  <strong className={item.pointsDelta >= 0 ? 'is-credit' : 'is-debit'}>
                    {formatSignedPoints(item.pointsDelta)}
                  </strong>
                  {item.expertPointsDelta !== 0 ? (
                    <small>专家积分 {formatSignedPoints(item.expertPointsDelta)}</small>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="accref-empty" data-testid="account-ledger-empty">
            <span className="accref-empty__icon" aria-hidden="true">
              <ReceiptText size={28} />
            </span>
            <h3>{emptyCopy.title}</h3>
            <p>{emptyCopy.body}</p>
            <button
              type="button"
              className="accref-btn accref-btn--outline accref-btn--sm"
              onClick={() => handleSetFilter('all')}
            >
              查看全部记录
            </button>
          </div>
        )}

        <p className="accref-footnote">
          账本记录与筛选只作用于当前页面的虚构样例；“专家积分”筛选默认无流水，用于查看原版空态样式。所有划扣说明均不对应真实扣费。
        </p>
      </section>

      <footer className="accref-footer">
        <span className="accref-footer__badge">{UI_REFERENCE_LABEL}</span>
        <span>{previewFooterNote('zh-CN')}</span>
      </footer>
    </section>
  )
}
