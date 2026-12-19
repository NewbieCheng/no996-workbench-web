import { useId, useState, type ReactNode } from 'react'
import {
  Check,
  CircleDot,
  FileText,
  Info,
  MessageCircle,
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Quote,
  ShieldCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  appendDraft,
  draftCharCount,
  type CheckItem,
  type MemoryRef,
  type Ui05PageId,
} from './content-data.ts'

/* ------------------------------------------------------------------ */
/* 反馈：既更新页内状态行，也通知外壳的预览提示                         */
/* ------------------------------------------------------------------ */

export interface Ui05Feedback {
  readonly feedback: string
  announce(message: string): void
}

export function useUi05Feedback(notify: SuperPageProps['notify']): Ui05Feedback {
  const [feedback, setFeedback] = useState('所有修改只保留在当前页面内存中，刷新后恢复示例内容。')
  function announce(message: string) {
    setFeedback(message)
    notify(`UI 预览 · ${message}`)
  }
  return { feedback, announce }
}

/** 把一段结构化引用追加进共享草稿；重复内容不会重复写入。 */
export function citeBlock(
  props: Pick<SuperPageProps, 'draft' | 'setDraft'>,
  announce: (message: string) => void,
  block: string,
  noun: string,
): void {
  const result = appendDraft(props.draft, block)
  if (!result.added) {
    announce(`${noun}已在共享草稿中，没有重复写入。`)
    return
  }
  props.setDraft(result.next)
  announce(`${noun}已引用到共享草稿（仅本页内存，不发送给模型）。`)
}

/* ------------------------------------------------------------------ */
/* 页面骨架：统一的提示条、条件栏开关与两栏布局                         */
/* ------------------------------------------------------------------ */

export interface PageShellProps {
  readonly pageId: Ui05PageId
  readonly variant: string
  readonly eyebrow: string
  readonly icon: LucideIcon
  readonly title: string
  readonly description: string
  readonly actions?: ReactNode
  readonly feedback: string
  readonly asideLabel?: string
  readonly aside: ReactNode
  readonly children: ReactNode
}

export function PageShell({
  pageId,
  variant,
  eyebrow,
  icon,
  title,
  description,
  actions,
  feedback,
  asideLabel,
  aside,
  children,
}: PageShellProps) {
  const [asideOpen, setAsideOpen] = useState(true)
  const baseId = useId()
  const headingId = `${baseId}-heading`
  const asideId = `${baseId}-aside`
  const Icon = icon
  return (
    <div className="ui05" data-ui05-page={pageId} data-ui05-variant={variant}>
      <section className="ui05-brief" aria-labelledby={headingId}>
        <div className="ui05-brief-head">
          <span className="ui05-brief-icon" aria-hidden="true"><Icon size={18} strokeWidth={1.75} /></span>
          <div className="ui05-brief-copy">
            <span className="ui05-eyebrow">{eyebrow}</span>
            <h2 id={headingId}>{title}</h2>
            <p>{description}</p>
          </div>
        </div>
        {actions ? <div className="ui05-brief-actions">{actions}</div> : null}
      </section>

      <div className="ui05-statusline">
        <span className="ui05-local-tag">
          <CircleDot size={12} strokeWidth={1.9} aria-hidden="true" /> 离线样例 · 仅内存
        </span>
        <span className="ui05-feedback" role="status" aria-live="polite">
          <Info size={13} strokeWidth={1.75} aria-hidden="true" /><span>{feedback}</span>
        </span>
        <button
          type="button"
          className="ui05-btn ui05-btn-ghost ui05-aside-toggle"
          aria-expanded={asideOpen}
          aria-controls={asideId}
          onClick={() => setAsideOpen((value) => !value)}
        >
          {asideOpen
            ? <PanelRightClose size={15} strokeWidth={1.75} aria-hidden="true" />
            : <PanelRightOpen size={15} strokeWidth={1.75} aria-hidden="true" />}
          {asideOpen ? '收起条件栏' : '展开条件栏'}
        </button>
      </div>

      <div className="ui05-grid" data-aside={asideOpen ? 'open' : 'closed'}>
        <div className="ui05-main">{children}</div>
        <aside
          id={asideId}
          className="ui05-aside"
          hidden={!asideOpen}
          aria-label={asideLabel ?? '条件栏与记忆引用'}
        >
          {aside}
        </aside>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 条件栏：卡片、首次确认按钮、共享草稿、记忆引用、检查清单             */
/* ------------------------------------------------------------------ */

export interface AsideCardProps {
  readonly title: string
  readonly hint?: string
  readonly badge?: string
  readonly children: ReactNode
}

export function AsideCard({ title, hint, badge, children }: AsideCardProps) {
  return (
    <section className="ui05-aside-card">
      <header className="ui05-aside-head">
        <h3>{title}</h3>
        {badge ? <span className="ui05-mini-badge">{badge}</span> : null}
      </header>
      {hint ? <p className="ui05-aside-hint">{hint}</p> : null}
      <div className="ui05-aside-body">{children}</div>
    </section>
  )
}

export interface ConfirmButtonProps {
  readonly children: ReactNode
  readonly confirmLabel: string
  readonly className?: string
  readonly onArm?: () => void
  readonly onConfirm: () => void
}

/** 两段式确认：第一次点击只进入待确认态，第二次点击才执行；失焦自动复原。 */
export function ConfirmButton({
  children,
  confirmLabel,
  className,
  onArm,
  onConfirm,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false)
  return (
    <button
      type="button"
      className={`${className ?? 'ui05-btn ui05-btn-ghost'} ${armed ? 'is-armed' : ''}`.trim()}
      data-armed={armed ? 'true' : 'false'}
      aria-live="polite"
      onClick={() => {
        if (!armed) {
          setArmed(true)
          onArm?.()
          return
        }
        setArmed(false)
        onConfirm()
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? confirmLabel : children}
    </button>
  )
}

export interface DraftReferenceCardProps {
  readonly draft: string
  readonly setDraft: SuperPageProps['setDraft']
  readonly assistant: SuperPageProps['assistant']
  readonly announce: (message: string) => void
}

export function DraftReferenceCard({ draft, setDraft, assistant, announce }: DraftReferenceCardProps) {
  const trimmed = draft.trim()
  return (
    <AsideCard title="共享草稿" badge={`${draftCharCount(draft)} 字符`} hint="与右侧 AI 对话共用同一份草稿；这里只改动本页内存，不发送给模型。">
      {trimmed ? (
        <blockquote className="ui05-draft-snippet">{trimmed}</blockquote>
      ) : (
        <p className="ui05-draft-empty">
          <FileText size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>草稿为空。点击页面里的「引用到草稿」，把当前内容放进这里，右侧助手会看到同一份文字。</span>
        </p>
      )}
      <div className="ui05-aside-actions">
        <button
          type="button"
          className="ui05-btn ui05-btn-primary ui05-btn-block"
          onClick={() => {
            assistant.openPanel()
            announce('右侧 AI 对话与当前页面共用草稿；不会创建新会话，也不会自动发送。')
          }}
        >
          <MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" /> 打开 AI 助手看草稿
        </button>
        {trimmed ? (
          <ConfirmButton
            className="ui05-btn ui05-btn-ghost ui05-btn-block"
            confirmLabel="再点一次清空草稿"
            onArm={() => announce('再次点击将清空共享草稿，只影响本地内存。')}
            onConfirm={() => {
              setDraft('')
              announce('共享草稿已清空（仅本页内存）。')
            }}
          >
            清空共享草稿
          </ConfirmButton>
        ) : null}
      </div>
    </AsideCard>
  )
}

export function MemoryReferences({ items }: { readonly items: readonly MemoryRef[] }) {
  return (
    <AsideCard
      title="记忆引用（示例）"
      badge="只读样例"
      hint="以下为界面演示用的只读引用，未连接 MyBrain / Memory Engine，不会注入真实会话或写回记忆库。"
    >
      <ul className="ui05-memory-list">
        {items.map((item) => (
          <li key={`${item.label}-${item.source}`}>
            <span className="ui05-memory-icon" aria-hidden="true"><Quote size={13} strokeWidth={1.75} /></span>
            <div>
              <b>{item.label}</b>
              <small>{item.source}</small>
            </div>
          </li>
        ))}
      </ul>
      <p className="ui05-aside-foot"><ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" /> 示例引用仅供写作时对照，不代表已授权召回。</p>
    </AsideCard>
  )
}

export function Checklist({ items }: { readonly items: readonly CheckItem[] }) {
  return (
    <ul className="ui05-checklist">
      {items.map((item) => (
        <li key={item.id} data-ok={item.ok ? 'true' : 'false'}>
          <span className="ui05-check-icon" aria-hidden="true">
            {item.ok
              ? <Check size={12} strokeWidth={2.2} />
              : <Minus size={12} strokeWidth={2.2} />}
          </span>
          <span className="ui05-check-copy">
            <b>{item.label}</b>
            <small>{item.detail}</small>
          </span>
          <em>{item.ok ? '通过' : '待调整'}</em>
        </li>
      ))}
    </ul>
  )
}

/* ------------------------------------------------------------------ */
/* 表单与选项                                                          */
/* ------------------------------------------------------------------ */

export interface TextFieldProps {
  readonly label: string
  readonly value: string
  readonly onChange: (next: string) => void
  readonly placeholder?: string
  readonly hint?: string
  readonly maxLength?: number
  readonly wide?: boolean
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  maxLength,
  wide,
}: TextFieldProps) {
  const id = useId()
  return (
    <div className={`ui05-field ${wide ? 'ui05-field-wide' : ''}`.trim()}>
      <label className="ui05-field-label" htmlFor={id}>
        <span>{label}</span>
        {maxLength ? <em>{value.length}/{maxLength}</em> : null}
      </label>
      <input
        id={id}
        className="ui05-input"
        type="text"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? <small className="ui05-field-hint">{hint}</small> : null}
    </div>
  )
}

export interface TextAreaFieldProps {
  readonly label: string
  readonly value: string
  readonly onChange: (next: string) => void
  readonly placeholder?: string
  readonly hint?: string
  readonly maxLength?: number
  readonly rows?: number
  readonly wide?: boolean
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  maxLength,
  rows = 4,
  wide = true,
}: TextAreaFieldProps) {
  const id = useId()
  return (
    <div className={`ui05-field ${wide ? 'ui05-field-wide' : ''}`.trim()}>
      <label className="ui05-field-label" htmlFor={id}>
        <span>{label}</span>
        {maxLength ? <em>{value.length}/{maxLength}</em> : null}
      </label>
      <textarea
        id={id}
        className="ui05-textarea"
        value={value}
        placeholder={placeholder}
        rows={rows}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? <small className="ui05-field-hint">{hint}</small> : null}
    </div>
  )
}

export interface SegmentedOption<T extends string> {
  readonly value: T
  readonly label: string
  readonly icon?: LucideIcon
}

export interface SegmentedProps<T extends string> {
  readonly ariaLabel: string
  readonly value: T
  readonly onChange: (next: T) => void
  readonly options: readonly SegmentedOption<T>[]
  readonly size?: 'md' | 'sm'
}

export function Segmented<T extends string>({
  ariaLabel,
  value,
  onChange,
  options,
  size = 'md',
}: SegmentedProps<T>) {
  return (
    <div className={`ui05-segmented ui05-segmented-${size}`} role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = option.value === value
        const OptionIcon = option.icon
        return (
          <button
            key={option.value}
            type="button"
            className={active ? 'is-active' : ''}
            aria-pressed={active}
            onClick={() => {
              if (!active) onChange(option.value)
            }}
          >
            {OptionIcon ? <OptionIcon size={14} strokeWidth={1.75} aria-hidden="true" /> : null}
            <span>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export interface ChoiceOption<T extends string> {
  readonly value: T
  readonly label: string
  readonly description?: string
  readonly hint?: string
}

export interface ChoiceChipsProps<T extends string> {
  readonly ariaLabel: string
  readonly value: T
  readonly onChange: (next: T) => void
  readonly options: readonly ChoiceOption<T>[]
}

export function ChoiceChips<T extends string>({
  ariaLabel,
  value,
  onChange,
  options,
}: ChoiceChipsProps<T>) {
  return (
    <div className="ui05-choices" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            className={`ui05-choice ${active ? 'is-active' : ''}`.trim()}
            aria-pressed={active}
            data-choice={option.value}
            onClick={() => {
              if (!active) onChange(option.value)
            }}
          >
            <span className="ui05-choice-top">
              <b>{option.label}</b>
              {active ? <Check size={13} strokeWidth={2.1} aria-hidden="true" /> : null}
            </span>
            {option.description ? <small>{option.description}</small> : null}
            {option.hint ? <em>{option.hint}</em> : null}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 小型展示件                                                          */
/* ------------------------------------------------------------------ */

export function SourceBadge({ children }: { readonly children: ReactNode }) {
  return <span className="ui05-source-badge"><ShieldCheck size={12} strokeWidth={1.75} aria-hidden="true" />{children}</span>
}

export function ActionNote({ children }: { readonly children: ReactNode }) {
  return (
    <p className="ui05-action-note">
      <Info size={13} strokeWidth={1.75} aria-hidden="true" /><span>{children}</span>
    </p>
  )
}
