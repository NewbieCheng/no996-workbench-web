/**
 * Local「指哪改」button and status for one preview text field.
 * Renders nothing unless the parent decides the host callback is available.
 */
import { Wand2 } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { XhsTextTargetField } from '../text-target-draft.ts'
import type { XhsTextTargetNote } from '../hooks/useXhsTextTarget.ts'

export function XhsTextTargetAction({
  field,
  index,
  compact = false,
  label,
  disabled,
  targeting,
  note,
  onMouseDown,
  onClick,
}: {
  readonly field: XhsTextTargetField
  readonly index?: number
  readonly compact?: boolean
  readonly label: string
  readonly disabled: boolean
  readonly targeting: boolean
  readonly note: XhsTextTargetNote | null
  readonly onMouseDown: () => void
  readonly onClick: () => void
}) {
  const button = (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      data-xhs-text-target={field}
      data-xhs-text-index={index}
      disabled={disabled || targeting}
      aria-label={`指哪改：${label}`}
      title="先在这段文字中选中一小段，或未选中时带入整项/整篇/整条/整块；只带位置与节选到原生对话，不改草稿、建议、拆解、标签、逐页图片或历史，不重新生成、追加、重绘图片、保存、发布或自动发送"
      icon={<Wand2 size={12} aria-hidden="true" />}
      onMouseDown={onMouseDown}
      onClick={onClick}
    >
      {targeting ? '正在带入…' : '指哪改'}
    </Button>
  )
  const noteNode = note ? (
    <p
      className={`xhs-hint xhs-textTargetNote is-${note.tone}`}
      role={note.tone === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      data-xhs-text-target-note={field}
      data-xhs-text-note-index={index}
    >
      {note.text}
    </p>
  ) : null
  if (compact) {
    return (
      <div className="xhs-textTargetCompact">
        {button}
        {noteNode}
      </div>
    )
  }
  return (
    <>
      <div className="xhs-textTargetRow">
        {button}
        <span className="xhs-hint">
          选中一小段或直接带入整项/整篇；只写修改位置与节选，不修改草稿、不自动发送。
        </span>
      </div>
      {noteNode}
    </>
  )
}
