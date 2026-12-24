/**
 * Read-only detail views rendered by the official session-panel activity
 * content slot (`记忆` / `召回`). They receive the shared session-store
 * snapshot as a prop and render real Host fields only — no fetching, no
 * optimistic state and no fabricated numbers.
 */
import { Button } from '../../../../../shared/workbench-ui/client/ui'
import {
  AUTO_KIND_LABEL,
  AUTO_NOTE_STATE_LABEL,
  AUTO_NOTE_STATE_TONE,
  AUTO_OUTCOME_LABEL,
  AUTO_OUTCOME_TONE,
  AUTO_STAGE_LABEL,
  OUTCOME_LABEL,
  OUTCOME_TONE,
} from './labels'
import {
  autoTurnTimestamp,
  describeScope,
  formatTime,
  latestAutoTurn,
  latestTurnItems,
  receiptAttachments,
  receiptEffectiveStatus,
  receiptFailureText,
  sortedAutoNotes,
  sortedAutoReceipts,
  truncate,
} from './auto-model'
import { AutoReasonCode } from './auto-views'
import { Badge } from './primitives'
import type { MemoryIntent, MemorySessionState } from './types'

export function AutoMemoryDetailView({ state, onRefresh }: { state: MemorySessionState; onRefresh?: () => void }) {
  if (state.phase === 'error') {
    return (
      <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="auto-error" role="alert">
        <div className="nwm-side__error" data-nwm-side-error="">
          <p>无法读取记忆状态：{state.error}</p>
          <Button variant="secondary" size="sm" data-nwm-side-action="refresh" onClick={() => onRefresh?.()}>
            重试
          </Button>
        </div>
      </div>
    )
  }
  if (!state.auto) {
    const error = state.autoError
    return (
      <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="auto-error" role={error ? 'alert' : 'status'}>
        {error ? (
          <div className="nwm-side__error" data-nwm-side-error="auto">
            <p>读取原生自动记忆失败：{error}</p>
            <Button variant="secondary" size="sm" data-nwm-side-action="refresh-auto" onClick={() => onRefresh?.()}>
              重试
            </Button>
          </div>
        ) : (
          <p className="nwm-side__muted">正在等待原生自动记忆状态…</p>
        )}
      </div>
    )
  }
  const auto = state.auto
  const paused = auto.paused === true
  const autoRecallOff = auto.settings?.autoRecall === false
  const nativeOnline = auto.native === true && auto.nativeTurnInjection === true
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="native-chain" data-nwm-native={nativeOnline ? 'online' : 'offline'}>
      <div className="nwm-side__badges">
        <Badge tone={nativeOnline ? 'ok' : 'warn'}>原生每轮注入 · {nativeOnline ? '在线' : '未生效'}</Badge>
        <Badge tone={autoRecallOff ? 'muted' : 'ok'}>自动召回 · {autoRecallOff ? '关闭' : '开启'}</Badge>
        <Badge tone={auto.knowledgeAvailable === true ? 'ok' : 'warn'}>知识库 · {auto.knowledgeAvailable === true ? '可用' : '不可用'}</Badge>
        {paused ? <Badge tone="warn">本次已暂停</Badge> : null}
      </div>
      {state.autoError ? (
        <div className="nwm-side__error" data-nwm-side-error="auto" role="alert">
          <p>读取原生自动记忆失败：{state.autoError}（当前显示上次成功读取的数据）</p>
          <Button variant="secondary" size="sm" data-nwm-side-action="refresh-auto" onClick={() => onRefresh?.()}>
            重试
          </Button>
        </div>
      ) : null}
      {state.pauseError ? (
        <div className="nwm-side__error" role="alert" data-nwm-side-error="pause">
          <p>暂停开关保存失败：{state.pauseError}</p>
        </div>
      ) : null}
      {paused ? (
        <div className="nwm-side__warn" data-nwm-side="paused" role="status">
          已暂停（本次不用）：本轮/下一轮不召回、不记短摘记、不归集；整轮结束后自动恢复开启，不删除历史。
        </div>
      ) : null}
      {!paused ? (
        <p className="nwm-side__footnote">
          暂停本轮及下一轮：不召回、不记短摘记、不归集；整轮结束后自动恢复开启，长期设置不变。
        </p>
      ) : null}
    </div>
  )
}

export function NotesDetailView({ state }: { state: MemorySessionState }) {
  const notes = sortedAutoNotes(state.auto)
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="notes">
      {notes.length === 0 ? (
        <p className="nwm-side__muted">暂无规则短摘记。仅成功完成的用户轮会异步生成目标/结果/未完成项；私有短期、可过期，不写正式记忆库。</p>
      ) : (
        <ul className="nwm-side__items">
          {notes.slice(0, 5).map((note: any, index: number) => {
            const noteState = typeof note.state === 'string' ? note.state : 'active'
            return (
              <li
                key={note.id ?? index}
                data-nwm-note-id={note.id ?? ''}
                data-nwm-note-state={noteState}
                data-nwm-note-needs-review={note.needsReview === true ? '' : undefined}
              >
                <div className="nwm-side__badges">
                  <Badge tone={AUTO_NOTE_STATE_TONE[noteState] ?? 'warn'}>{AUTO_NOTE_STATE_LABEL[noteState] ?? noteState}</Badge>
                  {note.needsReview === true && noteState !== 'needsReview' ? <Badge tone="warn">需人工复核</Badge> : null}
                  <span className="nwm-side__muted">
                    {formatTime(note.createdAt)} · 有效至 {formatTime(note.expiresAt)}
                  </span>
                </div>
                <div className="nwm-auto-note__row">
                  <span className="nwm-auto-note__key">目标</span>
                  <span data-nwm-note-goal="">{note.goal || '—'}</span>
                </div>
                <div className="nwm-auto-note__row">
                  <span className="nwm-auto-note__key">结果</span>
                  <span data-nwm-note-result="">{note.result || '—'}</span>
                </div>
                <div className="nwm-auto-note__row">
                  <span className="nwm-auto-note__key">未完成</span>
                  <span data-nwm-note-unfinished="">
                    {Array.isArray(note.unfinished) && note.unfinished.length > 0 ? note.unfinished.join('；') : '无'}
                  </span>
                </div>
                {Array.isArray(note.sources) && note.sources.length > 0 ? (
                  <div className="nwm-side__footnote">
                    来源：
                    {note.sources
                      .map((source: any) => source?.title || source?.rel || source?.id)
                      .filter(Boolean)
                      .slice(0, 4)
                      .join('、')}
                    {note.sources.length > 4 ? ` 等 ${note.sources.length} 项` : ''}
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      {notes.length > 5 ? <p className="nwm-side__footnote">仅显示最近 5 条，共 {notes.length} 条。</p> : null}
    </div>
  )
}

export function ReceiptsDetailView({ state }: { state: MemorySessionState }) {
  const receipts = sortedAutoReceipts(state.auto)
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="receipts">
      {receipts.length === 0 ? (
        <p className="nwm-side__muted">暂无绘图回执。仅以成功工具回执且带有真实附件引用记为已交付；失败原因可见，缺附件不算成功。</p>
      ) : (
        <ul className="nwm-side__items">
          {receipts.slice(0, 5).map((receipt: any, index: number) => {
            const effective = receiptEffectiveStatus(receipt)
            const attachments = receiptAttachments(receipt)
            const failure = receiptFailureText(receipt)
            const names = attachments
              .map((attachment: any) => attachment?.name || attachment?.ref)
              .filter(Boolean)
              .slice(0, 3)
              .map((name: any) => truncate(String(name), 60))
              .join('、')
            return (
              <li
                key={receipt.id ?? index}
                data-nwm-receipt-id={receipt.id ?? ''}
                data-nwm-receipt-status={effective}
                data-nwm-receipt-raw-status={receipt.status ?? ''}
                data-nwm-receipt-tool={receipt.toolName ?? ''}
              >
                <div className="nwm-side__badges">
                  <Badge tone={effective === 'delivered' ? 'ok' : 'danger'}>
                    <span data-nwm-receipt-label="">{effective === 'delivered' ? '已交付' : '失败'}</span>
                  </Badge>
                  <span className="nwm-auto-item__title">{receipt.toolName || 'codex_image_generate'}</span>
                  <span className="nwm-side__muted">{formatTime(receipt.createdAt)}</span>
                </div>
                {effective === 'delivered' ? (
                  <div className="nwm-side__footnote" data-nwm-receipt-attachments={attachments.length}>
                    真实附件 {attachments.length} 个{names ? `：${names}` : ''}
                  </div>
                ) : (
                  <div className="nwm-side__reason" data-nwm-receipt-failure="">
                    {failure ?? '未交付'}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {receipts.length > 5 ? <p className="nwm-side__footnote">仅显示最近 5 条，共 {receipts.length} 条。</p> : null}
    </div>
  )
}

export function ScopeDetailView({ state }: { state: MemorySessionState }) {
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="scope">
      {state.bindingError ? (
        <div className="nwm-side__muted" role="alert" data-nwm-side-error="binding">
          读取会话绑定失败：{state.bindingError}
        </div>
      ) : null}
      {!state.bindingUnavailable && !state.bindingError ? (
        state.binding ? (
          <>
            <div className="nwm-side__row">
              <span>范围</span>
              <span data-nwm-binding-scope="" data-nwm-binding-rev={state.binding.revision}>
                {describeScope(state.binding.scope)}
              </span>
            </div>
            <div className="nwm-side__footnote">
              绑定 rev {state.binding.revision} · 更新 {formatTime(state.binding.updatedAt)} · 只读
            </div>
          </>
        ) : (
          <div className="nwm-side__muted">尚无绑定记录（通用范围）</div>
        )
      ) : null}
      {state.bindingUnavailable ? (
        <div className="nwm-side__warn" data-nwm-side="unbindable">
          当前会话 ID 格式不受支持，无法绑定会话记忆作用域（不可绑定）。
        </div>
      ) : null}
    </div>
  )
}

export function LegacyDetailView({ state }: { state: MemorySessionState }) {
  const latestTrace = state.traces.length > 0 ? state.traces[0] : null
  const latestItems: any[] = latestTrace && Array.isArray(latestTrace.items) ? latestTrace.items : []
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="legacy-trace">
      <div className="nwm-side__legacy-body" data-nwm-side="trace">
        {state.traceError ? (
          <div className="nwm-side__muted" role="alert" data-nwm-side-error="trace">
            读取历史召回记录失败：{state.traceError}
          </div>
        ) : null}
        {state.bindingUnavailable ? (
          <p className="nwm-side__muted">会话 ID 格式不受支持，未查询该会话的旧引擎历史召回记录。</p>
        ) : null}
        {!state.bindingUnavailable && !state.traceError ? (
          latestTrace ? (
            <>
              <div className="nwm-side__badges">
                <Badge tone={OUTCOME_TONE[latestTrace.outcome] ?? 'neutral'}>
                  {OUTCOME_LABEL[latestTrace.outcome] ?? latestTrace.outcome}
                </Badge>
                <span className="nwm-side__muted" data-nwm-trace-time="">
                  {formatTime(latestTrace.createdAt)}
                </span>
              </div>
              <div className="nwm-side__stats" data-nwm-trace-id={latestTrace.traceId}>
                <span>
                  历史记录提供 <b data-nwm-provided-count="">{latestItems.length}</b> 条
                </span>
                <span>共 {state.traceTotal} 条历史记录</span>
              </div>
              {latestItems.length > 0 ? (
                <ul className="nwm-side__items">
                  {latestItems.map((item: any) => (
                    <li key={`${item.id}@${item.revision}`}>
                      <span className="nwm-side__item-title">
                        {item.title} <span className="nwm-side__muted">V{item.revision}</span>
                      </span>
                      {Array.isArray(item.reasons) && item.reasons.length > 0 ? (
                        <span className="nwm-side__reason">依据：{item.reasons.join('；')}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="nwm-side__muted">该历史记录没有提供的条目。</p>
              )}
              <p className="nwm-side__footnote">来自旧引擎历史审计记录，仅作历史参考；当前轮次真实证据以「运行」为准。</p>
            </>
          ) : (
            <p className="nwm-side__muted" data-nwm-side="trace-empty">
              暂无该会话的旧引擎历史召回记录。
            </p>
          )
        ) : null}
      </div>
    </div>
  )
}

export function PendingDetailView({
  state,
  sessionId,
  openMain,
}: {
  state: MemorySessionState
  sessionId?: string
  openMain?: (intent: MemoryIntent) => void
}) {
  return (
    <div>
      {state.snapshotError ? (
        <div className="nwm-side__muted" role="alert" data-nwm-side-error="pending">
          读取待审提案失败：{state.snapshotError}
        </div>
      ) : null}
      {state.pendingCount !== null ? (
        <div className="nwm-side__row">
          <span>待确认</span>
          <span>
            <b data-nwm-pending-count="">{state.pendingCount}</b> 条
          </span>
        </div>
      ) : null}
      {openMain ? (
        <div className="nwm-side__actions">
          <Button variant="secondary" size="sm" data-nwm-side-action="pending" onClick={() => openMain({ kind: 'pending' })}>
            打开待审提案
          </Button>
        </div>
      ) : null}
      <p className="nwm-side__footnote">当前会话 ID：{sessionId || '—'}</p>
    </div>
  )
}

export function RecallActivityContentView({ state, itemId }: { state: MemorySessionState; itemId?: string }) {
  const latest = latestAutoTurn(state.auto?.turns)
  const items = latestTurnItems(state.auto)
  const index = itemId && itemId.startsWith('recall-') ? Number(itemId.slice('recall-'.length)) : -1
  const item = index >= 0 ? items[index] : undefined
  if (!latest || !item) return null
  const kindLabel = AUTO_KIND_LABEL[item.kind] ?? '条目'
  const chars = Number.isFinite(Number(item.chars)) ? Number(item.chars) : 0
  const stageFull = AUTO_STAGE_LABEL[item.stage] ?? item.stage ?? '已检索'
  return (
    <div className="nwm-side nwm-act-detail wb-ui" data-nwm-side="recall-item">
      <div className="nwm-side__row">
        <span>标题</span>
        <span>{item.title || item.rel || item.id || '未命名条目'}</span>
      </div>
      <div className="nwm-side__row">
        <span>类型</span>
        <span>{kindLabel}</span>
      </div>
      <div className="nwm-side__row">
        <span>阶段</span>
        <span>
          {stageFull}
          {item.referenced === true ? ' · 回答已引用' : ''}
          {item.stale === true ? ' · 来源已失效' : ''}
          {item.needsReview === true ? ' · 待复核' : ''}
        </span>
      </div>
      <div className="nwm-side__row">
        <span>大小</span>
        <span>{chars} 字符</span>
      </div>
      {item.rel || item.id ? (
        <div className="nwm-side__row">
          <span>来源</span>
          <span>
            <code className="nwm-auto-code">{item.rel || item.id}</code>
          </span>
        </div>
      ) : null}
      {item.reason ? (
        <div className="nwm-side__row">
          <span>原因</span>
          <span>
            <AutoReasonCode code={item.reason} />
          </span>
        </div>
      ) : null}
      <p className="nwm-side__footnote">{latest.turn ? `来自第 ${latest.turn} 轮原生自动记忆 · ${formatTime(autoTurnTimestamp(latest))}` : `来自最新一轮原生自动记忆 · ${formatTime(autoTurnTimestamp(latest))}`}</p>
    </div>
  )
}
