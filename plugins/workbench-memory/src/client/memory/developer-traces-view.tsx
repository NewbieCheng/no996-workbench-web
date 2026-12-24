/** Developer auto-memory evidence view: native turn chain, raw settings form,
 * read-only legacy traces and session-scope binding lookup. */
import { IconRefreshOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, Input, Pressable, Switch } from '../../../../../shared/workbench-ui/client/ui'
import { AUTO_OUTCOME_LABEL, AUTO_OUTCOME_TONE, AUTO_STATUS_LABEL, AUTO_STATUS_TONE, OUTCOME_LABEL, OUTCOME_TONE } from './labels'
import { autoTurnTimestamp, formatChars, formatTime } from './auto-model'
import { AutoAggregateLine, AutoOutcomeNote, AutoReasonCode, AutoTurnItems } from './auto-views'
import { AutoSettingsFormView, AutoStageChain } from './panel-views'
import { Badge, EmptyBlock } from './primitives'
import type { AutoSettingsForm } from './types'

export interface DeveloperTracesViewProps {
  intentTurnKey: string | null
  intentTraceId: string | null
  loadAutoOverview: (initial?: boolean) => Promise<void> | void
  autoLoading: boolean
  autoOverview: any
  autoNativeOnline: boolean
  autoPaused: boolean
  autoSettings: any
  settingsForm: AutoSettingsForm
  autoKnowledgeAvailable: boolean
  autoError: string | null
  autoTurns: any[]
  autoForm: AutoSettingsForm | null
  autoSaveBusy: boolean
  editAutoForm: (patch: Partial<AutoSettingsForm>) => void
  saveAutoSettings: () => Promise<void> | void
  autoSaveError: string | null
  autoNotice: string | null
  bindingConvId: string
  setBindingConvId: (value: string) => void
  lookupBinding: () => Promise<void> | void
  bindingLoading: boolean
  bindingError: string | null
  bindingResult: any
  loadTraces: () => Promise<void> | void
  traceLoading: boolean
  traceError: string | null
  traceData: any
}

export function DeveloperTracesView({
  intentTurnKey, intentTraceId, loadAutoOverview, autoLoading, autoOverview, autoNativeOnline, autoPaused,
  autoSettings, settingsForm, autoKnowledgeAvailable, autoError, autoTurns, autoForm, autoSaveBusy,
  editAutoForm, saveAutoSettings, autoSaveError, autoNotice, bindingConvId, setBindingConvId, lookupBinding,
  bindingLoading, bindingError, bindingResult, loadTraces, traceLoading, traceError, traceData,
}: DeveloperTracesViewProps) {
  return (
    <div className="nwm-traces" data-nwm-auto-traces="developer">
                  <section className="nwm-section nwm-auto-panel" data-workbench-memory-auto="">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">本轮原生自动记忆</h2>
                        <p className="nwm-muted">
                          来自当前空间的原生自动记忆状态（最近最多 10 轮）。阶段分别计数：检索命中 → 已组装 → 已实际携带 → 回答引用；只有引擎在实际请求中观察到本轮标记才升为“已实际携带”，组装不等于模型已收到。
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        data-nwm-action="refresh-auto"
                        onClick={() => void loadAutoOverview(true)}
                        disabled={autoLoading}
                        icon={<IconRefreshOutlineRegular size={15} />}
                      >
                        {autoLoading ? '读取中…' : '刷新自动记忆'}
                      </Button>
                    </div>
                    {autoOverview ? (
                      <div className="nwm-auto-policy" data-nwm-auto-policy="">
                        <div className="nwm-auto-policy__badges">
                          <Badge tone={autoNativeOnline ? 'ok' : 'warn'}>
                            <span data-nwm-native-status="">{autoNativeOnline ? '原生每轮注入 · 在线' : '原生每轮注入 · 未生效'}</span>
                          </Badge>
                          <Badge tone={autoPaused ? 'warn' : 'ok'}>
                            <span data-nwm-paused-state="">{autoPaused ? '当前暂停（本次不用）' : '原生链路运行中'}</span>
                          </Badge>
                          <Badge tone={autoSettings?.autoRecall === false ? 'muted' : 'ok'}>
                            自动召回设置：{autoSettings?.autoRecall === false ? '关闭' : '开启'}
                          </Badge>
                          <Badge tone={autoSettings?.shortNotes === false ? 'muted' : 'ok'}>
                            短规则摘记：{autoSettings?.shortNotes === false ? '关闭' : '开启'}
                          </Badge>
                          <Badge tone={settingsForm.autoPropose ? 'ok' : 'muted'}>
                            自动生成建议：{settingsForm.autoPropose ? '开启' : '关闭'}
                          </Badge>
                          <Badge tone={autoSettings?.autoAggregate === true ? 'accent' : 'muted'}>
                            全局允许归集：{autoSettings?.autoAggregate === true ? '开启' : '关闭（默认）'}
                          </Badge>
                          <Badge tone={autoKnowledgeAvailable ? 'ok' : 'muted'}>
                            知识库：{autoKnowledgeAvailable ? '可用' : '不可用'}
                          </Badge>
                        </div>
                        <p className="nwm-auto-muted">
                          短摘记默认保留 {autoSettings?.retentionDays ?? '—'} 天 · 预算 {autoSettings?.contextBudget ?? '—'} 字符 / 最多{' '}
                          {autoSettings?.maxRecallItems ?? '—'} 条 · 设置 rev {autoSettings?.revision ?? '—'}
                        </p>
                      </div>
                    ) : null}
                    {autoError ? (
                      <Banner
                        tone="error"
                        role="alert"
                        data-nwm-auto-error=""
                        action={
                          <Button variant="secondary" size="sm" onClick={() => void loadAutoOverview(true)}>
                            重试
                          </Button>
                        }
                      >
                        读取原生自动记忆失败：{autoError}
                        {autoOverview ? '（下方为上次成功读取的数据）' : ''}
                      </Banner>
                    ) : null}
                    {autoLoading && !autoOverview ? (
                      <p className="nwm-muted" role="status" data-nwm-auto-loading="">
                        正在读取原生自动记忆…
                      </p>
                    ) : null}
                    {!autoError && autoOverview && autoTurns.length === 0 ? (
                      <div data-nwm-auto-empty="">
                        <EmptyBlock
                          title="还没有原生自动记忆轮次"
                          hint="在官方对话发送一条消息后，这里会显示该轮的真实自动记忆状态与阶段证据；若一直为空，请检查原生链路状态与自动召回设置。"
                        />
                      </div>
                    ) : null}
                    {autoTurns.length > 0 ? (
                      <>
                        <p className="nwm-muted nwm-trace-total">最近 {autoTurns.length} 轮（最新在前）</p>
                        <ul className="nwm-auto-turn-list" data-nwm-auto-turns="">
                          {autoTurns.map((turn: any, index: number) => {
                            const target = intentTurnKey !== null && intentTurnKey === turn.turnKey
                            return (
                              <li
                                key={turn.turnKey ?? index}
                                className={`nwm-auto-turn ${target ? 'is-intent-target' : ''}`.trim()}
                                data-auto-turn-key={turn.turnKey ?? ''}
                                data-nwm-auto-status={turn.status ?? ''}
                                data-nwm-auto-outcome={turn.recallOutcome ?? ''}
                                data-intent-target={target ? '' : undefined}
                              >
                                <div className="nwm-auto-turn__head">
                                  <div className="nwm-detail__badges">
                                    <Badge tone={AUTO_STATUS_TONE[turn.status] ?? 'neutral'}>
                                      <span data-nwm-turn-status="">{AUTO_STATUS_LABEL[turn.status] ?? turn.status ?? '—'}</span>
                                    </Badge>
                                    {turn.recallOutcome ? (
                                      <Badge tone={AUTO_OUTCOME_TONE[turn.recallOutcome] ?? 'neutral'}>
                                        <span data-nwm-turn-outcome="">召回 {AUTO_OUTCOME_LABEL[turn.recallOutcome] ?? turn.recallOutcome}</span>
                                      </Badge>
                                    ) : (
                                      <Badge tone="muted">尚无召回结果</Badge>
                                    )}
                                    <Badge tone="muted">{formatTime(autoTurnTimestamp(turn))}</Badge>
                                    {turn.paused === true ? <Badge tone="warn">本次暂停</Badge> : null}
                                    {turn.isSubagent === true ? <Badge tone="muted">子代理</Badge> : null}
                                    {turn.isReplay === true ? <Badge tone="muted">回放</Badge> : null}
                                    {turn.admitted === false && turn.paused !== true ? <Badge tone="muted">未纳入</Badge> : null}
                                  </div>
                                  <div className="nwm-auto-turn__ids">
                                    <span>轮次 {turn.turn ?? '—'}</span>
                                    <code>{turn.turnKey ?? '—'}</code>
                                  </div>
                                </div>
                                <AutoStageChain turn={turn} />
                                <AutoOutcomeNote turn={turn} />
                                <dl className="nwm-kv nwm-kv--compact nwm-auto-turn__facts">
                                  <div>
                                    <dt>认领时间</dt>
                                    <dd>{formatTime(turn.claimedAt ?? turn.createdAt)}</dd>
                                  </div>
                                  <div>
                                    <dt>已组装时间</dt>
                                    <dd>{formatTime(turn.assembledAt)}</dd>
                                  </div>
                                  <div>
                                    <dt>实际携带证据</dt>
                                    <dd>{formatTime(turn.carriedAt)}</dd>
                                  </div>
                                  {turn.completedReason ? (
                                    <div className="nwm-kv__wide">
                                      <dt>结束原因</dt>
                                      <dd data-nwm-reason="completed">
                                        <AutoReasonCode code={turn.completedReason} />
                                      </dd>
                                    </div>
                                  ) : null}
                                  {turn.noteId ? (
                                    <div>
                                      <dt>短摘记</dt>
                                      <dd>
                                        <code>{turn.noteId}</code>
                                      </dd>
                                    </div>
                                  ) : null}
                                </dl>
                                <AutoTurnItems turn={turn} emptyHint="本轮没有条目进入检索/组装/携带阶段。" />
                                <div className="nwm-auto-turn__aggregate" data-nwm-turn-aggregate="">
                                  <span className="nwm-auto-turn__aggregate-label">归集状态</span>
                                  <AutoAggregateLine aggregate={turn.aggregate} compact={false} />
                                </div>
                              </li>
                            )
                          })}
                        </ul>
                      </>
                    ) : null}
                  </section>

                  <section className="nwm-section" data-workbench-memory-auto-settings="">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">自动记忆设置</h2>
                        <p className="nwm-muted">
                          保存后写入当前空间引擎状态并立即刷新；更改只影响后续轮次，已发送请求不能追溯撤销。自动召回与短规则摘记默认开启，允许归集默认关闭且仍需按会话开启。
                        </p>
                      </div>
                    </div>
                    {autoError && !autoForm ? (
                      <Banner tone="error" role="alert" data-nwm-auto-settings-unavailable="">
                        自动记忆设置读取失败：{autoError}。恢复连接后才能修改。
                      </Banner>
                    ) : null}
                    <div className="nwm-auto-form">
                      <div className="nwm-auto-row" data-nwm-auto-setting="autoRecall">
                        <div className="nwm-auto-row__copy">
                          <b>自动召回</b>
                          <small>原生每轮在授权、会话绑定、时效与预算内检索并装配记忆上下文；关闭后不召回。</small>
                        </div>
                        <Switch
                          checked={settingsForm.autoRecall}
                          onChange={(next) => editAutoForm({ autoRecall: next })}
                          label="自动召回"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                      <div className="nwm-auto-row" data-nwm-auto-setting="shortNotes">
                        <div className="nwm-auto-row__copy">
                          <b>短规则摘记</b>
                          <small>仅成功完成的用户轮异步记录目标、结果、未完成项与来源；私有短期保存、可过期，不进入 MyBrain 正式库。</small>
                        </div>
                        <Switch
                          checked={settingsForm.shortNotes}
                          onChange={(next) => editAutoForm({ shortNotes: next })}
                          label="短规则摘记"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                      <div className="nwm-auto-row" data-nwm-auto-setting="autoPropose">
                        <div className="nwm-auto-row__copy">
                          <b>自动生成记忆建议</b>
                          <small>仅控制规则版自动候选提案；关闭后仍可查找已有记忆、保存临时摘要，并手动处理已有建议。</small>
                        </div>
                        <Switch
                          checked={settingsForm.autoPropose}
                          onChange={(next) => editAutoForm({ autoPropose: next })}
                          label="自动生成记忆建议"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                      <div className="nwm-auto-row" data-nwm-auto-setting="autoAggregate">
                        <div className="nwm-auto-row__copy">
                          <b>允许归集到知识库（默认关闭）</b>
                          <small>即使在此允许，仍需在会话右栏为本会话单独开启；只在 03 收集箱新增待确认引用，不写正式资料、不自动确认、不复制全聊。</small>
                        </div>
                        <Switch
                          checked={settingsForm.autoAggregate}
                          onChange={(next) => editAutoForm({ autoAggregate: next })}
                          label="允许归集到知识库"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                      <div className="nwm-auto-row">
                        <div className="nwm-auto-row__copy">
                          <b>短摘记保留天数</b>
                          <small>1–365 天；到期后自动过期，不再作为可用摘记携带。</small>
                        </div>
                        <Input
                          containerClassName="nwm-auto-days"
                          type="number"
                          min={1}
                          max={365}
                          step={1}
                          inputMode="numeric"
                          data-nwm-auto-setting="retentionDays"
                          value={settingsForm.retentionDays}
                          onChange={(event) => editAutoForm({ retentionDays: event.target.value })}
                          disabled={!autoForm || autoSaveBusy}
                          aria-label="短摘记保留天数"
                        />
                      </div>
                    </div>
                    <div className="nwm-auto-form__actions">
                      <Button
                        variant="primary"
                        size="md"
                        data-nwm-action="save-auto-settings"
                        onClick={() => void saveAutoSettings()}
                        disabled={!autoForm || autoSaveBusy}
                        loading={autoSaveBusy}
                      >
                        {autoSaveBusy ? '保存中…' : '保存自动记忆设置'}
                      </Button>
                      <span className="nwm-muted">
                        {!autoForm
                          ? autoError
                            ? '设置尚未读取，暂不能保存。'
                            : '正在读取自动记忆设置…'
                          : '允许归集默认关闭；会话级开关在右栏「归集到知识库（本会话）」。'}
                      </span>
                    </div>
                    {autoSaveError ? (
                      <Banner tone="error" role="alert" data-nwm-auto-settings-error="">
                        保存自动记忆设置失败：{autoSaveError}
                      </Banner>
                    ) : null}
                    {autoNotice ? (
                      <Banner tone="ok" role="status" data-nwm-auto-settings-notice="">
                        {autoNotice}
                      </Banner>
                    ) : null}
                  </section>

                  <section className="nwm-section">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">召回 traces · 只读审计</h2>
                        <p className="nwm-muted">
                          旧引擎历史召回记录只读保留，作为历史审计；它不等同于上方原生自动记忆的本轮真实阶段证据。只有真正拼入运行输入的记忆才记为“已提供”，预览不算提供。
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void loadTraces()}
                        disabled={traceLoading}
                        icon={<IconRefreshOutlineRegular size={15} />}
                      >
                        {traceLoading ? '读取中…' : '刷新记录'}
                      </Button>
                    </div>
                    {traceError ? (
                      <Banner tone="error" role="alert">
                        读取召回记录失败：{traceError}
                      </Banner>
                    ) : null}
                    {traceData && traceData.traces.length === 0 ? (
                      <EmptyBlock
                        title="还没有召回记录"
                        hint="该只读列表来自旧引擎历史审计记录，为空是正常状态；官方对话的本轮真实证据请看上方「本轮原生自动记忆」。"
                      />
                    ) : null}
                    {traceData && traceData.traces.length > 0 ? (
                      <>
                        <p className="nwm-muted nwm-trace-total">
                          显示最近 {traceData.traces.length} 条 / 共 {traceData.total} 条
                        </p>
                        <ul className="nwm-trace-list">
                          {traceData.traces.map((trace: any) => (
                            <li
                              key={trace.traceId}
                              className={`nwm-trace ${intentTraceId === trace.traceId ? 'is-intent-target' : ''}`.trim()}
                              data-trace-id={trace.traceId}
                              data-intent-target={intentTraceId === trace.traceId ? '' : undefined}
                            >
                              <div className="nwm-trace__head">
                                <div className="nwm-detail__badges">
                                  <Badge tone={OUTCOME_TONE[trace.outcome] ?? 'neutral'}>{OUTCOME_LABEL[trace.outcome] ?? trace.outcome}</Badge>
                                  <Badge tone="muted">{formatTime(trace.createdAt)}</Badge>
                                  <Badge tone="muted">{formatChars(trace.usedChars ?? 0, trace.budgetChars ?? 0)}</Badge>
                                  {trace.truncated ? <Badge tone="warn">已截断</Badge> : null}
                                </div>
                                <code className="nwm-trace__id">{trace.traceId}</code>
                              </div>
                              <dl className="nwm-kv nwm-kv--compact">
                                <div>
                                  <dt>会话</dt>
                                  <dd>
                                    {trace.conversationId ? (
                                      <Pressable className="wb-link nwm-mono" onClick={() => setBindingConvId(trace.conversationId)}>
                                        {trace.conversationId}
                                      </Pressable>
                                    ) : (
                                      '—'
                                    )}
                                  </dd>
                                </div>
                                <div>
                                  <dt>运行</dt>
                                  <dd>{trace.runId ?? '—'}</dd>
                                </div>
                                <div className="nwm-kv__wide">
                                  <dt>命中范围</dt>
                                  <dd>
                                    {[
                                      trace.scope?.projectId ? `project=${trace.scope.projectId}` : null,
                                      trace.scope?.personaId ? `persona=${trace.scope.personaId}` : null,
                                      trace.scope?.productId ? `product=${trace.scope.productId}` : null,
                                      trace.scope?.channel ? `channel=${trace.scope.channel}` : null,
                                    ]
                                      .filter(Boolean)
                                      .join(' · ') || '通用（无绑定）'}
                                  </dd>
                                </div>
                                {trace.errorCode ? (
                                  <div className="nwm-kv__wide">
                                    <dt>错误码</dt>
                                    <dd>
                                      <code>{trace.errorCode}</code>
                                    </dd>
                                  </div>
                                ) : null}
                              </dl>
                              {Array.isArray(trace.items) && trace.items.length > 0 ? (
                                <ul className="nwm-trace-items">
                                  {trace.items.map((item: any) => (
                                    <li key={`${item.id}@${item.revision}`}>
                                      <Badge tone="ok">
                                        {item.title} · V{item.revision}
                                      </Badge>
                                      <span className="nwm-muted">
                                        {item.chars} 字符{item.truncated ? '（截断）' : ''}
                                      </span>
                                      {Array.isArray(item.reasons) && item.reasons.length > 0 ? (
                                        <span className="nwm-trace-reasons">依据：{item.reasons.join('；')}</span>
                                      ) : null}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="nwm-muted nwm-trace-empty">本轮 trace 没有实际提供的条目。</p>
                              )}
                              {Array.isArray(trace.referencedIds) && trace.referencedIds.length > 0 ? (
                                <p className="nwm-status__meta">回复中明确引用：{trace.referencedIds.join('、')}</p>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                  </section>

                  <section className="nwm-section">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">会话作用域绑定 · 只读查询</h2>
                        <p className="nwm-muted">按会话 ID 读取 Memory Engine 保存的绑定范围（人设 / 产品 / 渠道 / 项目）；本面板不在此处写入绑定。</p>
                      </div>
                    </div>
                    <div className="nwm-binding-form">
                      <Input
                        containerClassName="nwm-binding-input"
                        data-nwm-field="binding-conversation"
                        value={bindingConvId}
                        onChange={(event) => setBindingConvId(event.target.value)}
                        placeholder="输入会话 ID，或点击上方 trace 中的会话"
                        aria-label="会话 ID"
                        spellCheck={false}
                      />
                      <Button variant="secondary" size="sm" data-nwm-action="lookup-binding" onClick={() => void lookupBinding()} disabled={bindingLoading}>
                        {bindingLoading ? '查询中…' : '查询绑定'}
                      </Button>
                    </div>
                    {bindingError ? (
                      <Banner tone="error" role="alert">
                        {bindingError}
                      </Banner>
                    ) : null}
                    {bindingResult ? (
                      <dl className="nwm-kv nwm-kv--compact">
                        <div>
                          <dt>绑定版本</dt>
                          <dd>rev {bindingResult.revision}</dd>
                        </div>
                        <div>
                          <dt>更新时间</dt>
                          <dd>{formatTime(bindingResult.updatedAt)}</dd>
                        </div>
                        <div className="nwm-kv__wide">
                          <dt>范围</dt>
                          <dd>
                            {[
                              bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
                              bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
                              bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
                              bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || '通用（未绑定任何范围）'}
                          </dd>
                        </div>
                      </dl>
                    ) : null}
                  </section>
                </div>
  )
}
