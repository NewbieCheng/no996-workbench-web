import { useEffect, useId, useState } from 'react'
import { Check, Copy, Pencil } from 'lucide-react'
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
  readonly onSave: (body: string) => void
  readonly onToggleAdopt: (adopted: boolean) => void
  readonly onCopy: () => void
}

/** 受控候选卡片：编辑草稿属于本卡片局部状态，保存后交回页面。 */
export function CandidateCard({
  kindLabel,
  versionLabel,
  body,
  adopted,
  disabled,
  onSave,
  onToggleAdopt,
  onCopy,
}: CandidateCardProps) {
  const uid = useId()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(body)

  useEffect(() => {
    if (!editing) setDraft(body)
  }, [body, editing])

  const finishEdit = (): void => {
    const trimmed = draft.trim()
    if (!trimmed) return
    onSave(trimmed)
    setEditing(false)
  }

  return (
    <article className="mm-contentCard">
      <header className="mm-contentCard__head">
        <span className="mm-contentCard__order">
          {kindLabel} · {versionLabel}
        </span>
        <span className="mm-demoChip">{adopted ? '已采纳' : '候选'}</span>
      </header>
      {editing ? (
        <div className="mm-form">
          <label className="mm-srOnly" htmlFor={`${uid}-body`}>
            {kindLabel}正文（编辑中）
          </label>
          <TextArea
            id={`${uid}-body`}
            className="mm-textareaWrap"
            textareaClassName="mm-textarea"
            aria-label={`${kindLabel}正文（编辑中）`}
            rows={6}
            maxLength={5000}
            value={draft}
            disabled={disabled}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="mm-form__actions">
            <Button className="mm-btn mm-btn--sm mm-btn--ghost" disabled={disabled} onClick={() => setEditing(false)}>
              取消
            </Button>
            <Button
              className="mm-btn mm-btn--sm mm-btn--soft"
              disabled={disabled || !draft.trim()}
              onClick={finishEdit}
              icon={<Check size={12} aria-hidden="true" />}
            >
              完成编辑
            </Button>
          </div>
        </div>
      ) : (
        <p className="mm-contentCard__body">{body}</p>
      )}
      {!editing ? (
        <footer className="mm-contentCard__foot">
          <Checkbox
            checked={adopted}
            disabled={disabled}
            aria-label={`采纳${kindLabel}`}
            onChange={onToggleAdopt}
            label={adopted ? '已采纳' : '采纳'}
            className="mm-contentCard__current"
            containerClassName="mm-checkboxField"
          />
          <div className="mm-contentCard__actions">
            <Button
              className="mm-btn mm-btn--sm mm-btn--ghost"
              disabled={disabled}
              onClick={() => {
                setDraft(body)
                setEditing(true)
              }}
              icon={<Pencil size={12} aria-hidden="true" />}
            >
              编辑
            </Button>
            <Button
              className="mm-btn mm-btn--sm mm-btn--ghost"
              disabled={disabled}
              onClick={onCopy}
              icon={<Copy size={12} aria-hidden="true" />}
            >
              复制
            </Button>
          </div>
        </footer>
      ) : null}
    </article>
  )
}
