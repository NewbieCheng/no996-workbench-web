/** Official session-panel activity rows and detail surfaces. Views only read
 * the per-session store and call its existing mutation functions. */
import { IconPauseOutlineRegular, IconPlayOutlineRegular, IconRightUpOutlineRegular, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { Button, Pressable, Switch } from '../../../../../shared/workbench-ui/client/ui'
import { AUTO_OUTCOME_LABEL, AUTO_OUTCOME_TONE, AUTO_STATUS_LABEL, AUTO_STATUS_TONE } from './labels'
import { autoTurnTimestamp, collectReviewSources, formatTime, latestAutoTurn, reviewSourceBadge, sortedAutoTurns } from './auto-model'
import { AutoAggregateLine, AutoOutcomeNote, AutoReasonCode, AutoTurnItems } from './auto-views'
import { AutoStageChain } from './panel-views'
import { Badge } from './primitives'
import { AutoMemoryDetailView, LegacyDetailView, NotesDetailView, PendingDetailView, RecallActivityContentView, ReceiptsDetailView, ScopeDetailView } from './activity-detail-views'
import { useMemorySessionState, pauseMemorySession, refreshMemorySession, restoreMemorySessionSource, setMemorySessionAggregate } from './session-store'
import type { MemoryIntent } from './types'
export function MemoryAutoActions({ sessionId, itemId }: { sessionId?: string; itemId?: string }) {
  const state = useMemorySessionState(sessionId)
  if (itemId === 'pending') {
    // The activity actions slot replaces the native goto fallback for every
    // row in this activity, so draw the same trailing navigation arrow for the
    // clickable pending row ourselves.
    if (state.phase === 'ready' && !state.snapshotError && state.pendingCount !== null) {
      return (
        <span className="nwm-act-goto" data-activity-action="goto" aria-hidden="true">
          <IconRightUpOutlineRegular size={14} />
        </span>
      )
    }
    return null
  }
  if (itemId !== 'auto') return null
  const auto = state.auto
  const paused = auto?.paused === true
  const canToggle = state.phase === 'ready' && !!auto
  const busy = state.pauseBusy
  const label = paused ? '恢复本轮' : '暂停本次'
  return (
    <span className="nwm-act-actions" data-workbench-memory-summary="" data-nwm-side-state={state.phase} data-nwm-paused={paused ? 'true' : 'false'}>
      {canToggle ? (
        <span data-nwm-side="pause">
          <Tooltip label={label} side="top" delayMs={300} portal maxWidth={180}>
            <Pressable
              className="nwm-act-icon-btn"
              data-nwm-side-action="pause"
              aria-pressed={paused}
              aria-label={paused ? '记忆已暂停（本次不用），点击恢复本轮自动记忆' : '暂停本次自动记忆（本轮与下一轮）'}
              disabled={busy}
              onClick={() => void pauseMemorySession(sessionId)}
            >
              {paused ? <IconPlayOutlineRegular size={14} /> : <IconPauseOutlineRegular size={14} />}
            </Pressable>
          </Tooltip>
        </span>
      ) : null}
    </span>
  )
}

function AutoMemoryDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <AutoMemoryDetailView state={state} onRefresh={() => refreshMemorySession(sessionId)} />
}

function NotesDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <NotesDetailView state={state} />
}

function ReceiptsDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <ReceiptsDetailView state={state} />
}

function AggregateDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  const auto = state.auto
  const aggregateEnabled = auto?.aggregateEnabled === true
  const latestTurn = latestAutoTurn(auto?.turns)
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="aggregate">
      <div className="nwm-side__row">
        <span>本会话归集</span>
        <span data-nwm-aggregate-enabled={aggregateEnabled ? 'true' : 'false'}>
          {aggregateEnabled ? '已开启' : '未开启（默认关闭）'}
        </span>
      </div>
      <div className="nwm-side__row">
        <span>最新一轮聚合</span>
        <span>
          <AutoAggregateLine aggregate={latestTurn?.aggregate} compact={false} />
        </span>
      </div>
      {auto?.settings?.autoAggregate === false ? (
        <p className="nwm-side__footnote">
          全局“允许归集”默认关闭；即使本会话开启，也需在「记忆 → 召回记录 → 自动记忆设置」中允许才会写入知识库 03 收集箱待确认引用。
        </p>
      ) : null}
      {aggregateEnabled && auto?.knowledgeAvailable !== true ? (
        <div className="nwm-side__warn">
          知识库当前不可用：本轮会记为不可归集或跳过，不偷偷补传或写入正式资料。
        </div>
      ) : null}
      <div className="nwm-side__switch" data-nwm-side-control="aggregate">
        <Switch
          checked={aggregateEnabled}
          onChange={(next) => void setMemorySessionAggregate(sessionId, next)}
          label="归集到知识库（仅本会话）"
          disabled={!auto || state.aggregateBusy || !sessionId}
        />
        <span>{state.aggregateBusy ? '保存中…' : '归集到知识库（本会话）'}</span>
      </div>
      {state.aggregateError ? (
        <div className="nwm-side__error" role="alert" data-nwm-side-error="aggregate">
          <p>保存归集开关失败：{state.aggregateError}</p>
        </div>
      ) : null}
    </div>
  )
}

function SourcesDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  const reviewSources = collectReviewSources(state.auto)
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="sources-review">
      {reviewSources.length === 0 ? (
        <p className="nwm-side__muted">暂无待复核、已失效或不可用的知识源。</p>
      ) : (
        <ul className="nwm-side__items">
          {reviewSources.slice(0, 5).map((source: any, index: number) => {
            const busyKey = `${source.sourceKey ?? ''}|${source.id ?? ''}|${source.rel ?? ''}|${index}`
            const restoreRef = String(source.sourceKey ?? source.id ?? source.rel ?? '').trim()
            const busy = state.restoreBusy === busyKey
            return (
              <li
                key={`${source.id ?? source.rel ?? index}:${index}`}
                data-nwm-review-source={source.id ?? source.rel ?? ''}
                data-nwm-review-state={source.state ?? ''}
              >
                <div className="nwm-side__badges">
                  <Badge tone="warn">{reviewSourceBadge(source)}</Badge>
                  <span className="nwm-auto-item__title">{source.title || source.rel || source.id}</span>
                </div>
                {source.reason ? (
                  <span className="nwm-side__reason">
                    原因：<AutoReasonCode code={source.reason} />
                  </span>
                ) : null}
                {source.rel ? <span className="nwm-side__footnote">{source.rel}</span> : null}
                <div className="nwm-side__restore-row">
                  <Button
                    variant="secondary"
                    size="sm"
                    data-nwm-action="restore-source"
                    data-nwm-restore-ref={restoreRef || undefined}
                    data-nwm-restore-busy={busy ? '' : undefined}
                    aria-label={`重新确认知识源 ${source.title || source.rel || source.id || restoreRef}`}
                    disabled={state.restoreBusy !== null || !restoreRef}
                    onClick={() => void restoreMemorySessionSource(sessionId, source, busyKey)}
                  >
                    {busy ? '重新确认中…' : '重新确认'}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {reviewSources.length > 5 ? (
        <p className="nwm-side__footnote">仅显示前 5 条，共 {reviewSources.length} 条。</p>
      ) : null}
      {state.restoreError ? (
        <div className="nwm-side__error" role="alert" data-nwm-side-error="restore" data-nwm-restore-error="">
          <p>{state.restoreError}</p>
        </div>
      ) : null}
    </div>
  )
}

function ScopeDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <ScopeDetailView state={state} />
}

function LegacyDetail({ sessionId }: { sessionId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <LegacyDetailView state={state} />
}

export function MemoryActivityContent({ sessionId, itemId, openMain }: { sessionId?: string; itemId?: string; openMain?: (intent: MemoryIntent) => void }) {
  if (itemId === 'auto') return <AutoMemoryDetail sessionId={sessionId} />
  if (itemId === 'aggregate') return <AggregateDetail sessionId={sessionId} />
  if (itemId === 'scope') return <ScopeDetail sessionId={sessionId} />
  if (itemId === 'notes') return <NotesDetail sessionId={sessionId} />
  if (itemId === 'receipts') return <ReceiptsDetail sessionId={sessionId} />
  if (itemId === 'sources') return <SourcesDetail sessionId={sessionId} />
  if (itemId === 'legacy') return <LegacyDetail sessionId={sessionId} />
  if (itemId === 'pending') {
    return (
      <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="pending">
        <PendingDetail sessionId={sessionId} openMain={openMain} />
      </div>
    )
  }
  return null
}

function PendingDetail({ sessionId, openMain }: { sessionId?: string; openMain?: (intent: MemoryIntent) => void }) {
  const state = useMemorySessionState(sessionId)
  return <PendingDetailView state={state} sessionId={sessionId} openMain={openMain} />
}

export function RecallActivityContent({ sessionId, itemId }: { sessionId?: string; itemId?: string }) {
  const state = useMemorySessionState(sessionId)
  return <RecallActivityContentView state={state} itemId={itemId} />
}

export function RunActivityContent({ sessionId, itemId, openMain }: { sessionId?: string; itemId?: string; openMain?: (intent: MemoryIntent) => void }) {
  const state = useMemorySessionState(sessionId)
  const turns = sortedAutoTurns(state.auto)
  const turn = turns.find((candidate: any, index: number) => String(candidate.turnKey || `run-${index}`) === itemId)
  if (!turn) return null
  return (
    <div
      className="nwm-side nwm-act-detail wb-ui"
      data-nwm-side="auto-turn"
      data-nwm-turn-key={turn.turnKey ?? undefined}
      data-nwm-auto-status={turn.status ?? undefined}
      data-nwm-auto-outcome={turn.recallOutcome ?? undefined}
    >
      <div className="nwm-side__badges">
        <Badge tone={AUTO_STATUS_TONE[turn.status] ?? 'neutral'}>
          <span data-nwm-turn-status="">{AUTO_STATUS_LABEL[turn.status] ?? turn.status ?? '—'}</span>
        </Badge>
        {turn.recallOutcome ? (
          <Badge tone={AUTO_OUTCOME_TONE[turn.recallOutcome] ?? 'neutral'}>
            <span data-nwm-turn-outcome="">召回 {AUTO_OUTCOME_LABEL[turn.recallOutcome] ?? turn.recallOutcome}</span>
          </Badge>
        ) : null}
        <span className="nwm-side__muted" data-nwm-turn-time="">
          {formatTime(autoTurnTimestamp(turn))}
        </span>
      </div>
      <AutoStageChain turn={turn} />
      <AutoOutcomeNote turn={turn} />
      {turn.completedReason ? (
        <div className="nwm-side__reason" data-nwm-reason="completed">
          结束原因：<AutoReasonCode code={turn.completedReason} />
        </div>
      ) : null}
      {turn.paused === true && turn.recallOutcome !== 'paused' ? (
        <div className="nwm-auto-reason nwm-auto-reason--warn">本轮因“本次不用”而暂停，未召回、未记短摘记、未归集。</div>
      ) : null}
      <AutoTurnItems turn={turn} emptyHint="本轮没有条目进入检索/组装/携带阶段。" />
      <div className="nwm-side__footnote">
        阶段按真实记录分别计数：已组装不等于实际携带，回答引用只计显式引用。
        {turn.turn ? ` 轮次 ${turn.turn}。` : ''}
      </div>
      {openMain ? (
        <div className="nwm-side__actions">
          <Button
            variant="secondary"
            size="sm"
            data-nwm-side-action="provenance"
            onClick={() =>
              openMain({
                kind: 'provenance',
                conversationId: sessionId ?? null,
                traceId: turn.traceId ?? null,
                turnKey: turn.turnKey ?? null,
              })
            }
          >
            查看依据
          </Button>
        </div>
      ) : null}
    </div>
  )
}
