/**
 * Controlled review list for AI candidates. The page owns validation and
 * applying; this component only renders compare/apply/discard actions.
 */
import { Check, Diff, Save, X } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import candidateCss from './candidate.css'
import {
  CANDIDATE_STATUS_LABELS,
  type CandidateStatus,
} from './model.ts'

function cssText(): string {
  return typeof candidateCss === 'string'
    ? candidateCss
    : String((candidateCss as { default?: string } | undefined)?.default ?? '')
}

export interface StudioCandidateReviewItem {
  readonly id: string
  readonly title?: string
  readonly targetLabel?: string
  readonly beforeText?: string
  readonly afterText: string
  readonly status: CandidateStatus
  readonly note?: string
}

export interface StudioCandidateReviewProps {
  readonly heading?: string
  readonly description?: string
  readonly items: readonly StudioCandidateReviewItem[]
  readonly onApply: (id: string) => void
  readonly onDiscard: (id: string) => void
  readonly onApplyAll?: () => void
  readonly onDiscardAll?: () => void
  /** Save a conflicting/stale candidate as a new draft instead of overwriting. */
  readonly onSaveAsNew?: (id: string) => void
}

export function StudioCandidateReview({
  heading = 'AI 候选',
  description = 'AI 返回只进入候选区；确认采用后才会改动本地草稿，可再撤销一次。',
  items,
  onApply,
  onDiscard,
  onApplyAll,
  onDiscardAll,
  onSaveAsNew,
}: StudioCandidateReviewProps) {
  if (items.length === 0) return null
  const readyCount = items.filter((item) => item.status === 'ready').length
  return (
    <section className="studio-candidate" aria-label={heading} data-studio-candidate-review="">
      <style data-no996-candidate-css="">{cssText()}</style>
      <header className="studio-candidate__head">
        <div>
          <h3 className="studio-candidate__title">
            <Diff size={14} strokeWidth={1.8} aria-hidden="true" /> {heading} · {items.length} 条
          </h3>
          <p className="studio-candidate__desc">{description}</p>
        </div>
        <div className="studio-candidate__actions">
          {onApplyAll && readyCount > 1 ? (
            <Button variant="primary" size="sm" icon={<Check size={13} aria-hidden="true" />} onClick={onApplyAll} data-candidate-apply-all="">
              采用可应用项（{readyCount}）
            </Button>
          ) : null}
          {onDiscardAll ? (
            <Button variant="secondary" size="sm" icon={<X size={13} aria-hidden="true" />} onClick={onDiscardAll} data-candidate-discard-all="">
              放弃全部候选
            </Button>
          ) : null}
        </div>
      </header>
      <ol className="studio-candidate__list">
        {items.map((item) => {
          const canApply = item.status === 'ready'
          const canSaveNew = Boolean(onSaveAsNew) && (item.status === 'conflict' || item.status === 'stale')
          return (
            <li
              key={item.id}
              className="studio-candidate__item"
              data-candidate-id={item.id}
              data-candidate-status={item.status}
            >
              <div className="studio-candidate__row">
                <div className="studio-candidate__meta">
                  <span className="studio-candidate__status">{CANDIDATE_STATUS_LABELS[item.status]}</span>
                  {item.title ? <span>{item.title}</span> : null}
                  {item.targetLabel ? <span>{item.targetLabel}</span> : null}
                </div>
                <div className="studio-candidate__actions">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!canApply}
                    onClick={() => onApply(item.id)}
                    data-candidate-apply={item.id}
                  >
                    {item.status === 'unchanged' ? '已一致' : '采用'}
                  </Button>
                  {canSaveNew ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Save size={13} aria-hidden="true" />}
                      onClick={() => onSaveAsNew?.(item.id)}
                      data-candidate-save-new={item.id}
                    >
                      另存为新条
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onDiscard(item.id)}
                    data-candidate-discard={item.id}
                  >
                    放弃
                  </Button>
                </div>
              </div>
              <div className="studio-candidate__diff">
                {item.beforeText !== undefined ? (
                  <div className="studio-candidate__value studio-candidate__value--before">
                    <span>原内容</span>
                    <strong>{item.beforeText || '（空）'}</strong>
                  </div>
                ) : null}
                <div className="studio-candidate__value studio-candidate__value--next">
                  <span>{item.beforeText !== undefined ? '候选新内容' : '新增候选'}</span>
                  <strong>{item.afterText || '（空）'}</strong>
                </div>
              </div>
              {item.note ? <p className="studio-candidate__note">{item.note}</p> : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
