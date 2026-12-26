/**
 * 三阶段产品分析的紧凑摘要入口。
 *
 * 只展示调用方传入的真实阶段状态与原文摘录；不保存第二份分析状态，
 * 点击后由页面切换到原阶段详情。
 */
import { AlertTriangle } from 'lucide-react'
import { Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { AnalysisStep } from './types.ts'

export interface ProductStageSummary {
  readonly step: AnalysisStep
  readonly title: string
  readonly stateLabel: string
  readonly stateTone: 'ok' | 'draft' | 'warn' | 'empty'
  readonly excerpt: string
  readonly active: boolean
  readonly locked: boolean
  readonly gateMessage?: string
  readonly prevStep?: AnalysisStep
  readonly prevLabel?: string
  /** 三份独立档案的导出/归档入口；未产出的档案只显示“未产出”，不提供假操作。 */
  readonly produced?: boolean
  readonly confirmed?: boolean
  readonly exportLabel?: string
  readonly archived?: boolean
  readonly archiveLabel?: string
  readonly onExport?: () => void
  readonly onArchive?: () => void
}

export function ProductStageSummaries(props: {
  readonly items: readonly ProductStageSummary[]
  readonly onOpen: (step: AnalysisStep) => void
  readonly onOpenPrev: (step: AnalysisStep) => void
}) {
  const { items, onOpen, onOpenPrev } = props
  return (
    <div className="ph-summaryGrid" data-product-summaries="">
      {items.map((item) => {
        const stateId = item.step === 0 ? 'knowledge' : item.step === 1 ? 'insights' : 'selling-points'
        return (
          <article
            key={item.step}
            className={`ph-summaryCard is-${item.stateTone}${item.locked ? ' is-locked' : ''}${item.active ? ' is-active' : ''}`}
            data-product-summary-active={item.active ? 'true' : undefined}
            data-product-summary={item.step}
            data-product-summary-state={item.stateTone}
            data-product-summary-key={stateId}
          >
            <Pressable
              className="ph-summaryMain"
              onClick={() => onOpen(item.step)}
              aria-current={item.active ? 'step' : undefined}
              data-product-summary-open={item.step}
            >
              <span className="ph-summaryTop">
                <span className="ph-summaryIndex">
                  <span className="ph-summaryNum" aria-hidden="true">
                    {String(item.step + 1).padStart(2, '0')}
                  </span>
                  <span className="ph-summaryIndexText">阶段 {item.step + 1}</span>
                </span>
                <span className={`ph-state is-${item.stateTone}`} data-product-summary-chip={item.step}>
                  {item.stateLabel}
                </span>
              </span>
              <strong className="ph-summaryTitle">{item.title}</strong>
              <span className="ph-summaryExcerpt">{item.excerpt}</span>
              <span className="ph-summaryMore">
                {item.locked ? '需先完成上一阶段' : item.active ? '详情已在下方展开' : '查看阶段详情 →'}
              </span>
            </Pressable>
            {item.locked && item.gateMessage ? (
              <p className="ph-summaryGate" role="note" data-product-summary-gate={item.step}>
                <AlertTriangle size={13} aria-hidden="true" />
                <span>{item.gateMessage}</span>
                {item.prevStep !== undefined && item.prevLabel ? (
                  <Pressable
                    className="ph-summaryGateBtn"
                    onClick={() => onOpenPrev(item.prevStep as AnalysisStep)}
                    data-product-summary-prev={item.step}
                  >
                    {item.prevLabel}
                  </Pressable>
                ) : null}
              </p>
            ) : null}
            <div className="ph-summaryActions" data-product-artifact-link={stateId}>
              {item.onExport ? (
                <Pressable
                  className="ph-summaryAction"
                  onClick={item.onExport}
                  data-product-artifact-export={stateId}
                  data-product-artifact-export-state={item.confirmed ? 'confirmed' : 'unconfirmed'}
                >
                  {item.exportLabel ?? (item.confirmed ? '导出 Markdown' : '导出未确认草稿')}
                </Pressable>
              ) : null}
              {item.onArchive ? (
                <Pressable
                  className="ph-summaryAction"
                  onClick={item.onArchive}
                  data-product-artifact-archive={stateId}
                >
                  {item.archived ? '更新归档…' : '归档入库…'}
                </Pressable>
              ) : null}
              <span
                className={`ph-summaryArchive${item.archived ? ' is-ok' : ''}`}
                data-product-artifact-archive-state={stateId}
                title={item.archived ? '已由你显式归档并回读验证' : '尚未归档入库'}
              >
                {item.produced === false
                  ? '未产出'
                  : (item.archiveLabel ?? (item.archived ? '已入库' : '未入库'))}
              </span>
            </div>
          </article>
        )
      })}
    </div>
  )
}
