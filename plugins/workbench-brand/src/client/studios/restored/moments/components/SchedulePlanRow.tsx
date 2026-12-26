/**
 * One adopted publish-schedule entry. Time editing and removal stay local to
 * the page; optional「指哪改」only carries a located copy excerpt to chat.
 */
import { useEffect, useRef, useState } from 'react'
import { CalendarDays, Wand2, X } from 'lucide-react'
import { Button, Input } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { KIND_LABEL, type MomentSchedule } from '../options.ts'
import { formatSlotLabel } from '../model.ts'

export interface SchedulePlanRowProps {
  readonly schedule: MomentSchedule
  readonly disabled: boolean
  /** True while another native-draft handoff is in flight; time editing stays available. */
  readonly targetDisabled?: boolean
  readonly onUpdateTime: (id: string, scheduledAt: string) => void
  readonly onRemove: (id: string) => void
  /** Optional: carry a selected excerpt (or the whole adopted copy) to native chat. */
  readonly onTarget?: (
    schedule: MomentSchedule,
    excerpt: string,
    mode: 'selection' | 'whole',
  ) => Promise<{ readonly ok: boolean; readonly message: string }>
}

export function SchedulePlanRow({
  schedule,
  disabled,
  targetDisabled = false,
  onUpdateTime,
  onRemove,
  onTarget,
}: SchedulePlanRowProps) {
  const bodyRef = useRef<HTMLSpanElement | null>(null)
  const pendingSelectionRef = useRef('')
  const targetRequestRef = useRef(0)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState('')

  useEffect(() => {
    pendingSelectionRef.current = ''
    targetRequestRef.current += 1
    setTargeting(false)
    setTargetNote('')
  }, [schedule.id, schedule.body, schedule.kind, disabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
    }
  }, [])

  const readSelection = (): string => {
    const container = bodyRef.current
    if (!container || typeof window === 'undefined') return ''
    const selection = window.getSelection()
    if (!selection || selection.isCollapsed) return ''
    const anchor = selection.anchorNode
    const focus = selection.focusNode
    if (!anchor || !focus || !container.contains(anchor) || !container.contains(focus)) return ''
    return selection.toString().trim()
  }

  const rememberSelection = (): void => {
    pendingSelectionRef.current = readSelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || disabled || targetDisabled || targeting || !schedule.body.trim()) return
    const selected = pendingSelectionRef.current || readSelection()
    pendingSelectionRef.current = ''
    const mode: 'selection' | 'whole' = selected ? 'selection' : 'whole'
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把这条已采纳文案的修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(schedule, selected || schedule.body, mode)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这条已采纳文案带到原生对话；文案、时间与发布安排保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  return (
    <li className="mm-planItem" data-mm-plan-id={schedule.id}>
      <div className="mm-planItem__time">
        <CalendarDays size={14} aria-hidden="true" />
        <label className="mm-planTime">
          <span className="mm-dirTag">{formatSlotLabel(schedule.scheduledAt)}</span>
          <Input
            className="mm-inputWrap"
            containerClassName="mm-inputField"
            inputClassName="mm-input"
            type="datetime-local"
            aria-label={`${KIND_LABEL[schedule.kind]}建议发布时间`}
            value={schedule.scheduledAt}
            disabled={disabled}
            onChange={(event) => onUpdateTime(schedule.id, event.target.value)}
          />
        </label>
      </div>
      <div className="mm-planItem__copy">
        <span className="mm-planItem__kind">{KIND_LABEL[schedule.kind]} · 已采纳文案</span>
        <span
          ref={bodyRef}
          className="mm-topicText"
          title={schedule.body}
          onMouseUp={rememberSelection}
          onKeyUp={rememberSelection}
        >
          {schedule.body}
        </span>
      </div>
      <div className="mm-planItem__actions">
        {onTarget ? (
          <Button
            size="sm"
            variant="secondary"
            data-mm-action="plan-target-pick"
            disabled={disabled || targetDisabled || targeting || !schedule.body.trim()}
            title="先选中文案中的一小段，或在未选时带入整条；只带位置与节选，不改发布时间、发布安排，不自动发送"
            icon={<Wand2 size={12} aria-hidden="true" />}
            onMouseDown={rememberSelection}
            onClick={() => void handleTarget()}
          >
            {targeting ? '正在带入…' : '指哪改'}
          </Button>
        ) : null}
        <Button
          tone="danger"
          size="sm"
          aria-label="移除安排"
          title="移除安排"
          disabled={disabled}
          onClick={() => onRemove(schedule.id)}
          icon={<X size={13} aria-hidden="true" />}
        />
      </div>
      {onTarget && targetNote ? (
        <p className="mm-fieldHint mm-targetNote" role="status" data-mm-plan-target-note="">{targetNote}</p>
      ) : null}
    </li>
  )
}
