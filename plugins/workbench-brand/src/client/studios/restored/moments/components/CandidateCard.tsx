import { useEffect, useId, useRef, useState } from 'react'
import { Check, Copy, Pencil, Trash2, Wand2 } from 'lucide-react'
import {
  Button,
  Checkbox,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export interface CandidateCardProps {
  readonly kindLabel: string
  readonly versionLabel: string
  readonly body: string
  readonly adopted: boolean
  readonly disabled: boolean
  /** Optional provenance label, e.g. "AI 来源"; omitted for manual text. */
  readonly sourceLabel?: string
  /** True while another native-draft handoff is in flight; editing stays available. */
  readonly targetDisabled?: boolean
  readonly onSave: (body: string) => void
  readonly onToggleAdopt: (adopted: boolean) => void
  readonly onCopy: () => void
  readonly onRemove?: () => void
  /** Optional: carry a selected excerpt (or the whole version) to the native chat. */
  readonly onTarget?: (excerpt: string, mode: 'selection' | 'whole') => Promise<{
    readonly ok: boolean
    readonly message: string
  }>
}

/** 受控候选卡片：编辑草稿属于本卡片局部状态，保存后交回页面。 */
export function CandidateCard({
  kindLabel,
  versionLabel,
  body,
  adopted,
  disabled,
  sourceLabel,
  targetDisabled = false,
  onSave,
  onToggleAdopt,
  onCopy,
  onRemove,
  onTarget,
}: CandidateCardProps) {
  const uid = useId()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(body)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState('')
  const bodyRef = useRef<HTMLParagraphElement | null>(null)
  const pendingSelectionRef = useRef('')
  const targetRequestRef = useRef(0)
  const mountedRef = useRef(true)

  useEffect(() => {
    if (!editing) setDraft(body)
  }, [body, editing])

  useEffect(() => {
    pendingSelectionRef.current = ''
    targetRequestRef.current += 1
    setTargeting(false)
    setTargetNote('')
  }, [body])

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
    if (!onTarget || disabled || targetDisabled || targeting || !body.trim()) return
    // mousedown remembers a still-live selection before the button collapses it;
    // fall back to the current selection for keyboard activation.
    const selected = pendingSelectionRef.current || readBodySelection()
    pendingSelectionRef.current = ''
    const mode: 'selection' | 'whole' = selected ? 'selection' : 'whole'
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把这一版的修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(selected || body, mode)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这一版带到原生对话；文案保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  const finishEdit = (): void => {
    const trimmed = draft.trim()
    if (!trimmed) return
    onSave(trimmed)
    setEditing(false)
  }

  return (
    <article className={`mm-contentCard${adopted ? ' is-adopted' : ''}`}>
      <header className="mm-contentCard__head">
        <span className="mm-contentCard__order">
          {kindLabel} · {versionLabel}
        </span>
        <span className="mm-contentCard__tags">
          {sourceLabel ? <span className="mm-sourceTag">{sourceLabel}</span> : null}
          <span className={`mm-demoChip${adopted ? ' is-adopted' : ''}`}>{adopted ? '已采纳' : '候选'}</span>
        </span>
      </header>
      {editing ? (
        <div className="mm-form">
          <label className="mm-srOnly" htmlFor={`${uid}-body`}>
            {kindLabel}正文（编辑中）
          </label>
          <TextArea
            id={`${uid}-body`}
            containerClassName="mm-editField"
            textareaClassName="mm-editTextarea"
            aria-label={`${kindLabel}正文（编辑中）`}
            rows={6}
            maxLength={5000}
            value={draft}
            disabled={disabled}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="mm-form__actions">
            <Button size="sm" disabled={disabled} onClick={() => setEditing(false)}>
              取消
            </Button>
            <Button size="sm"
              disabled={disabled || !draft.trim()}
              onClick={finishEdit}
              icon={<Check size={12} aria-hidden="true" />}
            >
              完成编辑
            </Button>
          </div>
        </div>
      ) : (
        <p
          ref={bodyRef}
          className="mm-contentCard__body"
          onMouseUp={rememberBodySelection}
          onKeyUp={rememberBodySelection}
        >
          {body}
        </p>
      )}
      {!editing ? (
        <footer className="mm-contentCard__foot">
          <Checkbox
            checked={adopted}
            disabled={disabled}
            aria-label={`采纳${kindLabel}`}
            onChange={onToggleAdopt}
            label={adopted ? '已采纳' : '采纳'}
            containerClassName="mm-checkboxField"
          />
          <div className="mm-contentCard__actions">
            <Button size="sm"
              disabled={disabled}
              onClick={() => {
                setDraft(body)
                setEditing(true)
              }}
              icon={<Pencil size={12} aria-hidden="true" />}
            >
              编辑
            </Button>
            <Button size="sm"
              disabled={disabled}
              onClick={onCopy}
              icon={<Copy size={12} aria-hidden="true" />}
            >
              复制
            </Button>
            {onTarget ? (
              <Button
                size="sm"
                variant="secondary"
                data-mm-action="target-pick"
                disabled={disabled || targetDisabled || targeting || !body.trim()}
                title="先选中文中的一小段，或在未选时带入整版；只带位置与节选，不自动发送"
                icon={<Wand2 size={12} aria-hidden="true" />}
                onMouseDown={rememberBodySelection}
                onClick={() => void handleTarget()}
              >
                {targeting ? '正在带入…' : '指哪改'}
              </Button>
            ) : null}
            {onRemove ? (
              <Button
                size="sm"
                tone="danger"
                aria-label={`移除${kindLabel}候选`}
                title="移除候选；已加入发布计划的文案不受影响"
                disabled={disabled}
                onClick={onRemove}
                icon={<Trash2 size={12} aria-hidden="true" />}
              />
            ) : null}
          </div>
        </footer>
      ) : null}
      {!editing && targetNote ? (
        <p className="mm-fieldHint mm-targetNote" role="status" data-mm-target-note="">{targetNote}</p>
      ) : null}
    </article>
  )
}
