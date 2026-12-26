/**
 * One post inside the date-based publish plan. Date and time suggestion are
 * plain text/date fields (never a scheduler); editing, copying, moving within
 * a day and removal stay local to the page. Optional「指哪改」only carries a
 * located copy excerpt to the native chat draft.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, CalendarDays, Check, Copy, Pencil, Wand2, X } from 'lucide-react'
import { Button, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { KIND_LABEL, type MomentPlanItem } from '../options.ts'
import { formatPlanDate } from '../model.ts'

export interface SchedulePlanRowProps {
  readonly schedule: MomentPlanItem
  readonly disabled: boolean
  /** True while another native-draft handoff is in flight; local edits stay available. */
  readonly targetDisabled?: boolean
  readonly onUpdateDate: (id: string, date: string) => void
  readonly onUpdateTimeHint: (id: string, timeHint: string) => void
  readonly onUpdateBody: (id: string, body: string) => void
  readonly onMove: (id: string, direction: -1 | 1) => void
  readonly onCopy: (item: MomentPlanItem) => void
  readonly onRemove: (id: string) => void
  /** Optional: carry a selected excerpt (or the whole copy) to native chat. */
  readonly onTarget?: (
    schedule: MomentPlanItem,
    excerpt: string,
    mode: 'selection' | 'whole',
  ) => Promise<{ readonly ok: boolean; readonly message: string }>
}

export function SchedulePlanRow({
  schedule,
  disabled,
  targetDisabled = false,
  onUpdateDate,
  onUpdateTimeHint,
  onUpdateBody,
  onMove,
  onCopy,
  onRemove,
  onTarget,
}: SchedulePlanRowProps) {
  const uid = useId()
  const bodyRef = useRef<HTMLSpanElement | null>(null)
  const pendingSelectionRef = useRef('')
  const targetRequestRef = useRef(0)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState('')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(schedule.body)

  useEffect(() => {
    if (!editing) setDraft(schedule.body)
  }, [schedule.body, editing])

  useEffect(() => {
    pendingSelectionRef.current = ''
    targetRequestRef.current += 1
    setTargeting(false)
    setTargetNote('')
  }, [schedule.id, schedule.body, schedule.kind, schedule.date, schedule.timeHint, disabled])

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
    setTargetNote('正在把这条发布计划的修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(schedule, selected || schedule.body, mode)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这条发布计划带到原生对话；文案、日期与时间建议保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  const finishEdit = (): void => {
    const trimmed = draft.trim()
    if (!trimmed) return
    onUpdateBody(schedule.id, trimmed)
    setEditing(false)
  }

  return (
    <li className="mm-planItem" data-mm-plan-id={schedule.id} data-mm-plan-date={schedule.date}>
      <div className="mm-planItem__time">
        <CalendarDays size={14} aria-hidden="true" />
        <label className="mm-planTime">
          <span className="mm-dirTag">{formatPlanDate(schedule.date)}</span>
          <Input
            className="mm-inputWrap"
            containerClassName="mm-inputField"
            inputClassName="mm-input"
            type="date"
            aria-label={`${KIND_LABEL[schedule.kind]}建议日期`}
            value={schedule.date}
            disabled={disabled}
            onChange={(event) => onUpdateDate(schedule.id, event.target.value)}
          />
        </label>
        <label className="mm-planTime">
          <span className="mm-dirTag">时间建议</span>
          <Input
            className="mm-inputWrap"
            containerClassName="mm-inputField"
            inputClassName="mm-input"
            type="text"
            aria-label={`${KIND_LABEL[schedule.kind]}时间建议`}
            placeholder="如 20:00 或 晚饭后"
            maxLength={40}
            value={schedule.timeHint}
            disabled={disabled}
            onChange={(event) => onUpdateTimeHint(schedule.id, event.target.value)}
          />
        </label>
      </div>
      <div className="mm-planItem__copy">
        <span className="mm-planItem__kind">
          {KIND_LABEL[schedule.kind]} · 发布计划{schedule.origin === 'ai' ? ' · AI 来源' : ' · 手动'}
        </span>
        {editing ? (
          <div className="mm-form">
            <label className="mm-srOnly" htmlFor={`${uid}-body`}>
              {KIND_LABEL[schedule.kind]}发布计划正文（编辑中）
            </label>
            <TextArea
              id={`${uid}-body`}
              containerClassName="mm-editField"
              textareaClassName="mm-editTextarea"
              aria-label={`${KIND_LABEL[schedule.kind]}发布计划正文（编辑中）`}
              rows={4}
              maxLength={5000}
              value={draft}
              disabled={disabled}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className="mm-form__actions">
              <Button size="sm" disabled={disabled} onClick={() => setEditing(false)}>
                取消
              </Button>
              <Button
                size="sm"
                disabled={disabled || !draft.trim()}
                onClick={finishEdit}
                icon={<Check size={12} aria-hidden="true" />}
              >
                完成编辑
              </Button>
            </div>
          </div>
        ) : (
          <span
            ref={bodyRef}
            className="mm-topicText"
            title={schedule.body}
            onMouseUp={rememberSelection}
            onKeyUp={rememberSelection}
          >
            {schedule.body}
          </span>
        )}
      </div>
      <div className="mm-planItem__actions">
        {!editing ? (
          <>
            <Button
              size="sm"
              disabled={disabled}
              onClick={() => {
                setDraft(schedule.body)
                setEditing(true)
              }}
              icon={<Pencil size={12} aria-hidden="true" />}
            >
              编辑
            </Button>
            <Button
              size="sm"
              disabled={disabled}
              onClick={() => onCopy(schedule)}
              icon={<Copy size={12} aria-hidden="true" />}
            >
              复制
            </Button>
            {onTarget ? (
              <Button
                size="sm"
                variant="secondary"
                data-mm-action="plan-target-pick"
                disabled={disabled || targetDisabled || targeting || !schedule.body.trim()}
                title="先选中文案中的一小段，或在未选时带入整条；只带位置与节选，不改日期、时间建议，不自动发送"
                icon={<Wand2 size={12} aria-hidden="true" />}
                onMouseDown={rememberSelection}
                onClick={() => void handleTarget()}
              >
                {targeting ? '正在带入…' : '指哪改'}
              </Button>
            ) : null}
            <Button
              size="sm"
              aria-label="上移"
              title="在同一天内上移"
              disabled={disabled}
              onClick={() => onMove(schedule.id, -1)}
              icon={<ArrowUp size={12} aria-hidden="true" />}
            />
            <Button
              size="sm"
              aria-label="下移"
              title="在同一天内下移"
              disabled={disabled}
              onClick={() => onMove(schedule.id, 1)}
              icon={<ArrowDown size={12} aria-hidden="true" />}
            />
            <Button
              tone="danger"
              size="sm"
              aria-label="移除计划"
              title="移除计划"
              disabled={disabled}
              onClick={() => onRemove(schedule.id)}
              icon={<X size={13} aria-hidden="true" />}
            />
          </>
        ) : null}
      </div>
      {!editing && onTarget && targetNote ? (
        <p className="mm-fieldHint mm-targetNote" role="status" data-mm-plan-target-note="">{targetNote}</p>
      ) : null}
    </li>
  )
}
