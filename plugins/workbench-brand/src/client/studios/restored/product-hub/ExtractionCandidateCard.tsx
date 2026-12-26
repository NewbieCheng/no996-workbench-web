/**
 * One editable product-extraction candidate card with explicit check/edit and
 * optional local「指哪改」. The candidate, original intake and draft remain
 * controlled by the page; this component never confirms or saves anything.
 */
import { useEffect, useRef, useState } from 'react'
import { Wand2 } from 'lucide-react'
import {
  Button,
  Checkbox,
  Input,
} from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { readProductTargetSelection } from './target-draft.ts'
import {
  EXTRACTION_VALUE_LIMITS,
} from './extraction.ts'
import type {
  ExtractionCandidate,
} from './types.ts'
import type {
  ExtractionTargetHandler,
  ProductExtractionTarget,
} from './extraction-target-draft.ts'

export interface ExtractionCandidateCardProps {
  readonly candidate: ExtractionCandidate
  readonly index: number
  readonly fieldLabel: string
  readonly existingValue: string
  readonly targetDisabled: boolean
  /** Another native-draft handoff is in flight; disable only this target button. */
  readonly targetBusy?: boolean
  readonly onToggle: () => void
  readonly onValueChange: (value: string) => void
  readonly onTarget?: ExtractionTargetHandler
}

export function ExtractionCandidateCard({
  candidate,
  index,
  fieldLabel,
  existingValue,
  targetDisabled,
  targetBusy = false,
  onToggle,
  onValueChange,
  onTarget,
}: ExtractionCandidateCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const pendingSelectionRef = useRef('')
  const targetRequestRef = useRef(0)
  const targetInFlightRef = useRef(false)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState<{
    readonly tone: 'sending' | 'done' | 'error'
    readonly text: string
  } | null>(null)

  useEffect(() => {
    pendingSelectionRef.current = ''
    targetRequestRef.current += 1
    targetInFlightRef.current = false
    setTargeting(false)
    setTargetNote(null)
  }, [candidate.id, candidate.field, candidate.value, targetDisabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
      targetInFlightRef.current = false
    }
  }, [])

  const readSelection = (): string => {
    const input = inputRef.current
    if (!input) return ''
    const start = input.selectionStart
    const end = input.selectionEnd
    if (start === null || end === null) return ''
    return readProductTargetSelection(candidate.value, start, end)
  }

  const rememberSelection = (): void => {
    pendingSelectionRef.current = readSelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || targetDisabled || targetBusy || targeting || targetInFlightRef.current || !candidate.value.trim()) return
    // mousedown remembers the live input selection before the button takes focus.
    const selected = pendingSelectionRef.current || readSelection()
    pendingSelectionRef.current = ''
    const target: ProductExtractionTarget = {
      candidateId: candidate.id,
      excerpt: selected || candidate.value,
      mode: selected ? 'selection' : 'whole',
    }
    const requestId = ++targetRequestRef.current
    targetInFlightRef.current = true
    setTargeting(true)
    setTargetNote({ tone: 'sending', text: '正在把这条识别候选的修改位置带到原生对话，尚未发送…' })
    try {
      const outcome = await onTarget(target)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote({ tone: outcome.ok ? 'done' : 'error', text: outcome.message })
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote({
        tone: 'error',
        text: '未能把这条识别候选带到原生对话；候选、勾选与草稿保持不变。',
      })
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) {
        targetInFlightRef.current = false
        setTargeting(false)
      }
    }
  }

  const showTarget = Boolean(onTarget)
  const edited = candidate.originalValue !== undefined
    && candidate.value.trim() !== candidate.originalValue.trim()
  return (
    <div
      className="ph-extractItem"
      data-extract-candidate={candidate.field}
      data-extract-candidate-id={candidate.id}
      data-extract-manual={edited ? 'true' : undefined}
    >
      <div className="ph-itemHead">
        <Checkbox
          checked={candidate.selected}
          onChange={onToggle}
          aria-label={`选择识别字段 ${fieldLabel} ${index + 1}`}
          label={<span className="ph-extractField">{fieldLabel}</span>}
        />
        <Input
          ref={inputRef}
          type="text"
          value={candidate.value}
          maxLength={EXTRACTION_VALUE_LIMITS[candidate.field]}
          placeholder={`候选${fieldLabel}`}
          aria-label={`候选字段 ${fieldLabel} 值`}
          onChange={(event) => onValueChange(event.currentTarget.value)}
          onMouseUp={rememberSelection}
          onKeyUp={rememberSelection}
          onSelect={rememberSelection}
        />
      </div>
      <p className="ph-extractQuote" data-extract-quote="">
        <span className="ph-extractQuoteLabel">原文依据：</span>
        {candidate.quote}
      </p>
      {edited ? (
        <p className="ph-extractCurrent" data-extract-edited="true">
          <strong>已手改（与官方会话原始识别值不同）</strong>：原识别值为「{candidate.originalValue}」。
          上方原文依据仍是原始引文，手改后的值不再与原文逐字对应，请自行核对依据后再勾选确认。
        </p>
      ) : null}
      {existingValue && existingValue !== candidate.value ? (
        <p className="ph-extractCurrent">当前草稿：{existingValue}（勾选并确认后将替换为上方候选）</p>
      ) : null}
      {candidate.field === 'sellingPoint' ? (
        <p className="ph-extractCurrent">确认后追加到核心卖点，依据使用上面的原文引用；达到上限或重复时跳过。</p>
      ) : null}
      {showTarget ? (
        <div className="ph-stageActions">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-product-extract-target={candidate.id}
            disabled={targetDisabled || targetBusy || targeting || !candidate.value.trim()}
            aria-label={`指哪改：识别候选 ${fieldLabel}`}
            title="先在这条候选值中选中一小段，或未选中时带入整条；只带位置与节选到原生对话，不改原始资料、候选勾选、依据或产品草稿，不重新识别、不确认写入、不自动发送"
            icon={<Wand2 size={12} aria-hidden="true" />}
            onMouseDown={rememberSelection}
            onClick={() => void handleTarget()}
          >
            {targeting ? '正在带入…' : '指哪改'}
          </Button>
          <span className="ph-hint">选段或整条可带入原生对话改写；候选仍未确认写入。</span>
        </div>
      ) : null}
      {showTarget && targetNote ? (
        <p
          className="ph-hint"
          role={targetNote.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          data-product-extract-target-note={candidate.id}
        >
          {targetNote.text}
        </p>
      ) : null}
    </div>
  )
}
