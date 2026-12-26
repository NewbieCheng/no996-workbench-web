import { useId, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export interface PlanComposerProps {
  readonly disabled: boolean
  readonly defaultDate: string
  readonly onAdd: (input: { readonly body: string; readonly date: string; readonly timeHint: string }) => void
}

/** Manual path: add one post to the plan without any AI or scheduling. */
export function PlanComposer({ disabled, defaultDate, onAdd }: PlanComposerProps) {
  const uid = useId()
  const [body, setBody] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [timeHint, setTimeHint] = useState('20:00')

  const submit = (): void => {
    const trimmed = body.trim()
    if (!trimmed || !date) return
    onAdd({ body: trimmed, date, timeHint: timeHint.trim() })
    setBody('')
  }

  return (
    <div className="mm-planComposer" data-mm-plan-composer="">
      <TextArea
        id={`${uid}-body`}
        label="手动添加一条"
        hint="不经过 AI 也能直接写进发布计划；只保存在本页草稿，发布由你手动完成。"
        containerClassName="mm-brief__field"
        textareaClassName="mm-brief__textarea"
        aria-label="手动添加发布计划正文"
        rows={3}
        maxLength={5000}
        value={body}
        disabled={disabled}
        placeholder="写下要发的一条朋友圈文案…"
        onChange={(event) => setBody(event.target.value)}
      />
      <div className="mm-planComposer__row">
        <Input
          id={`${uid}-date`}
          label="日期"
          type="date"
          value={date}
          disabled={disabled}
          onChange={(event) => setDate(event.target.value)}
        />
        <Input
          id={`${uid}-time`}
          label="时间建议（文本）"
          type="text"
          placeholder="如 20:00 或 晚饭后"
          maxLength={40}
          value={timeHint}
          disabled={disabled}
          onChange={(event) => setTimeHint(event.target.value)}
        />
        <Button
          variant="primary"
          size="sm"
          disabled={disabled || !body.trim() || !date}
          onClick={submit}
          icon={<Plus size={12} aria-hidden="true" />}
        >
          加入计划
        </Button>
      </div>
      <p className="mm-fieldHint">时间建议只是文本，不会自动定时、调度或发送。</p>
    </div>
  )
}
