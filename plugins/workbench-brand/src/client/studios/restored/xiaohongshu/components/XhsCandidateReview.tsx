/**
 * Compact Xiaohongshu AI candidate review wrapper around the shared
 * StudioCandidateReview. Purely controlled: the page owns validation,
 * apply/discard/save-as-new and undo.
 */
import { StudioCandidateReview, type StudioCandidateReviewItem } from '../../shared/candidate/review.tsx'

export interface XhsCandidateReviewProps {
  readonly items: readonly StudioCandidateReviewItem[]
  readonly onApply: (id: string) => void
  readonly onDiscard: (id: string) => void
  readonly onApplyAll: () => void
  readonly onDiscardAll: () => void
  readonly onSaveAsNew: (id: string) => void
}

export function XhsCandidateReview({
  items,
  onApply,
  onDiscard,
  onApplyAll,
  onDiscardAll,
  onSaveAsNew,
}: XhsCandidateReviewProps) {
  if (items.length === 0) return null
  return (
    <div className="xhs-candidateWrap" data-xhs-candidate-review="">
      <StudioCandidateReview
        heading="AI 候选审阅"
        description="AI 返回只进入这里；采用后才改动当前草稿，可撤销一步。执行期间改其他字段或调序不会误判目标；冲突候选不会覆盖手改。"
        items={items}
        onApply={onApply}
        onDiscard={onDiscard}
        onApplyAll={onApplyAll}
        onDiscardAll={onDiscardAll}
        onSaveAsNew={onSaveAsNew}
      />
    </div>
  )
}
