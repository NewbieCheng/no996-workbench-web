/**
 * 三阶段连续路线导航：按真实阶段状态展示 01 → 02 → 03 的顺序与门禁。
 * 点击只调用页面原有 onOpen（仍由页面校验确认门禁），不改变执行或确认规则。
 */
import { ArrowRight, Check, Lock } from 'lucide-react'
import { Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { ANALYSIS_STEP_LABELS } from '../options.ts'
import type { ProductStageSummary } from '../summary-cards.tsx'
import type { AnalysisStep } from '../types.ts'

const ROUTE_STEPS: readonly AnalysisStep[] = [0, 1, 2]

export function ProductStageRoute(props: {
  readonly items: readonly ProductStageSummary[]
  readonly onOpen: (step: AnalysisStep) => void
}) {
  const { items, onOpen } = props
  const byStep = new Map(items.map((item) => [item.step, item]))
  return (
    <section className="ph-route" aria-label="三阶段分析路线">
      <header className="ph-sectionHead">
        <div>
          <p className="ph-overline">
            <span>03</span> 三阶段路线 <i>／ ROUTE</i>
          </p>
          <h3 className="ph-sectionTitle">从母文档到核心卖点</h3>
        </div>
        <p className="ph-sectionNote">按顺序核对并确认，每一步确认后才解锁下一阶段；点击阶段查看真实内容与门禁。</p>
      </header>
      <ol className="ph-route__list">
        {ROUTE_STEPS.map((step) => {
          const item = byStep.get(step)
          const tone = item?.stateTone ?? 'empty'
          const stateLabel = item?.stateLabel ?? '待生成'
          const locked = Boolean(item?.locked)
          const active = Boolean(item?.active)
          const produced = Boolean(item?.produced)
          const StateIcon = tone === 'ok' ? Check : locked ? Lock : ArrowRight
          const hint = locked
            ? '完成并确认上一阶段后解锁'
            : active
              ? '当前查看的阶段 · 打开阶段详情'
              : produced
                ? '成果已产出 · 打开阶段详情'
                : '打开阶段详情'
          return (
            <li key={step} className="ph-route__item">
              <Pressable
                className={`ph-routeStep is-${tone}${locked ? ' is-locked' : ''}${active ? ' is-active' : ''}`}
                data-product-route-step={step}
                data-product-route-state={tone}
                data-product-route-locked={locked ? 'true' : undefined}
                data-product-route-active={active ? 'true' : undefined}
                aria-current={active ? 'step' : undefined}
                aria-label={`阶段 ${step + 1} ${ANALYSIS_STEP_LABELS[step]} · ${stateLabel}${locked ? ' · 尚未解锁' : ''}`}
                onClick={() => onOpen(step)}
              >
                <span className="ph-routeStep__top">
                  <span className="ph-routeStep__num" aria-hidden="true">
                    {String(step + 1).padStart(2, '0')}
                  </span>
                  <span className="ph-routeStep__index">阶段 {step + 1}</span>
                  <span className={`ph-routeStep__state is-${tone}`} data-product-route-chip={step}>
                    {stateLabel}
                  </span>
                </span>
                <strong className="ph-routeStep__title">{ANALYSIS_STEP_LABELS[step]}</strong>
                <span className="ph-routeStep__hint">
                  <StateIcon size={13} aria-hidden="true" />
                  <span>{hint}</span>
                </span>
              </Pressable>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
