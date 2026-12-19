import type { ReactNode } from 'react'
import { Check, Info } from 'lucide-react'
import type { SuperPageAppearance } from '../../super-workbench/page-contract.ts'
import './ui07.css'

/** UI-07 页面根：限定局部样式作用域，并如实透传外壳外观状态（只读）。 */
export function PageRoot({
  page,
  appearance,
  children,
}: {
  page: string
  appearance: SuperPageAppearance
  children: ReactNode
}) {
  return (
    <div
      className={`u07 u07-${page}`}
      data-ui07-page={page}
      data-ui07-theme={appearance.dark ? 'dark' : 'light'}
      data-ui07-glow={appearance.glow ? 'on' : 'off'}
    >
      {children}
    </div>
  )
}

/** 页内导语；外壳已渲染主 h1，这里只用 h2，不重复主标题。 */
export function PageLead({
  eyebrow,
  title,
  text,
  children,
}: {
  eyebrow: string
  title: string
  text: string
  children?: ReactNode
}) {
  return (
    <header className="u07-lead">
      <div className="u07-lead-copy">
        <span className="u07-eyebrow">{eyebrow}</span>
        <h2 className="u07-lead-title">{title}</h2>
        <p className="u07-lead-text">{text}</p>
      </div>
      {children ? <div className="u07-lead-actions">{children}</div> : null}
    </header>
  )
}

export type PillTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger' | 'muted'

export function Pill({
  tone = 'neutral',
  icon,
  children,
}: {
  tone?: PillTone
  icon?: ReactNode
  children: ReactNode
}) {
  return (
    <span className={`u07-pill u07-pill-${tone}`}>
      {icon}
      <span>{children}</span>
    </span>
  )
}

export type NoteTone = 'info' | 'accent' | 'warn' | 'danger' | 'ok'

export function Note({
  tone = 'info',
  icon,
  children,
}: {
  tone?: NoteTone
  icon?: ReactNode
  children: ReactNode
}) {
  return (
    <div className={`u07-note u07-note-${tone}`} role={tone === 'danger' || tone === 'warn' ? 'alert' : undefined}>
      <span className="u07-note-icon">{icon ?? <Info size={14} aria-hidden="true" />}</span>
      <div className="u07-note-body">{children}</div>
    </div>
  )
}

export interface SegmentedOption<T extends string> {
  readonly value: T
  readonly label: string
}

/** 纯界面分段选择：aria-pressed 表示当前选择，选中项带勾选图标而非只靠颜色。 */
export function Segmented<T extends string>({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string
  name: string
  value: T
  options: readonly SegmentedOption<T>[]
  onChange(next: T): void
}) {
  return (
    <div className="u07-seg" role="group" aria-label={label} data-ui07-segment={name}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            className="u07-seg-btn"
            data-ui07-seg-value={option.value}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
          >
            {active ? <Check size={13} aria-hidden="true" /> : null}
            <span>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export function ToggleRow({
  name,
  label,
  description,
  checked,
  onChange,
}: {
  name: string
  label: string
  description?: string
  checked: boolean
  onChange(next: boolean): void
}) {
  return (
    <div className="u07-toggle-row">
      <div className="u07-toggle-copy">
        <b>{label}</b>
        {description ? <small>{description}</small> : null}
      </div>
      <div className="u07-toggle-control">
        <span className="u07-toggle-state">{checked ? '已开启（示例）' : '已关闭（示例）'}</span>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          className="u07-switch"
          data-ui07-switch={name}
          onClick={() => onChange(!checked)}
        >
          <span className="u07-switch-knob" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export function Pair({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="u07-pair">
      <span className="u07-pair-label">{label}</span>
      <span className="u07-pair-value">{children}</span>
    </div>
  )
}

export function StatusLine({ state, children }: { state: string; children: ReactNode }) {
  return (
    <div className="u07-status-line" role="status" data-ui07-status={state}>
      <Info size={14} aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}
