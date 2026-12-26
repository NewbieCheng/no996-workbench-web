import { useEffect, useRef, useState } from 'react'
import { Wand2 } from 'lucide-react'
import {
  Button,
  TextArea,
} from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  readProductTargetSelection,
  type ProductDocTargetKey,
} from './target-draft.ts'

export interface ProductDocTargetFieldProps {
  readonly docKey: ProductDocTargetKey
  readonly artifactTitle: string
  readonly docLabel: string
  readonly value: string
  readonly hint?: string
  readonly targetDisabled: boolean
  /** True while another native-draft handoff is in flight; does not clear the active note. */
  readonly targetBusy?: boolean
  readonly onEdit: (content: string) => void
  /** Optional: carry a selected excerpt (or the whole document) to the native chat. */
  readonly onTarget?: (
    excerpt: string,
    mode: 'selection' | 'whole',
  ) => Promise<{ readonly ok: boolean; readonly message: string }>
}

/** Controlled stage document with exact local selection capture and bounded handoff. */
export function ProductDocTargetField({
  docKey,
  artifactTitle,
  docLabel,
  value,
  hint,
  targetDisabled,
  targetBusy = false,
  onEdit,
  onTarget,
}: ProductDocTargetFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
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
  }, [docKey, value, targetDisabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
    }
  }, [])

  const readSelection = (): string => {
    const textarea = textareaRef.current
    if (!textarea) return ''
    return readProductTargetSelection(value, textarea.selectionStart, textarea.selectionEnd)
  }

  const rememberSelection = (): void => {
    pendingSelectionRef.current = readSelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || targetDisabled || targetBusy || targeting || !value.trim()) return
    // Mousedown captures the live textarea selection before the button takes focus.
    // Keyboard activation falls back to the textarea's current offsets.
    const selected = pendingSelectionRef.current || readSelection()
    pendingSelectionRef.current = ''
    const mode: 'selection' | 'whole' = selected ? 'selection' : 'whole'
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把文档修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(selected || value, mode)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这份产品文档带到原生对话；当前文档与确认状态保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  return (
    <>
      <TextArea
        ref={textareaRef}
        label={`《${docLabel}》正文（可编辑，编辑后需重新确认）`}
        hint={hint}
        rows={15}
        value={value}
        maxLength={9000}
        spellCheck={false}
        aria-label={`${docLabel}正文`}
        data-product-doc={docKey}
        onChange={(event) => onEdit(event.currentTarget.value)}
        onMouseUp={rememberSelection}
        onKeyUp={rememberSelection}
        onSelect={rememberSelection}
      />
      {onTarget ? (
        <div className="ph-stageActions">
          <Button
            variant="secondary"
            size="sm"
            data-product-doc-target={docKey}
            disabled={targetDisabled || targetBusy || targeting || !value.trim()}
            title="先在正文中选中一小段，或在未选中时带入整篇；只带位置与节选，不保存、不自动改写、不发送"
            icon={<Wand2 size={12} aria-hidden="true" />}
            onMouseDown={rememberSelection}
            onClick={() => void handleTarget()}
          >
            {targeting ? '正在带入…' : '指哪改'}
          </Button>
          <span className="ph-hint">
            先在此正文中选中一小段；未选中则带入整篇。只带给对话的位置与节选，不修改《{artifactTitle}》。
          </span>
        </div>
      ) : null}
      {onTarget && targetNote ? (
        <p className="ph-hint" role="status" data-product-doc-target-note={docKey}>{targetNote}</p>
      ) : null}
    </>
  )
}
