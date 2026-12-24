/**
 * Read-only native auto-memory evidence fragments shared by the main panel
 * and the official session-panel activity views.
 *
 * Stage names stay strictly apart: retrieved / assembled / carried /
 * referenced are never promoted into one another here.
 */
import {
  AUTO_AGGREGATE_LABEL,
  AUTO_AGGREGATE_TONE,
  AUTO_KIND_LABEL,
  AUTO_REASON_LABEL,
  AUTO_STAGE_LABEL,
  AUTO_STAGE_TONE,
} from './labels'
import { Badge } from './primitives'

export function AutoReasonCode({ code }: { code?: string | null }) {
  if (!code) return null
  const known = Object.prototype.hasOwnProperty.call(AUTO_REASON_LABEL, code)
  return (
    <>
      {known ? AUTO_REASON_LABEL[code] : code}
      {known ? <code className="nwm-auto-code"> {code}</code> : null}
    </>
  )
}

export function AutoTurnItems({ turn, emptyHint }: { turn: any; emptyHint: string }) {
  const items: any[] = Array.isArray(turn?.items) ? turn.items.filter((item: any) => item && typeof item === 'object') : []
  if (items.length === 0) return <p className="nwm-auto-empty-line">{emptyHint}</p>
  return (
    <ul className="nwm-auto-items" data-nwm-auto-items="">
      {items.map((item: any, index: number) => {
        const chars = Number.isFinite(Number(item.chars)) ? Number(item.chars) : 0
        return (
          <li
            key={`${item.kind ?? 'item'}:${item.id ?? index}:${index}`}
            className="nwm-auto-item"
            data-nwm-auto-item={item.kind ?? 'unknown'}
            data-nwm-item-id={item.id ?? ''}
            data-nwm-item-stage={item.stage ?? ''}
          >
            <div className="nwm-auto-item__head">
              <Badge tone={AUTO_STAGE_TONE[item.stage] ?? 'neutral'}>
                <span data-nwm-item-stage-label="">{AUTO_STAGE_LABEL[item.stage] ?? item.stage ?? '—'}</span>
              </Badge>
              <span className="nwm-auto-item__title">{item.title || item.id || '未命名条目'}</span>
            </div>
            <div className="nwm-auto-item__meta">
              <span>{AUTO_KIND_LABEL[item.kind] ?? item.kind ?? '条目'}</span>
              <span data-nwm-item-chars={chars}>{chars} 字符</span>
              {item.stale === true ? <Badge tone="warn">来源已失效</Badge> : null}
              {item.needsReview === true ? <Badge tone="warn">待复核</Badge> : null}
              {item.referenced === true ? <Badge tone="ok">回答已引用</Badge> : null}
            </div>
            {item.rel ? <code className="nwm-auto-item__id">{item.rel}</code> : null}
          </li>
        )
      })}
    </ul>
  )
}

export function AutoOutcomeNote({ turn }: { turn: any }) {
  const outcome = turn?.recallOutcome
  if (outcome === 'paused') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--warn" data-nwm-reason="outcome" data-nwm-outcome-reason="paused">
        本轮已暂停（本次不用）：未召回、未生成摘记、未归集。
      </div>
    )
  }
  if (outcome === 'skipped') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--muted" data-nwm-reason="outcome" data-nwm-outcome-reason="skipped">
        本轮已跳过自动记忆：未纳入子代理/回放/未认领等不适用轮次。
      </div>
    )
  }
  if (outcome === 'disabled') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--muted" data-nwm-reason="outcome" data-nwm-outcome-reason="disabled">
        本轮自动召回已关闭（长期设置 autoRecall=false）。
      </div>
    )
  }
  if (outcome === 'degraded') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--danger" role="status" data-nwm-reason="outcome" data-nwm-outcome-reason="degraded">
        本轮自动记忆降级：未阻断正常对话，本轮没有携带记忆；请查看结束原因或稍后重试下一轮。
      </div>
    )
  }
  if (outcome === 'empty') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--muted" data-nwm-reason="outcome" data-nwm-outcome-reason="empty">
        本轮检索无命中，未组装也未携带任何条目。
      </div>
    )
  }
  return null
}

export function AutoAggregateLine({ aggregate, compact = true }: { aggregate: any; compact?: boolean }) {
  if (!aggregate || typeof aggregate !== 'object') {
    return <span className="nwm-auto-muted">尚无归集记录</span>
  }
  const state = String(aggregate.state ?? 'not_requested')
  return (
    <span className="nwm-auto-aggregate">
      <Badge tone={AUTO_AGGREGATE_TONE[state] ?? 'neutral'}>
        <span data-nwm-aggregate-state={state}>{AUTO_AGGREGATE_LABEL[state] ?? state}</span>
      </Badge>
      {aggregate.reason ? (
        <span className="nwm-auto-muted" data-nwm-aggregate-reason={aggregate.reason}>
          {' '}
          原因：<AutoReasonCode code={aggregate.reason} />
        </span>
      ) : null}
      {!compact && aggregate.rel ? (
        <code className="nwm-auto-item__id" data-nwm-aggregate-rel={aggregate.rel}>
          {aggregate.rel}
        </code>
      ) : null}
    </span>
  )
}
