/** Controlled pending / reviewed proposal review list. Only the Host review
 * callback can accept or reject; user mode keeps the compact confirmation card. */
import { Banner, Button } from '../../../../../shared/workbench-ui/client/ui'
import { PRIVACY_LABEL, PROPOSAL_KIND_LABEL, PROPOSAL_STATUS_LABEL, SCOPE_LABEL } from './labels'
import { formatDayTime, formatTime } from './auto-model'
import { Badge, EmptyBlock } from './primitives'
import { ProposalDiff } from './panel-views'
import type { UiMode } from '../../../../../shared/workbench-ui/client/ui-mode'

export interface ProposalsViewProps {
  uiMode: UiMode
  reviewError: string | null
  pendingProposals: any[]
  reviewedProposals: any[]
  reviewBusy: string | null
  conflictId: string | null
  reviewProposal: (proposal: any, decision: 'accept' | 'reject', resolution?: 'keep_both' | 'overwrite') => Promise<void> | void
}

export function ProposalsView({ uiMode, reviewError, pendingProposals, reviewedProposals, reviewBusy, conflictId, reviewProposal }: ProposalsViewProps) {
  return (
                <div className="nwm-proposals">
                  {reviewError ? (
                    <Banner tone="error" role="alert">
                      处理提案失败：{reviewError}
                    </Banner>
                  ) : null}
                  <section className="nwm-section">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">{uiMode === 'developer' ? '待确认提案' : 'AI 建议记住的内容'}</h2>
                        <p className="nwm-muted">
                          {uiMode === 'developer'
                            ? '提案只能由本人接受或拒绝；接受后才通过既有写入服务生成或更新正式记忆版本。'
                            : '你确认后，AI 才会保存或更新这条记忆。'}
                        </p>
                      </div>
                      <Badge tone={pendingProposals.length > 0 ? 'warn' : 'muted'}>{pendingProposals.length} 条待确认</Badge>
                    </div>
                    {pendingProposals.length === 0 ? (
                      <EmptyBlock
                        title={uiMode === 'developer' ? '没有待确认的提案' : '暂时没有需要确认的内容'}
                        hint={
                          uiMode === 'developer'
                            ? '现有捕获 / 复盘规则在对话或手动 review 后只会生成 pending 提案；本面板不制造假候选。'
                            : '新的建议出现后，会在这里等你确认。'
                        }
                      />
                    ) : (
                      <ul className="nwm-proposal-list">
                        {pendingProposals.map((proposal: any) => {
                          const busy = reviewBusy !== null && reviewBusy.endsWith(`:${proposal.id}`)
                          const proposed = proposal.proposed ?? {}
                          const changes: any[] = Array.isArray(proposal.diff?.changes) ? proposal.diff.changes : []
                          const isUpdate = Boolean(proposal.targetId)
                          const whyText =
                            (typeof proposal.rationale === 'string' && proposal.rationale.trim()) ||
                            (typeof proposal.sourceText === 'string' && proposal.sourceText.trim()) ||
                            `这条建议来自${proposal.sourceKind === 'manual' ? '手动记录' : proposal.sourceKind === 'document' ? '资料记录' : '对话记录'}，确认前不会写入正式记忆。`
                          return (
                            <li
                              key={proposal.id}
                              className={`nwm-proposal ${uiMode === 'user' ? 'nwm-proposal--user' : ''}`.trim()}
                              data-proposal-id={proposal.id}
                            >
                              {uiMode === 'developer' ? (
                                <>
                                  <div className="nwm-proposal__head">
                                    <div>
                                      <p className="nwm-eyebrow">提案 {proposal.id}</p>
                                      <h3>{proposed.title || '（无标题）'}</h3>
                                    </div>
                                    <div className="nwm-detail__badges">
                                      <Badge tone="warn">{PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind}</Badge>
                                      <Badge tone="neutral">{PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status}</Badge>
                                      <Badge tone="muted">来源：{proposal.sourceKind}</Badge>
                                    </div>
                                  </div>
                                  <div className="nwm-proposal__meta">
                                    <span>创建 {formatTime(proposal.createdAt)}</span>
                                    {proposal.targetId ? (
                                      <span>
                                        目标 <code>{proposal.targetId}</code>（base V{proposal.baseRevision ?? '—'}）
                                      </span>
                                    ) : (
                                      <span>新建条目</span>
                                    )}
                                    {proposed.scope ? (
                                      <span>
                                        作用域 {SCOPE_LABEL[proposed.scope] ?? proposed.scope}
                                        {proposed.scope === 'project' && proposed.projectId ? ` · ${proposed.projectId}` : ''}
                                      </span>
                                    ) : null}
                                    {proposed.privacy ? <span>隐私 {PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy}</span> : null}
                                  </div>
                                  {proposal.rationale ? <p className="nwm-proposal__rationale">{proposal.rationale}</p> : null}
                                  {proposal.sourceText ? (
                                    <blockquote className="nwm-quote">
                                      <span>来源原话</span>
                                      {proposal.sourceText}
                                    </blockquote>
                                  ) : null}
                                  {changes.length > 0 ? (
                                    <ProposalDiff changes={changes} />
                                  ) : (
                                    <div className="nwm-proposal__body">
                                      <span className="nwm-muted">提议正文</span>
                                      <pre>{proposed.body || '（正文为空）'}</pre>
                                    </div>
                                  )}
                                </>
                              ) : (
                                <>
                                  <div className="nwm-proposal__head">
                                    <h3>{proposed.title || '（无标题）'}</h3>
                                    <Badge tone="warn">{isUpdate ? '更新' : '新建'}</Badge>
                                  </div>
                                  <div className="nwm-proposal__body">
                                    <pre>{proposed.body || '（正文为空）'}</pre>
                                  </div>
                                  <div className="nwm-proposal__meta">
                                    <span>创建 {formatDayTime(proposal.createdAt)}</span>
                                    {proposed.scope ? (
                                      <span>
                                        适用范围 {SCOPE_LABEL[proposed.scope] ?? proposed.scope}
                                      </span>
                                    ) : null}
                                    {proposed.privacy ? <span>隐私 {PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy}</span> : null}
                                  </div>
                                  <details className="nwm-proposal__why">
                                    <summary>为什么建议记住这条？</summary>
                                    <div className="nwm-proposal__why-body">
                                      <p>{whyText}</p>
                                      {isUpdate && changes.length > 0 ? <ProposalDiff changes={changes} /> : null}
                                    </div>
                                  </details>
                                </>
                              )}
                              <div className="nwm-proposal__actions">
                                {conflictId === proposal.id ? (
                                  <>
                                    <span className="nwm-muted">目标已有新版本，请选择处理方式：</span>
                                    <Button
                                      variant="primary"
                                      size="md"
                                      data-nwm-action="keep-both"
                                      onClick={() => void reviewProposal(proposal, 'accept', 'keep_both')}
                                      disabled={busy}
                                    >
                                      {uiMode === 'developer' ? '保留双方（另存新记忆）' : '保留两者'}
                                    </Button>
                                    <Button
                                      variant="secondary"
                                      size="md"
                                      data-nwm-action="overwrite"
                                      onClick={() => void reviewProposal(proposal, 'accept', 'overwrite')}
                                      disabled={busy}
                                    >
                                      {uiMode === 'developer' ? '覆盖当前目标' : '覆盖目标'}
                                    </Button>
                                  </>
                                ) : (
                                  <>
                                    <Button
                                      variant="primary"
                                      size="md"
                                      data-nwm-action="accept"
                                      onClick={() => void reviewProposal(proposal, 'accept')}
                                      disabled={busy}
                                    >
                                      {busy ? '处理中…' : uiMode === 'developer' ? '接受并写入正式记忆' : '确认记住'}
                                    </Button>
                                    <Button
                                      variant="secondary"
                                      size="md"
                                      data-nwm-action="reject"
                                      onClick={() => void reviewProposal(proposal, 'reject')}
                                      disabled={busy}
                                    >
                                      {uiMode === 'developer' ? '拒绝' : '不保存'}
                                    </Button>
                                  </>
                                )}
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </section>

                  {uiMode === 'developer' && reviewedProposals.length > 0 ? (
                    <section className="nwm-section">
                      <div className="nwm-section-head">
                        <div>
                          <h2 className="nwm-section-title">最近已处理</h2>
                          <p className="nwm-muted">只读回执，来自 MyBrain 提案记录。</p>
                        </div>
                      </div>
                      <ul className="nwm-reviewed">
                        {reviewedProposals.map((proposal: any) => (
                          <li key={proposal.id}>
                            <Badge tone={proposal.status === 'accepted' ? 'ok' : 'muted'}>
                              {PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status}
                            </Badge>
                            <span className="nwm-reviewed__title">{proposal.proposed?.title ?? proposal.id}</span>
                            <span className="nwm-muted">
                              {PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind} · 审核于 {formatTime(proposal.reviewedAt)}
                              {proposal.status === 'accepted' && proposal.acceptedRevision ? ` · → V${proposal.acceptedRevision}` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                </div>
  )
}
