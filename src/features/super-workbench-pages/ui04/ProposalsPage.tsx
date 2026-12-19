import { useState } from 'react'
import {
  Archive,
  Check,
  ChevronRight,
  History,
  Info,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { SAMPLE_PROPOSALS, type ProposalStatus } from './data.ts'
import {
  nextProposalStatus,
  proposalStatusLabel,
  summarizeProposalStatuses,
} from './model.ts'
import { PageLead, Pill } from './Shared.tsx'

function statusTone(status: ProposalStatus): 'warn' | 'muted' | 'neutral' {
  if (status === 'ignored') return 'muted'
  if (status === 'staged') return 'neutral'
  return 'warn'
}

export function ProposalsPage({ notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState(SAMPLE_PROPOSALS[0].id)
  const [statuses, setStatuses] = useState<Readonly<Record<string, ProposalStatus>>>({})

  const selected = SAMPLE_PROPOSALS.find((item) => item.id === selectedId) ?? SAMPLE_PROPOSALS[0]
  const currentStatus: ProposalStatus = statuses[selected.id] ?? 'pending'
  const counts = summarizeProposalStatuses(SAMPLE_PROPOSALS, statuses)

  const mark = (action: 'ignore' | 'stage'): void => {
    const next = nextProposalStatus(currentStatus, action)
    setStatuses((previous) => ({ ...previous, [selected.id]: next }))
    notify(
      action === 'ignore'
        ? `UI 预览：已把提案《${selected.title}》标记为「已忽略」；标记只保存在本页内存，未写入正式记忆。`
        : `UI 预览：已把提案《${selected.title}》标记为「已暂存」；标记只保存在本页内存，未写入正式记忆，也不会自动确认。`,
    )
  }

  const reset = (): void => {
    setStatuses((previous) => ({ ...previous, [selected.id]: 'pending' }))
    notify(`UI 预览：已撤销《${selected.title}》的本地预览标记，恢复为「待确认」；未写入或修改任何正式规则。`)
  }

  const confirmPreview = (): void => {
    notify(`UI 预览：确认写入《${selected.title}》需要接入 MyBrain 正式库并完成人工确认；当前离线预览未写入、未发送，也不会自动确认提案。`)
  }

  return (
    <div className="u04 u04-proposals">
      <PageLead
        eyebrow={`待确认提案 · ${counts.pending} 条待确认 / ${SAMPLE_PROPOSALS.length} 条示例`}
        text="自动捕获只生成候选提案；只有人工确认后，才允许写入正式记忆。离线预览没有任何写库或自动确认通道。"
      >
        <span className="u04-readout" role="status" aria-live="polite">
          待确认 <strong>{counts.pending}</strong> · 已暂存 <strong>{counts.staged}</strong> · 已忽略 <strong>{counts.ignored}</strong>
          <em>本地预览标记</em>
        </span>
      </PageLead>

      <div className="u04-workbench">
        <section className="u04-card u04-pane" aria-label="候选提案列表">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>候选提案</h2>
              <p>选择一条提案，对照现行规则与候选写法；忽略与暂存只改变本地预览标记。</p>
            </div>
            <Pill tone="warn" icon={<ShieldAlert size={13} aria-hidden="true" />}>待人工确认</Pill>
          </div>

          <div className="u04-list">
            {SAMPLE_PROPOSALS.map((proposal) => {
              const status = statuses[proposal.id] ?? 'pending'
              const active = selected.id === proposal.id
              return (
                <button
                  key={proposal.id}
                  type="button"
                  className="u04-row u04-proposal-row"
                  aria-pressed={active}
                  onClick={() => setSelectedId(proposal.id)}
                >
                  <span className="u04-row-glyph" aria-hidden="true">
                    <Sparkles size={17} />
                  </span>
                  <span className="u04-row-copy">
                    <span className="u04-row-title-line">
                      <span className="u04-row-title">{proposal.title}</span>
                      <Pill tone={statusTone(status)}>{proposalStatusLabel(status)}</Pill>
                    </span>
                    <span className="u04-row-sub">{proposal.kind} · 来自{proposal.source} · {proposal.sourceDetail}</span>
                    <span className="u04-row-meta">{proposal.capturedAt} · 建议范围：{proposal.scopeLabel}</span>
                  </span>
                  <ChevronRight className="u04-row-chevron" size={16} aria-hidden="true" />
                </button>
              )
            })}
          </div>

          <div className="u04-hint">
            <Info size={15} aria-hidden="true" />
            <p>离线预览未连接 MyBrain，也未运行 memory-engine 的真实捕获；候选内容、来源与时间均为虚构样例。</p>
          </div>
        </section>

        <aside className="u04-card u04-detail" aria-label="提案详情">
          <div className="u04-detail-head">
            <span className="u04-eyebrow">提案详情</span>
            <Pill tone={statusTone(currentStatus)}>{proposalStatusLabel(currentStatus)}</Pill>
          </div>
          <h3 className="u04-detail-title">{selected.title}</h3>
          <div className="u04-meta-row">
            <Pill tone="accent">{selected.kind}</Pill>
            <Pill tone="neutral">{selected.scopeLabel}</Pill>
            {selected.sensitive ? <Pill tone="danger" icon={<ShieldAlert size={13} aria-hidden="true" />}>高敏感 · 须人工核对</Pill> : null}
          </div>
          <p className="u04-detail-summary">{selected.why}</p>

          <div className="u04-diff" role="group" aria-label="现行规则与候选写法对照">
            <div className="u04-diff-col u04-diff-before">
              <span className="u04-mini-label"><History size={13} aria-hidden="true" />现行规则</span>
              <p>{selected.before}</p>
            </div>
            <div className="u04-diff-col u04-diff-after">
              <span className="u04-mini-label"><Sparkles size={13} aria-hidden="true" />候选写法 · 未写入</span>
              <p>{selected.after}</p>
            </div>
          </div>

          <div className="u04-evidence">
            <span className="u04-mini-label"><MessageSquare size={13} aria-hidden="true" />捕获依据</span>
            <p>{selected.evidence}</p>
          </div>

          <dl className="u04-facts">
            <div>
              <dt>来源</dt>
              <dd>{selected.source} · {selected.sourceDetail}</dd>
            </div>
            <div>
              <dt>捕获时间</dt>
              <dd>{selected.capturedAt}</dd>
            </div>
            <div>
              <dt>建议范围</dt>
              <dd>{selected.scopeLabel}</dd>
            </div>
            <div>
              <dt>风险提示</dt>
              <dd className={selected.sensitive ? 'u04-risk' : undefined}>{selected.riskNote}</dd>
            </div>
          </dl>

          <div className="u04-tag-row">
            {selected.tags.map((tag) => <span key={tag} className="u04-tag">#{tag}</span>)}
          </div>

          <div className="u04-actions">
            <button type="button" className="u04-btn u04-btn-primary" onClick={confirmPreview}>
              <Check size={15} aria-hidden="true" />
              <span>确认写入（预览）</span>
            </button>
            {currentStatus === 'pending' ? (
              <>
                <button type="button" className="u04-btn u04-btn-soft" onClick={() => mark('stage')}>
                  <Archive size={15} aria-hidden="true" />
                  <span>暂存待议</span>
                </button>
                <button type="button" className="u04-btn u04-btn-ghost" onClick={() => mark('ignore')}>
                  <X size={15} aria-hidden="true" />
                  <span>忽略</span>
                </button>
              </>
            ) : (
              <button type="button" className="u04-btn u04-btn-ghost" onClick={reset}>
                <Undo2 size={15} aria-hidden="true" />
                <span>撤销本地标记</span>
              </button>
            )}
          </div>

          <p className="u04-footnote">
            以上按钮均为离线预览：确认不会写入 MyBrain，忽略与暂存只是本页内存中的展示标记，刷新后恢复「待确认」。
          </p>
        </aside>
      </div>
    </div>
  )
}
