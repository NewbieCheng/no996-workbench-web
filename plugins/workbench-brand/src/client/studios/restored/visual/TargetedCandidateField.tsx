import { useEffect, useRef, useState } from 'react'
import { Wand2 } from 'lucide-react'
import {
  Button,
  Input,
  TextArea,
} from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { VisualCandidateField } from './config.ts'
import { candidateDisplayLabel } from './model.ts'
import {
  readVisualOutputTargetSelection,
  type VisualOutputTarget,
  type VisualOutputTargetHandler,
} from './output-target.ts'

export interface TargetedCandidateFieldProps {
  readonly field: VisualCandidateField
  readonly inputId: string
  readonly rewriteRunning: boolean
  readonly rewriteTargetKey: string
  readonly stale: boolean
  readonly targetDisabled: boolean
  /** True while another native-draft handoff is in flight; only disables targeting. */
  readonly targetBusy?: boolean
  readonly onCandidateChange: (key: string, value: string) => void
  readonly onRewrite: (field: VisualCandidateField) => void
  /** Optional: carry a selected phrase (or the whole field) to the native chat. */
  readonly onTarget?: VisualOutputTargetHandler
}

/** One editable text-plan field preserving official field rewrite and local targeting. */
export function TargetedCandidateField({
  field,
  inputId,
  rewriteRunning,
  rewriteTargetKey,
  stale,
  targetDisabled,
  targetBusy = false,
  onCandidateChange,
  onRewrite,
  onTarget,
}: TargetedCandidateFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const pendingSelectionRef = useRef('')
  const targetRequestRef = useRef(0)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState('')
  const displayLabel = candidateDisplayLabel(field.label) || '文字候选'

  useEffect(() => {
    pendingSelectionRef.current = ''
    targetRequestRef.current += 1
    setTargeting(false)
    setTargetNote('')
  }, [field.key, field.value, targetDisabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
    }
  }, [])

  const readSelection = (): string => {
    const input: HTMLInputElement | HTMLTextAreaElement | null = field.multiline
      ? textareaRef.current
      : inputRef.current
    if (!input) return ''
    return readVisualOutputTargetSelection(field.value, input.selectionStart ?? -1, input.selectionEnd ?? -1)
  }

  const rememberSelection = (): void => {
    pendingSelectionRef.current = readSelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || targetDisabled || targetBusy || stale || rewriteRunning || targeting || !field.value.trim()) return
    // Mousedown remembers a live input/textarea selection before the button takes focus.
    const selected = pendingSelectionRef.current || readSelection()
    pendingSelectionRef.current = ''
    const mode: 'selection' | 'whole' = selected ? 'selection' : 'whole'
    const target: VisualOutputTarget = {
      fieldKey: field.key,
      fieldLabel: displayLabel,
      excerpt: selected || field.value,
      mode,
    }
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把这项文字的修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(target)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这项文字候选带到原生对话；文字方案与草稿保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  return (
    <div className="rv-field" data-visual-candidate={field.key}>
      <label className="rv-label" htmlFor={inputId}>
        <span>{field.label}</span>
        <span className="rv-count">{field.value.length}/{field.maxLength}</span>
      </label>
      {field.multiline ? (
        <TextArea
          ref={textareaRef}
          id={inputId}
          rows={field.key === 'aiPlan' || field.key.endsWith(':copy') ? 3 : 2}
          value={field.value}
          maxLength={field.maxLength}
          disabled={rewriteRunning}
          data-visual-candidate-input={field.key}
          onChange={(event) => onCandidateChange(field.key, event.currentTarget.value)}
          onMouseUp={rememberSelection}
          onKeyUp={rememberSelection}
          onSelect={rememberSelection}
        />
      ) : (
        <Input
          ref={inputRef}
          id={inputId}
          type="text"
          value={field.value}
          maxLength={field.maxLength}
          disabled={rewriteRunning}
          data-visual-candidate-input={field.key}
          onChange={(event) => onCandidateChange(field.key, event.currentTarget.value)}
          onMouseUp={rememberSelection}
          onKeyUp={rememberSelection}
          onSelect={rememberSelection}
        />
      )}
      <div className="rv-actions" style={{ justifyContent: 'space-between' }}>
        {field.hint ? (
          <span className="rv-count" style={{ textAlign: 'left' }}>{field.hint}</span>
        ) : <span />}
        <div className="rv-actions">
          {onTarget ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-visual-target-pick={field.key}
              disabled={targetDisabled || targetBusy || stale || rewriteRunning || targeting || !field.value.trim()}
              aria-label={`指哪改：${displayLabel}`}
              title="先选中这项文字中的一小段，或在未选中时带入整项；只带位置与节选到原生对话，不改草稿、不改写其他字段、不生成或上传图片、不自动发送"
              icon={<Wand2 size={12} aria-hidden="true" />}
              onMouseDown={rememberSelection}
              onClick={() => void handleTarget()}
            >
              {targeting ? '正在带入…' : '指哪改'}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-visual-rewrite-target={field.key}
            disabled={stale || rewriteRunning || !field.value.trim()}
            aria-label={`改写此项：${displayLabel}`}
            title="只局部改写这一项候选，不改动其他字段与左侧草稿"
            onClick={() => onRewrite(field)}
          >
            {rewriteRunning && rewriteTargetKey === field.key ? '正在改写…' : '改写此项'}
          </Button>
        </div>
      </div>
      {onTarget && targetNote ? (
        <p className="rv-notice" role="status" data-visual-target-note={field.key}>{targetNote}</p>
      ) : null}
    </div>
  )
}
