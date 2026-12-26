import { useEffect, useRef, useState } from 'react'
import { Wand2 } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  INTRO_SOURCE_FROM_USER,
  INTRO_SOURCE_SUGGESTED,
} from '../options.ts'
import type { PersonaTargetHandler } from '../target-draft.ts'
import type { IntroFieldKey } from '../types.ts'

export interface PersonaArchiveFieldRowProps {
  readonly label: string
  /** Stable field key; targeting and edit callbacks never rely on array position. */
  readonly fieldKey: IntroFieldKey
  readonly value: string
  readonly pending: boolean
  readonly confirmed: boolean
  readonly source: string
  readonly targetDisabled: boolean
  /** Another persona handoff is in flight; keep field editing available. */
  readonly targetBusy?: boolean
  readonly onEditField: (fieldKey: IntroFieldKey, value: string) => void
  readonly onTarget?: PersonaTargetHandler
}

/** One displayed archive field with optional native selection/excerpt targeting. */
export function PersonaArchiveFieldRow({
  label,
  fieldKey,
  value,
  pending,
  confirmed,
  source,
  targetDisabled,
  targetBusy = false,
  onEditField,
  onTarget,
}: PersonaArchiveFieldRowProps) {
  const sourceLabel = source || (!pending && !confirmed ? INTRO_SOURCE_SUGGESTED : '')
  const bodyRef = useRef<HTMLParagraphElement | null>(null)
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
  }, [fieldKey, value, targetDisabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
    }
  }, [])

  const readBodySelection = (): string => {
    const container = bodyRef.current
    if (!container || typeof window === 'undefined') return ''
    const selection = window.getSelection()
    if (!selection || selection.isCollapsed) return ''
    const anchor = selection.anchorNode
    const focus = selection.focusNode
    if (!anchor || !focus || !container.contains(anchor) || !container.contains(focus)) return ''
    return selection.toString().trim()
  }

  const rememberBodySelection = (): void => {
    pendingSelectionRef.current = readBodySelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || targetDisabled || targetBusy || targeting || pending || !value) return
    // Mousedown remembers a still-live selection before the button takes focus;
    // keyboard activation falls back to reading the current selection.
    const selected = pendingSelectionRef.current || readBodySelection()
    pendingSelectionRef.current = ''
    const mode: 'selection' | 'whole' = selected ? 'selection' : 'whole'
    const target = { kind: 'field' as const, fieldKey, excerpt: selected || value, mode }
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把这一项人设信息的修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(target)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这一项人设信息带到原生对话；草稿与确认状态保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  return (
    <article className="persona-intro-field" data-persona-field={label}>
      <div className="persona-intro-field__head">
        <strong>{label}</strong>
        <span className={`persona-field-tag${confirmed ? ' is-done' : pending ? ' is-empty' : value ? ' is-pending' : ' is-empty'}`}>
          {confirmed ? '已确认' : pending ? '待补充' : value ? '待确认' : '待填写'}
        </span>
        {!pending && value && sourceLabel ? (
          <span className={`persona-field-source${source === INTRO_SOURCE_FROM_USER ? ' is-user' : ''}`}>
            {sourceLabel}
          </span>
        ) : null}
        {onTarget ? (
          <Button
            variant="secondary"
            size="sm"
            aria-label={`指哪改：${label}`}
            data-persona-target-pick="field"
            data-persona-target-field={fieldKey}
              disabled={targetDisabled || targetBusy || targeting || pending || !value}
            title="先选中这一项中的一小段，或在未选中时带入整项；只带到原生对话的修改说明，不改草稿、不自动确认或归档、不发送"
            icon={<Wand2 size={12} aria-hidden="true" />}
            onMouseDown={rememberBodySelection}
            onClick={() => void handleTarget()}
          >
            {targeting ? '正在带入…' : '指哪改'}
          </Button>
        ) : null}
        <Button
          variant="secondary"
          size="sm"
          aria-label={`编辑${label}`}
          data-persona-field-edit={fieldKey}
          onClick={() => onEditField(fieldKey, value)}
        >
          {value ? '编辑' : '填写'}
        </Button>
      </div>
      <p
        ref={bodyRef}
        className={`persona-intro-field__value${value && !pending ? '' : ' is-empty'}`}
        onMouseUp={rememberBodySelection}
        onKeyUp={rememberBodySelection}
      >
        {value || '尚未填写'}
      </p>
      {onTarget && targetNote ? (
        <p
          className="persona-intro-group__hint"
          role="status"
          data-persona-target-note="field"
          data-persona-target-field={fieldKey}
        >
          {targetNote}
        </p>
      ) : null}
    </article>
  )
}
