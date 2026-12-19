/**
 * UI-06 页面共享小组件：页内状态条、分段按钮与表单外壳。
 * 所有提示都调用 props.notify，绝不发送网络请求或写入真实业务数据。
 */
import { useCallback, useState, type ReactNode } from 'react'
import { CloudOff, Info } from 'lucide-react'
import type { SuperPageAppearance, SuperPageProps } from '../../super-workbench/page-contract.ts'

export type NoticeTone = 'info' | 'ok' | 'warn'

export interface PreviewStatus {
  readonly tone: NoticeTone
  readonly text: string
}

export function usePreviewStatus(
  notify: SuperPageProps['notify'],
  initial = '本页为离线样例：所有切换只发生在当前页内存中，不发送、不生成、不写入真实数据。',
) {
  const [status, setStatus] = useState<PreviewStatus>({ tone: 'info', text: initial })
  const say = useCallback((text: string, tone: NoticeTone = 'info') => {
    setStatus({ tone, text })
    notify(text)
  }, [notify])
  return { status, say }
}

export function PageFrame({
  pageId,
  label,
  tagline,
  appearance,
  status,
  actions,
  children,
}: {
  readonly pageId: string
  readonly label: string
  readonly tagline: string
  readonly appearance: SuperPageAppearance
  readonly status: PreviewStatus
  readonly actions?: ReactNode
  readonly children: ReactNode
}) {
  return (
    <section
      className="ui06"
      data-ui06-page={pageId}
      data-ui06-dark={appearance.dark ? 'true' : 'false'}
      data-ui06-glow={appearance.glow ? 'on' : 'off'}
      aria-label={`${label} · UI 预览`}
    >
      <header className="ui06-top">
        <div className="ui06-top-copy">
          <span className="ui06-preview-pill"><CloudOff size={12} aria-hidden="true" /> UI 预览 · 离线示例</span>
          <p>{tagline}</p>
        </div>
        {actions ? <div className="ui06-top-actions">{actions}</div> : null}
      </header>
      <div
        className={`ui06-notice ui06-notice--${status.tone}`}
        role="status"
        aria-live="polite"
        data-ui06-notice={status.tone}
      >
        <Info size={14} aria-hidden="true" />
        <span>{status.text}</span>
      </div>
      {children}
    </section>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  readonly label: string
  readonly value: T
  readonly options: readonly { readonly value: T; readonly label: string }[]
  readonly onChange: (value: T) => void
}) {
  return (
    <div className="ui06-seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="ui06-seg-btn"
          aria-pressed={value === option.value}
          data-ui06-seg={option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Field({
  label,
  hint,
  children,
}: {
  readonly label: string
  readonly hint?: string
  readonly children: ReactNode
}) {
  return (
    <label className="ui06-field">
      <span className="ui06-field-head">
        <span>{label}</span>
        {hint ? <small>{hint}</small> : null}
      </span>
      {children}
    </label>
  )
}

export function CardHead({
  icon,
  title,
  sub,
  extra,
}: {
  readonly icon?: ReactNode
  readonly title: string
  readonly sub?: string
  readonly extra?: ReactNode
}) {
  return (
    <div className="ui06-card-head">
      <div className="ui06-card-head-main">
        {icon ? <span className="ui06-card-ico" aria-hidden="true">{icon}</span> : null}
        <div>
          <h2>{title}</h2>
          {sub ? <p>{sub}</p> : null}
        </div>
      </div>
      {extra ? <div className="ui06-card-head-extra">{extra}</div> : null}
    </div>
  )
}

export function GuardNote({ children }: { readonly children: ReactNode }) {
  return (
    <p className="ui06-guard-note">
      <span aria-hidden="true">✦</span>
      <span>{children}</span>
    </p>
  )
}
