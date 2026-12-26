import { RefreshCw } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { StudioCandidateReview, type StudioCandidateReviewItem } from '../../shared/candidate/review.tsx'
import type { MomentCandidateActions } from '../candidate-controller.ts'
import type { MomentAiCandidate } from '../candidate.ts'
import { KIND_LABEL, type MomentCandidate, type MomentVariant } from '../options.ts'
import { CandidateCard } from './CandidateCard.tsx'
import { CandidatePlaceholder } from './CandidatePlaceholder.tsx'

export interface MomentsCandidatePanelProps {
  readonly uid: string
  readonly idea: string
  readonly candidates: readonly MomentCandidate[]
  readonly pendingCandidates: readonly MomentAiCandidate[]
  readonly reviewItems: readonly StudioCandidateReviewItem[]
  readonly running: boolean
  readonly targetHandoffBusy: boolean
  readonly handoffState: 'idle' | 'sending' | 'done' | 'error'
  readonly handoffAvailable: boolean
  readonly candidateActions: MomentCandidateActions
  readonly isAdopted: (candidate: MomentCandidate) => boolean
  readonly onGenerate: () => void
  readonly onSaveCandidate: (candidate: MomentCandidate, body: string) => void
  readonly onToggleAdopt: (candidate: MomentCandidate, adopt: boolean) => void
  readonly onCopyCandidate: (candidate: MomentCandidate) => void
  readonly onRemoveCandidate: (candidate: MomentCandidate) => void
  readonly onTargetCandidate: (
    candidate: MomentCandidate,
    excerpt: string,
    mode: 'selection' | 'whole',
  ) => Promise<{ readonly ok: boolean; readonly message: string }>
}

/** Right column: shared AI candidate review plus the editable candidate slots. */
export function MomentsCandidatePanel({
  uid,
  idea,
  candidates,
  pendingCandidates,
  reviewItems,
  running,
  targetHandoffBusy,
  handoffState,
  handoffAvailable,
  candidateActions,
  isAdopted,
  onGenerate,
  onSaveCandidate,
  onToggleAdopt,
  onCopyCandidate,
  onRemoveCandidate,
  onTargetCandidate,
}: MomentsCandidatePanelProps) {
  const candidateFor = (kind: MomentVariant): MomentCandidate | undefined =>
    candidates.find((candidate) => candidate.kind === kind)
  const primaryIds = new Set<string>()
  for (const kind of ['daily', 'opinion'] as const) {
    const candidate = candidateFor(kind)
    if (candidate) primaryIds.add(candidate.id)
  }
  const extraCandidates = candidates.filter((candidate) => !primaryIds.has(candidate.id))
  const targetDisabled = targetHandoffBusy || handoffState === 'sending'

  const renderCard = (candidate: MomentCandidate, versionLabel: string) => (
    <CandidateCard
      key={candidate.id}
      kindLabel={KIND_LABEL[candidate.kind]}
      versionLabel={versionLabel}
      body={candidate.body}
      adopted={isAdopted(candidate)}
      disabled={running}
      sourceLabel={candidate.source ? 'AI 来源' : undefined}
      targetDisabled={targetDisabled}
      onSave={(body) => onSaveCandidate(candidate, body)}
      onToggleAdopt={(adopt) => onToggleAdopt(candidate, adopt)}
      onCopy={() => onCopyCandidate(candidate)}
      onRemove={() => onRemoveCandidate(candidate)}
      onTarget={handoffAvailable
        ? (excerpt, mode) => onTargetCandidate(candidate, excerpt, mode)
        : undefined}
    />
  )

  return (
    <section className="mm-stream" aria-labelledby={`${uid}-resultsTitle`}>
      <header className="mm-resultsHead">
        <div className="mm-secHead mm-resultsBar">
          <div className="mm-secHead__copy">
            <h2 id={`${uid}-resultsTitle`} className="mm-secHead__title">朋友圈候选</h2>
            <p className="mm-secHead__note">同一件事的两种说法：日常分享偏记录，观点表达偏态度。挑一版，或先改到你满意。</p>
          </div>
          <div className="mm-secHead__tools">
            <span className="mm-countTag">
              {candidates.length > 0 ? `${candidates.length} 版待挑` : '等待生成'}
            </span>
            <Button size="sm"
              disabled={!idea.trim() || running}
              title={!idea.trim() ? '先写下一点想法吧' : '重新生成两版，保留已采纳计划'}
              onClick={onGenerate}
              icon={<RefreshCw size={12} aria-hidden="true" />}
            >
              换一批
            </Button>
          </div>
        </div>
      </header>

      <StudioCandidateReview
        heading="AI 候选审阅"
        description="AI 返回只进入这里；采用后才会改动本地草稿，可撤销。执行期间改其他条或调序不会误判目标。"
        items={reviewItems}
        onApply={candidateActions.apply}
        onDiscard={candidateActions.discard}
        onApplyAll={candidateActions.applyAll}
        onDiscardAll={candidateActions.discardAll}
        onSaveAsNew={candidateActions.saveAsNew}
      />

      {candidates.length === 0 && pendingCandidates.length === 0 ? (
        <p className="mm-stream__wait">
          还没有候选。写下一个真实的想法后，点「生成朋友圈文案」，这里会出现两版可编辑的文案。
        </p>
      ) : null}

      <div className="mm-copyList" data-moments-copy-list="">
        {(['daily', 'opinion'] as const).map((kind) => {
          const candidate = candidateFor(kind)
          const versionLabel = kind === 'daily' ? '版本 A' : '版本 B'
          if (!candidate) {
            return (
              <CandidatePlaceholder
                key={kind}
                kindLabel={KIND_LABEL[kind]}
                versionLabel={versionLabel}
                hasIdea={Boolean(idea.trim())}
              />
            )
          }
          return renderCard(candidate, versionLabel)
        })}
        {extraCandidates.map((candidate) => renderCard(candidate, '另存版本'))}
      </div>
    </section>
  )
}
