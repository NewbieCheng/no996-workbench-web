import { useReducer, useState } from 'react'
import {
  ArrowRight,
  Check,
  FolderArchive,
  Info,
  Layers,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import {
  UI_REFERENCE_LABEL,
  createPreviewNotice,
  previewFooterNote,
  type UiPreviewNotice,
} from '../../../local/ui-reference/index.ts'
import {
  BILLING_CYCLE_OPTIONS,
  MEMBERSHIP_BALANCE_SAMPLE,
  MEMBERSHIP_BENEFIT_HIGHLIGHTS,
  MEMBERSHIP_PLANS,
  MEMBERSHIP_SAMPLE_CURRENT,
  PLAN_BENEFIT_ROWS,
  PLAN_ORDER,
  RECHARGE_PACKS,
  UI_MEMBERSHIP_DESCRIPTION,
  UI_MEMBERSHIP_TITLE,
  planById,
} from './fixtures.ts'
import {
  billingCycleLabel,
  buildSwitchPreview,
  createInitialMembershipState,
  formatCurrency,
  formatPointsCount,
  isPlanSwitchable,
  membershipReferenceReducer,
  planCtaLabel,
  planPointsLabel,
  planPriceFootnote,
  planPriceForCycle,
} from './model.ts'
import type {
  MembershipReferenceState,
  PlanTierId,
  RechargePack,
} from './types.ts'
import './membership-reference.css'

export interface MembershipReferencePageProps {
  /** 可选外部提示接收器：每次页面产生 UI 预览提示时回调。 */
  onNotice?: (notice: UiPreviewNotice) => void
  /** 仅供本地预览 / SSR 测试注入起始纯状态；不传即使用确定的初始样例。 */
  initialState?: MembershipReferenceState
}

interface PageNotice {
  text: string
}

const BENEFIT_ICONS = [Sparkles, Layers, FolderArchive, MessageCircle]

/**
 * U13 会员方案 UI 参考（独立页面，默认导出，无必填 props）。
 *
 * 覆盖：示例余额条、四档方案与月付 / 年付价格切换、当前方案与选中态、会员权益分组与对比表、
 * 积分加购示例包、切换差异预览、二次确认弹层与确认后的本页示例结果、刷新与重置预览反馈。
 * 所有状态仅在当前组件内存中；不加载嵌入支付页、不请求接口、不创建订单或真实扣费。
 */
export default function MembershipReferencePage({
  onNotice,
  initialState,
}: MembershipReferencePageProps = {}) {
  const [state, dispatch] = useReducer(
    membershipReferenceReducer,
    initialState,
    (seed: MembershipReferenceState | undefined): MembershipReferenceState =>
      seed ?? createInitialMembershipState(),
  )
  const [notice, setNotice] = useState<PageNotice | null>(null)

  const balance = MEMBERSHIP_BALANCE_SAMPLE
  const currentPlan = planById(state.currentPlanId)
  const switchable = isPlanSwitchable(state)
  const preview = buildSwitchPreview(state)

  function notify(noticeValue: UiPreviewNotice) {
    setNotice({ text: noticeValue.text })
    onNotice?.(noticeValue)
  }

  function handleRefreshPoints() {
    dispatch({ type: 'refresh-points' })
    notify(
      createPreviewNotice('刷新积分', {
        target: MEMBERSHIP_BALANCE_SAMPLE.spaceLabel,
        effect: `已重新展示本地示例余额快照（第 ${state.refreshCount + 1} 次预览刷新），未请求真实账号或计费接口。`,
      }),
    )
  }

  function handleResetPreview() {
    dispatch({ type: 'reset-preview' })
    notify(
      createPreviewNotice('重置会员方案示例', {
        effect: '已恢复初始示例方案、计费周期与选择，未改动任何真实会员、订单或账本。',
      }),
    )
  }

  function handleSelectRechargePack(pack: RechargePack) {
    dispatch({ type: 'select-recharge-pack', packId: pack.id })
    notify(
      createPreviewNotice('选择积分充值包', {
        target: `${pack.name} · ${formatPointsCount(pack.points)} 积分`,
        effect: '已高亮该示例积分包，仅改变本页预览状态；不生成订单、二维码或支付链接。',
      }),
    )
  }

  function handleOpenConfirm() {
    dispatch({ type: 'open-confirm' })
  }

  function handleConfirmSwitch() {
    dispatch({ type: 'confirm-switch' })
  }

  return (
    <section className="mbrref-root" data-testid="membership-reference-page">
      <header className="mbrref-header">
        <div className="mbrref-header__main">
          <div className="mbrref-title-row">
            <h1 className="mbrref-title">{UI_MEMBERSHIP_TITLE}</h1>
            <span className="mbrref-badge">{UI_REFERENCE_LABEL}</span>
            <span className="mbrref-badge mbrref-badge--soft">虚构方案与权益</span>
          </div>
          <p className="mbrref-subtitle">{UI_MEMBERSHIP_DESCRIPTION}</p>
        </div>
        <div className="mbrref-header__actions">
          <button type="button" className="mbrref-btn mbrref-btn--outline" onClick={handleRefreshPoints}>
            <RefreshCw size={14} /> 刷新积分
          </button>
          <button type="button" className="mbrref-btn mbrref-btn--ghost" onClick={handleResetPreview}>
            <RotateCcw size={14} /> 重置示例
          </button>
        </div>
      </header>

      {notice ? (
        <div className="mbrref-notice" role="status" data-testid="membership-page-notice">
          <span className="mbrref-notice__icon" aria-hidden="true">
            <Info size={16} />
          </span>
          <p>{notice.text}</p>
          <button
            type="button"
            className="mbrref-icon-btn"
            aria-label="关闭页面提示"
            onClick={() => setNotice(null)}
          >
            <X size={14} />
          </button>
        </div>
      ) : null}

      <div className="mbrref-balance-strip" data-testid="membership-balance-strip">
        <div className="mbrref-balance-strip__space">
          <span className="mbrref-balance-strip__icon" aria-hidden="true">
            <Sparkles size={16} />
          </span>
          <div>
            <strong>当前空间：{balance.spaceLabel}</strong>
            <span>
              {MEMBERSHIP_SAMPLE_CURRENT.accountLabel} · 快照 {balance.balanceAsOfLabel}
            </span>
          </div>
        </div>
        <div className="mbrref-balance-strip__metrics">
          <div className="mbrref-metric mbrref-metric--total">
            <span>可用总积分</span>
            <strong>{formatPointsCount(balance.totalAvailablePoints)}</strong>
            <small>点</small>
          </div>
          <div className="mbrref-metric mbrref-metric--period">
            <span>临时积分</span>
            <strong>{formatPointsCount(balance.periodPoints)}</strong>
            <small>点 · {balance.periodExpiresLabel} 到期</small>
          </div>
          <div className="mbrref-metric">
            <span>永久积分</span>
            <strong>{formatPointsCount(balance.permanentPoints)}</strong>
            <small>点</small>
          </div>
          {state.refreshCount > 0 ? (
            <span className="mbrref-chip mbrref-balance-strip__refresh" data-testid="membership-refresh-count">
              预览刷新 ×{state.refreshCount}
            </span>
          ) : null}
        </div>
      </div>

      <section className="mbrref-plans-section" aria-label="会员方案选择">
        <div className="mbrref-section-head">
          <div>
            <div className="mbrref-eyebrow">
              <span className="mbrref-chip mbrref-chip--current">
                当前示例方案：{currentPlan.name} · {billingCycleLabel(state.currentCycle)}
              </span>
              <span className="mbrref-chip">续费示例：{MEMBERSHIP_SAMPLE_CURRENT.renewLabel}</span>
            </div>
            <h2 className="mbrref-section-heading">选择适合的会员方案</h2>
            <p className="mbrref-section-desc">
              方案与价格均为虚构样例，可切换“月付 / 年付”对比预览；点击方案卡片后在下方查看切换差异与二次确认预览。
            </p>
          </div>
          <div className="mbrref-cycle-box">
            <span className="mbrref-cycle-box__label">预览计费周期</span>
            <div className="mbrref-cycle-toggle" role="group" aria-label="切换预览计费周期">
              {BILLING_CYCLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`mbrref-cycle-toggle__btn${state.previewCycle === option.value ? ' is-active' : ''}`}
                  aria-pressed={state.previewCycle === option.value}
                  onClick={() => dispatch({ type: 'set-billing-cycle', cycle: option.value })}
                >
                  {option.label}
                  {option.value === 'yearly' ? <span className="mbrref-cycle-toggle__save">更划算</span> : null}
                </button>
              ))}
            </div>
            <span className="mbrref-cycle-box__hint">
              {BILLING_CYCLE_OPTIONS.find((option) => option.value === state.previewCycle)?.hint}
            </span>
          </div>
        </div>

        <div className="mbrref-plans-grid">
          {MEMBERSHIP_PLANS.map((plan) => {
            const isCurrent = plan.id === state.currentPlanId
            const isSelected = plan.id === state.selectedPlanId
            const isCurrentExact = isCurrent && state.previewCycle === state.currentCycle
            const ctaLabel = planCtaLabel(state, plan.id)
            const price = planPriceForCycle(plan, state.previewCycle)
            return (
              <article
                key={plan.id}
                className={`mbrref-plan mbrref-plan--${plan.id}${isCurrent ? ' is-current' : ''}${isSelected ? ' is-selected' : ''}${plan.recommended ? ' is-recommended' : ''}`}
                data-testid={`membership-plan-${plan.id}`}
                data-current={isCurrent ? 'true' : 'false'}
                data-selected={isSelected ? 'true' : 'false'}
              >
                <div className="mbrref-plan__top">
                  <span className="mbrref-plan__highlight">{plan.highlight}</span>
                  <div className="mbrref-plan__badges">
                    {isCurrent ? <span className="mbrref-chip mbrref-chip--current">当前方案（示例）</span> : null}
                    {plan.recommended ? <span className="mbrref-chip mbrref-chip--recommend">推荐示例</span> : null}
                  </div>
                </div>
                <div className="mbrref-plan__name-row">
                  <h3>{plan.name}</h3>
                  {isSelected ? <span className="mbrref-plan__selected-dot">已选中预览</span> : null}
                </div>
                <p className="mbrref-plan__tagline">{plan.tagline}</p>

                <div className="mbrref-plan__price-block">
                  <div className="mbrref-plan__price">
                    <strong>{formatCurrency(price)}</strong>
                    <span>/ {state.previewCycle === 'monthly' ? '月' : '年'}</span>
                  </div>
                  <p className="mbrref-plan__price-note">{planPriceFootnote(plan, state.previewCycle)}</p>
                </div>

                <div className="mbrref-plan__points">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>{planPointsLabel(plan)}</span>
                </div>

                <ul className="mbrref-feature-list">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <span className="mbrref-feature-list__check" aria-hidden="true">
                        <Check size={12} />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  className={`mbrref-btn mbrref-plan__cta ${isCurrentExact ? 'mbrref-btn--muted' : isSelected && switchable ? 'mbrref-btn--primary' : 'mbrref-btn--outline'}`}
                  disabled={isCurrentExact}
                  aria-pressed={isSelected}
                  onClick={() => dispatch({ type: 'select-plan', planId: plan.id as PlanTierId })}
                >
                  {ctaLabel}
                  {!isCurrentExact && switchable ? <ArrowRight size={14} /> : null}
                </button>
              </article>
            )
          })}
        </div>
      </section>

      {switchable ? (
        <section className="mbrref-confirm-preview" data-testid="membership-confirm-preview" aria-label="切换确认预览">
          <div className="mbrref-confirm-preview__head">
            <div>
              <h2 className="mbrref-confirm-preview__title">
                <ShieldCheck size={18} /> 切换确认预览
              </h2>
              <p>以下为切换前后的差异预览，尚未生效；点击“确认切换预览”后会要求再次确认。</p>
            </div>
            <span className="mbrref-chip mbrref-chip--warn">{preview.kindLabel} · 尚未生效</span>
          </div>

          <div className="mbrref-compare">
            <div className="mbrref-compare__card mbrref-compare__card--from">
              <span className="mbrref-compare__label">当前示例方案</span>
              <strong>
                {preview.fromPlan.name} · {billingCycleLabel(preview.fromCycle)}
              </strong>
              <span className="mbrref-compare__price">{preview.fromPriceLabel}</span>
              <span className="mbrref-compare__meta">{preview.fromPointsLabel}</span>
            </div>
            <span className="mbrref-compare__arrow" aria-hidden="true">
              <ArrowRight size={19} />
            </span>
            <div className="mbrref-compare__card mbrref-compare__card--to">
              <span className="mbrref-compare__label">目标预览方案</span>
              <strong>
                {preview.toPlan.name} · {billingCycleLabel(preview.toCycle)}
              </strong>
              <span className="mbrref-compare__price">{preview.toPriceLabel}</span>
              <span className="mbrref-compare__meta">{preview.toPointsLabel}</span>
            </div>
          </div>

          <div className="mbrref-diff-grid">
            <div className="mbrref-diff-block mbrref-diff-block--add">
              <h3>
                <Sparkles size={13} /> 将新增 / 提升的权益
              </h3>
              {preview.addedFeatures.length > 0 ? (
                <ul>
                  {preview.addedFeatures.map((feature) => (
                    <li key={feature}>
                      <Check size={12} /> {feature}
                    </li>
                  ))}
                </ul>
              ) : preview.kind === 'downgrade' ? (
                <p>目标方案不包含新增或提升的示例权益，请重点核对右侧不再保留的当前示例权益。</p>
              ) : (
                <p>方案主权益条目保持不变，仅计费周期与展示价格变化（示例）。</p>
              )}
              {preview.pointsDelta !== 0 ? (
                <p className="mbrref-diff-note">
                  每月示例积分 {preview.pointsDelta > 0 ? '+' : ''}
                  {formatPointsCount(preview.pointsDelta)} 点。
                </p>
              ) : null}
            </div>

            <div className="mbrref-diff-block mbrref-diff-block--remove">
              <h3>
                <Info size={13} /> 变更与注意事项
              </h3>
              {preview.removedFeatures.length > 0 ? (
                <>
                  <p>切换后不再包含以下当前示例权益：</p>
                  <ul>
                    {preview.removedFeatures.map((feature) => (
                      <li key={feature}>
                        <X size={12} /> {feature}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>不会移除当前方案已包含的示例权益。</p>
              )}
              <p className="mbrref-diff-note">{preview.effectiveNote}</p>
            </div>
          </div>

          <div className="mbrref-confirm-preview__actions">
            <button
              type="button"
              className="mbrref-btn mbrref-btn--outline"
              onClick={() => dispatch({ type: 'reset-selection' })}
            >
              <RotateCcw size={14} /> 恢复当前方案
            </button>
            <button
              type="button"
              className="mbrref-btn mbrref-btn--primary"
              onClick={handleOpenConfirm}
            >
              <ShieldCheck size={14} /> 确认切换预览
            </button>
          </div>
        </section>
      ) : state.lastSwitchPreview ? (
        <div className="mbrref-result-banner" role="status" data-testid="membership-switch-result">
          <span className="mbrref-result-banner__icon" aria-hidden="true">
            <Check size={18} />
          </span>
          <div className="mbrref-result-banner__copy">
            <strong>切换预览已生成（仅本页示例）</strong>
            <p>
              当前示例方案已更新为「{planById(state.lastSwitchPreview.planId).name} ·{' '}
              {billingCycleLabel(state.lastSwitchPreview.billingCycle)}」。未创建订单、未发起支付或扣费，也未改动真实权益。
            </p>
          </div>
          <button type="button" className="mbrref-btn mbrref-btn--outline mbrref-btn--sm" onClick={handleResetPreview}>
            <RotateCcw size={13} /> 恢复初始示例
          </button>
        </div>
      ) : (
        <div className="mbrref-hint-banner" role="status" data-testid="membership-hint-banner">
          <Info size={16} />
          <p>当前已是所选示例方案。选择其他方案或切换预览计费周期，即可查看切换确认预览。</p>
        </div>
      )}

      <section className="mbrref-card mbrref-benefits-card" aria-label="会员权益与对比表">
        <div className="mbrref-section-head">
          <div>
            <h2 className="mbrref-section-heading">会员权益</h2>
            <p className="mbrref-section-desc">
              权益说明与对比表均为虚构示例，按创作额度、专业工具、素材空间与服务支持展示。
            </p>
          </div>
          <span className="mbrref-chip">权益对比示例</span>
        </div>

        <div className="mbrref-highlight-grid">
          {MEMBERSHIP_BENEFIT_HIGHLIGHTS.map((item, index) => {
            const Icon = BENEFIT_ICONS[index % BENEFIT_ICONS.length] ?? Sparkles
            return (
              <article key={item.id} className="mbrref-highlight">
                <span className="mbrref-highlight__icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            )
          })}
        </div>

        <div className="mbrref-table-wrap">
          <table className="mbrref-table" aria-label="会员方案权益对比表">
            <thead>
              <tr>
                <th scope="col">权益项</th>
                {MEMBERSHIP_PLANS.map((plan) => {
                  const isCurrent = plan.id === state.currentPlanId
                  const isSelected = plan.id === state.selectedPlanId
                  return (
                    <th
                      key={plan.id}
                      scope="col"
                      className={`${isCurrent ? 'is-current' : ''}${isSelected ? ' is-selected' : ''}`.trim() || undefined}
                    >
                      <span>{plan.name}</span>
                      {isCurrent ? <small>当前示例</small> : null}
                      {isSelected && !isCurrent ? <small>预览选中</small> : null}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {PLAN_BENEFIT_ROWS.map((row) => (
                <tr key={row.id}>
                  <th scope="row">
                    <span>{row.name}</span>
                    <small>{row.hint}</small>
                  </th>
                  {PLAN_ORDER.map((planId) => {
                    const isCurrent = planId === state.currentPlanId
                    const isSelected = planId === state.selectedPlanId
                    return (
                      <td
                        key={planId}
                        className={`${isCurrent ? 'is-current' : ''}${isSelected ? ' is-selected' : ''}`.trim() || undefined}
                      >
                        {row.values[planId]}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mbrref-footnote">
          权益、额度、设备数与服务描述仅为界面展示，不构成真实服务承诺；高亮列仅表示当前示例方案与预览选中方案。
        </p>
      </section>

      <section className="mbrref-card mbrref-recharge-card" aria-label="积分加购示例">
        <div className="mbrref-section-head">
          <div>
            <h2 className="mbrref-section-heading">积分充值与加购</h2>
            <p className="mbrref-section-desc">
              原版充值区域改为本地示例积分包卡片，选择后只高亮本页卡片；不加载嵌入页面、二维码、外链或支付通道。
            </p>
          </div>
          <span className="mbrref-chip">本地示例积分包</span>
        </div>

        <div className="mbrref-recharge-grid">
          {RECHARGE_PACKS.map((pack) => {
            const selected = state.selectedPackId === pack.id
            return (
              <article
                key={pack.id}
                className={`mbrref-pack${selected ? ' is-selected' : ''}`}
                data-testid={`membership-pack-${pack.id}`}
                data-selected={selected ? 'true' : 'false'}
              >
                <div className="mbrref-pack__head">
                  <h3>{pack.name}</h3>
                  {pack.tag ? <span className="mbrref-chip mbrref-chip--recommend">{pack.tag}</span> : null}
                </div>
                <div className="mbrref-pack__points">
                  <strong>{formatPointsCount(pack.points)}</strong>
                  <span>示例积分</span>
                </div>
                <span className="mbrref-pack__bonus">
                  {pack.bonusPoints > 0 ? `另赠 ${formatPointsCount(pack.bonusPoints)} 积分（示例）` : '无赠送积分'}
                </span>
                <p className="mbrref-pack__hint">{pack.hint}</p>
                <div className="mbrref-pack__foot">
                  <span className="mbrref-pack__price">{formatCurrency(pack.price)}</span>
                  <button
                    type="button"
                    className={`mbrref-btn mbrref-btn--sm ${selected ? 'mbrref-btn--primary' : 'mbrref-btn--outline'}`}
                    aria-pressed={selected}
                    onClick={() => handleSelectRechargePack(pack)}
                  >
                    {selected ? '已选 · 仅示例' : '选择此积分包'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>

        <div className="mbrref-inline-note">
          <Info size={15} />
          <span>{MEMBERSHIP_SAMPLE_CURRENT.autoRenewLabel} 积分包与方案选择不会生成真实订单或扣费。</span>
        </div>
      </section>

      <footer className="mbrref-footer">
        <span className="mbrref-footer__badge">{UI_REFERENCE_LABEL}</span>
        <span>{previewFooterNote('zh-CN')}</span>
      </footer>

      {state.confirmOpen && switchable ? (
        <div className="mbrref-modal-backdrop" role="presentation">
          <div
            className="mbrref-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mbrref-confirm-title"
            aria-describedby="mbrref-confirm-desc"
            data-testid="membership-confirm-modal"
          >
            <div className="mbrref-modal__head">
              <span className="mbrref-modal__icon" aria-hidden="true">
                <ShieldCheck size={21} />
              </span>
              <div className="mbrref-modal__head-copy">
                <h2 id="mbrref-confirm-title">确认切换会员方案（预览）</h2>
                <p id="mbrref-confirm-desc">请再次核对目标方案与计费周期，下方操作仅更新本页示例状态。</p>
              </div>
              <button
                type="button"
                className="mbrref-icon-btn"
                aria-label="关闭确认弹层"
                onClick={() => dispatch({ type: 'close-confirm' })}
              >
                <X size={15} />
              </button>
            </div>

            <dl className="mbrref-modal__summary">
              <div>
                <dt>当前方案</dt>
                <dd>
                  {preview.fromPlan.name} · {billingCycleLabel(preview.fromCycle)}
                </dd>
              </div>
              <div>
                <dt>目标方案</dt>
                <dd>
                  <strong>
                    {preview.toPlan.name} · {billingCycleLabel(preview.toCycle)}
                  </strong>
                </dd>
              </div>
              <div>
                <dt>预览价格（示例）</dt>
                <dd>{preview.toPriceLabel}</dd>
              </div>
              <div>
                <dt>每月积分（示例）</dt>
                <dd>{preview.toPointsLabel}</dd>
              </div>
            </dl>

            <div className="mbrref-modal__warning">
              <Info size={15} />
              <p>
                本页为 UI 预览：点击确认不会发起真实支付、扣款或自动续费，也不会创建真实订单、二维码或变更真实会员权益。
              </p>
            </div>

            <div className="mbrref-modal__actions">
              <button
                type="button"
                className="mbrref-btn mbrref-btn--outline"
                onClick={() => dispatch({ type: 'close-confirm' })}
              >
                取消
              </button>
              <button
                type="button"
                className="mbrref-btn mbrref-btn--primary"
                data-testid="membership-confirm-submit"
                onClick={handleConfirmSwitch}
              >
                <Check size={14} /> 确认切换（仅预览）
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
