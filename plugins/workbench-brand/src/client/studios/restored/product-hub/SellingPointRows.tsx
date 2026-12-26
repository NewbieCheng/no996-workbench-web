import { useEffect, useRef, useState, type RefObject } from 'react'
import { ArrowDown, ArrowUp, Trash2, Wand2 } from 'lucide-react'
import {
  Button,
  Checkbox,
  Input,
} from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { PRODUCT_LIMITS } from '../../pages/foundation-model.ts'
import type { SellingPointCandidate } from './types.ts'
import { readProductTargetSelection } from './target-draft.ts'
import type {
  ProductSellingPointTarget,
  ProductSellingPointTargetField,
  ProductSellingPointTargetSource,
} from './selling-point-target-draft.ts'

export type SellingPointTargetHandler = (
  target: ProductSellingPointTarget,
) => Promise<{ readonly ok: boolean; readonly message: string }>

interface TargetSelection {
  readonly field: ProductSellingPointTargetField
  readonly excerpt: string
}

function useSellingPointTarget(args: {
  readonly source: ProductSellingPointTargetSource
  readonly id: string
  readonly text: string
  readonly evidence: string
  readonly textRef: RefObject<HTMLInputElement | null>
  readonly evidenceRef: RefObject<HTMLInputElement | null>
  readonly disabled: boolean
  readonly busy: boolean
  readonly onTarget?: SellingPointTargetHandler
}) {
  const { source, id, text, evidence, textRef, evidenceRef, disabled, busy, onTarget } = args
  const pendingSelectionRef = useRef<TargetSelection | null>(null)
  const targetRequestRef = useRef(0)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState('')

  useEffect(() => {
    pendingSelectionRef.current = null
    targetRequestRef.current += 1
    setTargeting(false)
    setTargetNote('')
  }, [source, id, text, evidence, disabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
    }
  }, [])

  const readSelection = (field: ProductSellingPointTargetField): TargetSelection | null => {
    const input = field === 'text' ? textRef.current : evidenceRef.current
    if (!input) return null
    const start = input.selectionStart
    const end = input.selectionEnd
    if (start === null || end === null) return null
    const excerpt = readProductTargetSelection(field === 'text' ? text : evidence, start, end)
    return excerpt ? { field, excerpt } : null
  }

  const rememberSelection = (field: ProductSellingPointTargetField): void => {
    pendingSelectionRef.current = readSelection(field)
  }

  const rememberActiveSelection = (): void => {
    if (typeof document === 'undefined') return
    const active = document.activeElement
    if (active === textRef.current) rememberSelection('text')
    else if (active === evidenceRef.current) rememberSelection('evidence')
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || disabled || busy || targeting || (!text.trim() && !evidence.trim())) return
    let selection: TargetSelection | null = null
    const pending = pendingSelectionRef.current
    if (pending) {
      const current = pending.field === 'text' ? text : evidence
      if (current.includes(pending.excerpt)) selection = pending
    }
    if (!selection && typeof document !== 'undefined') {
      const active = document.activeElement
      if (active === textRef.current) selection = readSelection('text')
      else if (active === evidenceRef.current) selection = readSelection('evidence')
    }
    pendingSelectionRef.current = null
    const target: ProductSellingPointTarget = selection
      ? { source, id, text, evidence, mode: 'selection', field: selection.field, excerpt: selection.excerpt }
      : { source, id, text, evidence, mode: 'whole' }
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把这条卖点的修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(target)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这条卖点带到原生对话；当前卖点、依据与候选保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  return {
    handleTarget,
    rememberActiveSelection,
    rememberSelection,
    targeting,
    targetNote,
  }
}

function SellingPointTargetAction(props: {
  readonly source: ProductSellingPointTargetSource
  readonly ariaLabel: string
  readonly hasContent: boolean
  readonly disabled: boolean
  readonly busy: boolean
  readonly targeting: boolean
  readonly note: string
  readonly visible: boolean
  readonly onMouseDown: () => void
  readonly onClick: () => Promise<void>
}) {
  if (!props.visible) return null
  return (
    <>
      <div className="ph-stageActions">
        <Button
          variant="secondary"
          size="sm"
          data-product-selling-target={props.source}
          aria-label={props.ariaLabel}
          disabled={props.disabled || props.busy || props.targeting || !props.hasContent}
          title="先在卖点描述或依据中选中一小段，或在未选中时带入整条；只带位置与节选，不修改、不采用、不发送"
          icon={<Wand2 size={12} aria-hidden="true" />}
          onMouseDown={props.onMouseDown}
          onClick={() => void props.onClick()}
        >
          {props.targeting ? '正在带入…' : '指哪改'}
        </Button>
      </div>
      {props.note ? (
        <p className="ph-hint" role="status" data-product-selling-target-note={props.source}>
          {props.note}
        </p>
      ) : null}
    </>
  )
}

export interface ProductSellingPointRowProps {
  readonly point: { readonly id: string; readonly text: string; readonly evidence: string }
  readonly index: number
  readonly targetDisabled: boolean
  /** Another native-draft handoff is in flight; disable only this target button. */
  readonly targetBusy?: boolean
  readonly onChangePoint: (id: string, patch: { readonly text?: string; readonly evidence?: string }) => void
  readonly onRemovePoint: (id: string) => void
  readonly canMoveUp?: boolean
  readonly canMoveDown?: boolean
  readonly onMovePoint?: (id: string, direction: 'up' | 'down') => void
  readonly onTarget?: SellingPointTargetHandler
}

/** Saved core selling point row with optional exact description/evidence targeting. */
export function ProductSellingPointRow({
  point,
  index,
  targetDisabled,
  targetBusy = false,
  onChangePoint,
  onRemovePoint,
  canMoveUp = false,
  canMoveDown = false,
  onMovePoint,
  onTarget,
}: ProductSellingPointRowProps) {
  const textRef = useRef<HTMLInputElement | null>(null)
  const evidenceRef = useRef<HTMLInputElement | null>(null)
  const target = useSellingPointTarget({
    source: 'point',
    id: point.id,
    text: point.text,
    evidence: point.evidence,
    textRef,
    evidenceRef,
    disabled: targetDisabled,
    busy: targetBusy,
    onTarget,
  })
  return (
    <div role="group" aria-label={`核心卖点 ${index + 1}`} className="ph-itemField">
      <div className="ph-itemCard">
        <div className="ph-itemHead">
          <span className="ph-itemIndex">{index + 1}</span>
          <Input
            ref={textRef}
            type="text"
            value={point.text}
            maxLength={PRODUCT_LIMITS.sellingPointText}
            placeholder="卖点描述（如：陶瓷内胆不串味）"
            aria-label={`核心卖点 ${index + 1} 描述`}
            onChange={(event) => onChangePoint(point.id, { text: event.currentTarget.value })}
            onSelect={() => target.rememberSelection('text')}
            onMouseUp={() => target.rememberSelection('text')}
            onKeyUp={() => target.rememberSelection('text')}
          />
          {onMovePoint ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                disabled={!canMoveUp || targetDisabled}
                aria-label={`上移核心卖点 ${index + 1}`}
                title={canMoveUp ? '上移这条卖点（会清除既有卖点确认，需重新确认）' : '已是第一条'}
                onClick={() => onMovePoint(point.id, 'up')}
                icon={<ArrowUp size={13} aria-hidden="true" />}
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={!canMoveDown || targetDisabled}
                aria-label={`下移核心卖点 ${index + 1}`}
                title={canMoveDown ? '下移这条卖点（会清除既有卖点确认，需重新确认）' : '已是最后一条'}
                onClick={() => onMovePoint(point.id, 'down')}
                icon={<ArrowDown size={13} aria-hidden="true" />}
              />
            </>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            aria-label={`删除核心卖点 ${index + 1}`}
            onClick={() => onRemovePoint(point.id)}
            icon={<Trash2 size={13} aria-hidden="true" />}
          />
        </div>
        <Input
          ref={evidenceRef}
          type="text"
          value={point.evidence}
          maxLength={PRODUCT_LIMITS.sellingPointEvidence}
          placeholder="依据 / 实测来源（确认阶段 3 前必填）"
          aria-label={`核心卖点 ${index + 1} 依据`}
          onChange={(event) => onChangePoint(point.id, { evidence: event.currentTarget.value })}
          onSelect={() => target.rememberSelection('evidence')}
          onMouseUp={() => target.rememberSelection('evidence')}
          onKeyUp={() => target.rememberSelection('evidence')}
        />
        <SellingPointTargetAction
          source="point"
          ariaLabel={`指哪改：核心卖点 ${index + 1}`}
          hasContent={Boolean(point.text.trim() || point.evidence.trim())}
          disabled={targetDisabled}
          busy={targetBusy}
          targeting={target.targeting}
          note={target.targetNote}
          visible={Boolean(onTarget)}
          onMouseDown={target.rememberActiveSelection}
          onClick={target.handleTarget}
        />
      </div>
    </div>
  )
}

export interface ProductSellingPointCandidateRowProps {
  readonly candidate: SellingPointCandidate
  readonly index: number
  readonly targetDisabled: boolean
  /** Another native-draft handoff is in flight; disable only this target button. */
  readonly targetBusy?: boolean
  readonly onToggleCandidate: (id: string) => void
  readonly onUpdateCandidate: (
    id: string,
    patch: Partial<Pick<SellingPointCandidate, 'text' | 'evidence'>>,
  ) => void
  readonly onRemoveCandidate: (id: string) => void
  readonly onTarget?: SellingPointTargetHandler
}

/** AI candidate row with optional exact targeting; selection/adoption stay independent. */
export function ProductSellingPointCandidateRow({
  candidate,
  index,
  targetDisabled,
  targetBusy = false,
  onToggleCandidate,
  onUpdateCandidate,
  onRemoveCandidate,
  onTarget,
}: ProductSellingPointCandidateRowProps) {
  const textRef = useRef<HTMLInputElement | null>(null)
  const evidenceRef = useRef<HTMLInputElement | null>(null)
  const target = useSellingPointTarget({
    source: 'candidate',
    id: candidate.id,
    text: candidate.text,
    evidence: candidate.evidence,
    textRef,
    evidenceRef,
    disabled: targetDisabled,
    busy: targetBusy,
    onTarget,
  })
  return (
    <div
      role="group"
      aria-label={`AI 候选卖点 ${index + 1}${index === 0 ? '（首选）' : ''}`}
      className="ph-itemField"
    >
      <div className="ph-itemCard" data-product-candidate={candidate.id}>
        <div className="ph-itemHead">
          <Checkbox
            checked={candidate.selected}
            onChange={() => onToggleCandidate(candidate.id)}
            aria-label={`选择候选卖点 ${index + 1}`}
            label={<span className="ph-itemIndex">{index + 1}</span>}
          />
          <Input
            ref={textRef}
            type="text"
            value={candidate.text}
            maxLength={PRODUCT_LIMITS.sellingPointText}
            placeholder="候选卖点描述"
            aria-label={`候选卖点 ${index + 1} 描述`}
            onChange={(event) => onUpdateCandidate(candidate.id, { text: event.currentTarget.value })}
            onSelect={() => target.rememberSelection('text')}
            onMouseUp={() => target.rememberSelection('text')}
            onKeyUp={() => target.rememberSelection('text')}
          />
          <Button
            variant="secondary"
            size="sm"
            aria-label={`移除候选卖点 ${index + 1}`}
            onClick={() => onRemoveCandidate(candidate.id)}
            icon={<Trash2 size={13} aria-hidden="true" />}
          />
        </div>
        <Input
          ref={evidenceRef}
          type="text"
          value={candidate.evidence}
          maxLength={PRODUCT_LIMITS.sellingPointEvidence}
          placeholder="依据 / 原文说明（确认阶段 3 前必须填写；请核对事实后再采用）"
          aria-label={`候选卖点 ${index + 1} 依据`}
          onChange={(event) => onUpdateCandidate(candidate.id, { evidence: event.currentTarget.value })}
          onSelect={() => target.rememberSelection('evidence')}
          onMouseUp={() => target.rememberSelection('evidence')}
          onKeyUp={() => target.rememberSelection('evidence')}
        />
        <SellingPointTargetAction
          source="candidate"
          ariaLabel={`指哪改：AI 候选卖点 ${index + 1}`}
          hasContent={Boolean(candidate.text.trim() || candidate.evidence.trim())}
          disabled={targetDisabled}
          busy={targetBusy}
          targeting={target.targeting}
          note={target.targetNote}
          visible={Boolean(onTarget)}
          onMouseDown={target.rememberActiveSelection}
          onClick={target.handleTarget}
        />
      </div>
    </div>
  )
}
