/** User-mode auto-memory surface: master autoPropose switch, recent learning
 * activity, usage evidence and the shared advanced settings form. */
import { Banner, Button, Pressable, Switch } from '../../../../../shared/workbench-ui/client/ui'
import { autoTurnTimestamp, buildTurnUsageEvidence, buildTurnUsageSummary, formatDayTime, turnItemTitles } from './auto-model'
import { AutoOutcomeNote } from './auto-views'
import { AutoSettingsFormView } from './panel-views'
import { Badge, EmptyBlock } from './primitives'
import type { AutoSettingsForm } from './types'

export interface UserTracesViewProps {
  settingsForm: AutoSettingsForm
  autoForm: AutoSettingsForm | null
  autoSaveBusy: boolean
  toggleAutoMemory: (next: boolean) => Promise<void> | void
  autoError: string | null
  autoSaveError: string | null
  autoNotice: string | null
  pendingProposals: any[]
  openPendingProposals: () => void
  autoLoading: boolean
  autoOverview: any
  learningActivities: any[]
  expandedTurnKeys: ReadonlySet<string>
  setExpandedTurnKeys: (updater: (current: ReadonlySet<string>) => ReadonlySet<string>) => void
  intentTurnKey: string | null
  autoTurns: any[]
  editAutoForm: (patch: Partial<AutoSettingsForm>) => void
  saveAutoSettings: () => Promise<void> | void
}

export function UserTracesView({
  settingsForm, autoForm, autoSaveBusy, toggleAutoMemory, autoError, autoSaveError, autoNotice, pendingProposals,
  openPendingProposals, autoLoading, autoOverview, learningActivities, expandedTurnKeys, setExpandedTurnKeys,
  intentTurnKey, autoTurns, editAutoForm, saveAutoSettings,
}: UserTracesViewProps) {
  return (
                  <div className="nwm-traces nwm-traces--user" data-nwm-auto-traces="user">
                    <section className="nwm-auto-intro" data-workbench-memory-auto="" data-nwm-auto-policy="">
                      <div className="nwm-auto-intro__copy">
                        <h2 className="nwm-section-title">自动记忆</h2>
                        <p className="nwm-muted">
                          {settingsForm.autoPropose
                            ? 'AI 会从对话中整理出值得记住的内容，等你确认后再保存。'
                            : '已暂停生成新的记忆建议。之前保存的记忆和待确认建议都会保留。'}
                        </p>
                      </div>
                      <div className="nwm-auto-intro__control">
                        <span className="nwm-auto-intro__state" aria-live="polite">
                          {settingsForm.autoPropose ? '已开启' : '已关闭'}
                        </span>
                        <Switch
                          checked={settingsForm.autoPropose}
                          onChange={(next) => void toggleAutoMemory(next)}
                          label="自动记忆"
                          disabled={!autoForm || autoSaveBusy}
                        />
                      </div>
                    </section>

                    {autoError && !autoForm ? (
                      <Banner tone="error" role="alert" data-nwm-auto-settings-unavailable="">
                        自动记忆状态读取失败：{autoError}。恢复连接后才能修改。
                      </Banner>
                    ) : null}
                    {autoError && autoForm ? (
                      <Banner tone="error" role="alert" data-nwm-auto-error="">
                        读取自动记忆失败：{autoError}（下方为上次成功读取的数据）
                      </Banner>
                    ) : null}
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

                    <section className="nwm-section" data-nwm-learning="">
                      <div className="nwm-section-head nwm-learning-head">
                        <h2 className="nwm-section-title">最近学习动态</h2>
                        {pendingProposals.length > 0 ? (
                          <Pressable className="wb-link" data-nwm-stat="pending" onClick={openPendingProposals}>
                            去确认 {pendingProposals.length} 条建议 ›
                          </Pressable>
                        ) : null}
                      </div>
                      {autoLoading && !autoOverview ? (
                        <p className="nwm-muted" role="status" data-nwm-auto-loading="">
                          正在读取最近的自动记忆…
                        </p>
                      ) : learningActivities.length > 0 ? (
                        <ul className="nwm-event-list" data-nwm-learning-activities="">
                          {learningActivities.slice(0, 15).map((activity) => (
                            <li
                              key={activity.proposalId}
                              className="nwm-event-row nwm-learning-row"
                              data-nwm-learning-activity={activity.proposalId}
                              data-nwm-learning-state={activity.state}
                            >
                              <time className="nwm-event-row__time">{formatDayTime(activity.activityAt)}</time>
                              <span className="nwm-event-row__copy">
                                <b>{activity.body || activity.title}</b>
                                <small>{activity.sourceLabel}</small>
                              </span>
                              <Badge tone={activity.state === 'accepted' ? 'ok' : activity.state === 'rejected' ? 'muted' : 'warn'}>
                                {activity.state === 'accepted' ? '已记住' : activity.state === 'rejected' ? '未保存' : '待确认'}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      ) : !autoError ? (
                        <EmptyBlock
                          title="还没有新的学习动态"
                          hint="在对话里聊一会儿，AI 整理出值得记住的内容后会显示在这里。"
                        />
                      ) : null}
                    </section>

                    <section className="nwm-section" data-nwm-usage="">
                      <div className="nwm-section-head nwm-usage-head">
                        <h2 className="nwm-section-title">记忆使用记录</h2>
                      </div>
                      {autoTurns.length > 0 ? (
                        <ul className="nwm-event-list" data-nwm-user-usage="">
                          {autoTurns.map((turn: any, index: number) => {
                            const turnKey = typeof turn.turnKey === 'string' && turn.turnKey ? turn.turnKey : `turn-${index}`
                            const itemTitles = turnItemTitles(turn)
                            const isOpen = expandedTurnKeys.has(turnKey)
                            const detailId = `nwm-turn-detail-${index}`
                            return (
                              <li
                                key={turnKey}
                                className="nwm-event-row nwm-usage-row-wrap"
                                data-auto-turn-key={typeof turn.turnKey === 'string' ? turn.turnKey : ''}
                                data-nwm-auto-turn-key={typeof turn.turnKey === 'string' ? turn.turnKey : ''}
                                data-intent-target={intentTurnKey !== null && intentTurnKey === turn.turnKey ? '' : undefined}
                              >
                                <div className="nwm-usage-row">
                                  <time className="nwm-event-row__time">{formatDayTime(autoTurnTimestamp(turn))}</time>
                                  <span className="nwm-event-row__copy">
                                    <b>{buildTurnUsageSummary(turn)}</b>
                                    {itemTitles.length > 0 ? <small>{itemTitles.slice(0, 3).join('、')}</small> : null}
                                  </span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="nwm-turn-detail-toggle"
                                    aria-expanded={isOpen}
                                    aria-controls={detailId}
                                    onClick={() =>
                                      setExpandedTurnKeys((current) => {
                                        const next = new Set(current)
                                        if (next.has(turnKey)) next.delete(turnKey)
                                        else next.add(turnKey)
                                        return next
                                      })
                                    }
                                  >
                                    {isOpen ? '收起' : '详情'}
                                  </Button>
                                </div>
                                {isOpen ? (
                                  <div id={detailId} className="nwm-turn-detail" data-nwm-turn-detail="">
                                    <AutoOutcomeNote turn={turn} />
                                    <ul className="nwm-turn-evidence">
                                      {buildTurnUsageEvidence(turn).map((line) => (
                                        <li key={line}>{line}</li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : null}
                              </li>
                            )
                          })}
                        </ul>
                      ) : !autoLoading && autoOverview ? (
                        <EmptyBlock
                          title="还没有使用记录"
                          hint="发送一条对话后，这里会显示自动记忆的使用情况。"
                        />
                      ) : null}
                    </section>

                    <details className="nwm-fold" data-nwm-advanced="">
                      <summary>高级设置</summary>
                      <section className="nwm-auto-settings" data-workbench-memory-auto-settings="">
                        <div className="nwm-section-head">
                          <div>
                            <h2 className="nwm-section-title">自动记忆设置</h2>
                            <p className="nwm-muted">这些设置只影响之后的对话，不会删除已经保存的记忆。</p>
                          </div>
                        </div>
                        <AutoSettingsFormView
                          form={settingsForm}
                          disabled={!autoForm}
                          busy={autoSaveBusy}
                          onPatch={editAutoForm}
                          onSave={() => void saveAutoSettings()}
                          footerNote={
                            !autoForm
                              ? autoError
                                ? '设置尚未读取，暂不能保存。'
                                : '正在读取自动记忆设置…'
                              : '如需收集资料，请在对话右侧打开「归集到知识库（本会话）」。'
                          }
                        />
                      </section>
                    </details>
                  </div>
  )
}
