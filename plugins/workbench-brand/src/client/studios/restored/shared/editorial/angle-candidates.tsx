/**
 * Shared controlled angle-candidate panel for the two editorial studios.
 *
 * The page supplies candidates, stale state and callbacks; this component
 * never mutates drafts. The `wechat` and `xiaohongshu` variants keep each
 * page's own DOM classes, copy and action labels so layout and CSS stay put.
 */
import type { ReactElement } from 'react'
import { Button, Pressable, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { StudioActionBar, StudioSection } from '../studio-ui.tsx'
import {
  ANGLE_CANDIDATE_LIMIT,
  ANGLE_CANDIDATE_MAX_LENGTH,
  ANGLE_CANDIDATE_STALE_MESSAGE,
  canAddAngleCandidate,
  hasAngleCandidates,
} from './angle-candidates.ts'

export type AngleCandidatesVariant = 'wechat' | 'xiaohongshu'

export interface AngleCandidateHandlers {
  onEdit: (index: number, value: string) => void
  onAdd: () => void
  onRemove: (index: number) => void
  onAdopt: (index: number) => void
}

export interface AngleCandidatesProps extends AngleCandidateHandlers {
  candidates: readonly string[]
  stale: boolean
  variant: AngleCandidatesVariant
  limit?: number
}

function CandidateTextarea(props: {
  index: number
  value: string
  className: string
  wrapClassName: string
  onEdit: AngleCandidateHandlers['onEdit']
}): ReactElement {
  const { index, value, className, wrapClassName, onEdit } = props
  return (
    <TextArea
      className={wrapClassName}
      textareaClassName={className}
      data-studio-field={`angle-candidate-${index + 1}`}
      rows={2}
      maxLength={ANGLE_CANDIDATE_MAX_LENGTH}
      value={value}
      aria-label={`切入点候选 ${index + 1}`}
      placeholder={`切入点候选 ${index + 1}`}
      onChange={(event) => onEdit(index, event.target.value)}
    />
  )
}

function CandidateActionButtons(props: {
  index: number
  candidate: string
  buttonClass: string
  adoptLabel: string
  onAdopt: AngleCandidateHandlers['onAdopt']
  onRemove: AngleCandidateHandlers['onRemove']
}): ReactElement {
  const { index, candidate, buttonClass, adoptLabel, onAdopt, onRemove } = props
  return (
    <>
      <Button
        className={buttonClass}
        data-studio-action="adopt-angle"
        disabled={!candidate.trim()}
        onClick={() => onAdopt(index)}
      >
        {adoptLabel}
      </Button>
      <Button
        className={buttonClass}
        aria-label={`删除切入点候选 ${index + 1}`}
        onClick={() => onRemove(index)}
      >
        删除
      </Button>
    </>
  )
}

function WechatAngleCandidates(props: AngleCandidatesProps): ReactElement {
  const { candidates, stale, onEdit, onAdd, onRemove, onAdopt, limit = ANGLE_CANDIDATE_LIMIT } = props
  return (
    <div className="wx-subpanel" data-studio-field="angleCandidates">
      <StudioSection
        title="切入点候选"
        badge={<span data-studio-count="angles">{`${candidates.length}/${limit}`}</span>}
        actions={
          canAddAngleCandidate(candidates, limit) ? (
            <Pressable className="ssc-text-btn" onClick={onAdd}>
              添加候选
            </Pressable>
          ) : undefined
        }
      >
        {stale ? (
          <p className="ssc-action-hint" role="status" data-stale="true">
            {ANGLE_CANDIDATE_STALE_MESSAGE}
          </p>
        ) : null}
        <div className="wx-candidateList">
          {candidates.map((candidate, index) => (
            <div key={index} className="wx-candidate">
              <CandidateTextarea
                index={index}
                value={candidate}
                className="ssc-textarea"
                wrapClassName="ssc-textareaWrap"
                onEdit={onEdit}
              />
              <StudioActionBar className="wx-candidateActions">
                <CandidateActionButtons
                  index={index}
                  candidate={candidate}
                  buttonClass="ssc-btn ssc-btn--secondary ssc-btn--compact"
                  adoptLabel="采用为文章主题"
                  onAdopt={onAdopt}
                  onRemove={onRemove}
                />
              </StudioActionBar>
            </div>
          ))}
        </div>
        <p className="ssc-hint">采用只填入文章主题（标题为空时一并填入标题），不会清空或改写正文。</p>
      </StudioSection>
    </div>
  )
}

function XhsAngleCandidates(props: AngleCandidatesProps): ReactElement {
  const { candidates, stale, onEdit, onAdd, onRemove, onAdopt, limit = ANGLE_CANDIDATE_LIMIT } = props
  return (
    <section
      className="xhs-subpanel"
      aria-label="切入点候选"
      data-studio-field="angleCandidates"
    >
      <div className="xhs-subpanel__head">
        <span className="xhs-subpanel__title" data-studio-count="angles">
          {`切入点候选（${candidates.length}/${limit}）`}
        </span>
        {canAddAngleCandidate(candidates, limit) ? (
          <Pressable className="xhs-text-btn" onClick={onAdd}>
            添加候选
          </Pressable>
        ) : null}
      </div>
      {stale ? (
        <p className="xhs-hint xhs-hint--warn" role="status" data-stale="true">
          {ANGLE_CANDIDATE_STALE_MESSAGE}
        </p>
      ) : null}
      <div className="xhs-subpanel__list">
        {candidates.map((candidate, index) => (
          <div key={index} className="xhs-subpanel__item">
            <CandidateTextarea
              index={index}
              value={candidate}
              className="xhs-textarea"
              wrapClassName="xhs-textareaWrap"
              onEdit={onEdit}
            />
            <div className="xhs-subpanel__actions">
              <CandidateActionButtons
                index={index}
                candidate={candidate}
                buttonClass="xhs-btn xhs-btn--secondary xhs-btn--compact"
                adoptLabel="采用为笔记主题"
                onAdopt={onAdopt}
                onRemove={onRemove}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="xhs-hint">采用只填入笔记主题（标题为空时一并填入标题），不会清空或改写正文。</p>
    </section>
  )
}

/** Returns null for an empty candidate list, preserving the hidden-empty state. */
export function AngleCandidates(props: AngleCandidatesProps): ReactElement | null {
  if (!hasAngleCandidates(props.candidates)) return null
  return props.variant === 'wechat' ? <WechatAngleCandidates {...props} /> : <XhsAngleCandidates {...props} />
}
