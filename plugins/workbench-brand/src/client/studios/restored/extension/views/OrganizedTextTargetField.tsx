/**
 * Controlled「AI 素材整理」textarea with optional local targeting.
 *
 * Preserves the original field attributes and controlled updates. A target
 * click carries the remembered/live textarea selection, or the whole note
 * when nothing is selected, to the native chat via `onTarget`.
 */
import { useEffect, useRef, useState } from 'react'
import { Wand2 } from 'lucide-react'
import { Button, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  readExtensionOrganizedSelection,
  type ExtensionOrganizedTarget,
  type ExtensionOrganizedTargetHandler,
} from '../target-draft.ts'

export interface OrganizedTextTargetFieldProps {
  readonly value: string
  readonly maxLength: number
  readonly targetDisabled: boolean
  readonly onValueChange: (text: string) => void
  readonly onTarget?: ExtensionOrganizedTargetHandler
}

export function OrganizedTextTargetField({
  value,
  maxLength,
  targetDisabled,
  onValueChange,
  onTarget,
}: OrganizedTextTargetFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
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
  }, [value, targetDisabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
      targetInFlightRef.current = false
    }
  }, [])

  const readSelection = (): string => {
    const textarea = textareaRef.current
    if (!textarea) return ''
    return readExtensionOrganizedSelection(
      value,
      textarea.selectionStart ?? -1,
      textarea.selectionEnd ?? -1,
    )
  }

  const rememberSelection = (): void => {
    pendingSelectionRef.current = readSelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || targetDisabled || targeting || targetInFlightRef.current || !value.trim()) return
    // mousedown remembers the live textarea selection before the button takes focus.
    const selected = pendingSelectionRef.current || readSelection()
    pendingSelectionRef.current = ''
    const target: ExtensionOrganizedTarget = {
      excerpt: selected || value,
      mode: selected ? 'selection' : 'whole',
    }
    const requestId = ++targetRequestRef.current
    targetInFlightRef.current = true
    setTargeting(true)
    setTargetNote({ tone: 'sending', text: '正在把这段整理文字的修改位置带到原生对话，尚未发送…' })
    try {
      const result = await onTarget(target)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote({ tone: result.ok ? 'done' : 'error', text: result.message })
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote({
        tone: 'error',
        text: '未能把这段整理文字带到原生对话；整理文字、素材勾选与历史版本保持不变。',
      })
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) {
        targetInFlightRef.current = false
        setTargeting(false)
      }
    }
  }

  return (
    <>
      <TextArea
        ref={textareaRef}
        rows={4}
        value={value}
        maxLength={maxLength}
        placeholder="勾选素材后点击「AI 整理素材（仅文本）」，AI 只返回文字整理结果；也可以在这里手写整理笔记。"
        aria-label="AI 素材整理文本"
        data-rext-organized-text=""
        onChange={(event) => onValueChange(event.target.value)}
        onMouseUp={rememberSelection}
        onKeyUp={rememberSelection}
        onSelect={rememberSelection}
      />
      {onTarget ? (
        <div className="rext-organizeTargetRow">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-rext-organized-target=""
            disabled={targetDisabled || targeting || !value.trim()}
            aria-label="指哪改：AI 素材整理文本"
            title="先在整理文本中选中一小段，或未选中时带入整段；只带位置与节选到原生对话，不改整理文字、素材勾选或历史版本，不采集、不上传、不发布、不自动发送"
            icon={<Wand2 size={12} aria-hidden="true" />}
            onMouseDown={rememberSelection}
            onClick={() => void handleTarget()}
          >
            {targeting ? '正在带入…' : '指哪改'}
          </Button>
          <span className="rext-inlineNote">选区或整段可带入原生对话改写；不自动发送。</span>
        </div>
      ) : null}
      {onTarget && targetNote ? (
        <p
          className={`rext-handoffNote is-${targetNote.tone}`}
          role={targetNote.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          data-rext-organized-target-note=""
        >
          {targetNote.text}
        </p>
      ) : null}
    </>
  )
}
