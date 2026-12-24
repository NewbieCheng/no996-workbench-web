/**
 * media-studios 页面共享小组件：页内状态条、分段按钮与表单外壳。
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
      className="media-studios"
      data-media-studios-page={pageId}
      data-media-studios-dark={appearance.dark ? 'true' : 'false'}
      data-media-studios-glow={appearance.glow ? 'on' : 'off'}
      aria-label={`${label} · UI 预览`}
    >
      <header className="media-studios-top">
        <div className="media-studios-top-copy">
          <span className="media-studios-preview-pill"><CloudOff size={12} aria-hidden="true" /> UI 预览 · 离线示例</span>
          <p>{tagline}</p>
        </div>
        {actions ? <div className="media-studios-top-actions">{actions}</div> : null}
      </header>
      <div
        className={`media-studios-notice media-studios-notice--${status.tone}`}
        role="status"
        aria-live="polite"
        data-media-studios-notice={status.tone}
      >
        <Info size={14} aria-hidden="true" />
        <span>{status.text}</span>
      </div>
      {children}
    </section>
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
    <label className="media-studios-field">
      <span className="media-studios-field-head">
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
    <div className="media-studios-card-head">
      <div className="media-studios-card-head-main">
        {icon ? <span className="media-studios-card-ico" aria-hidden="true">{icon}</span> : null}
        <div>
          <h2>{title}</h2>
          {sub ? <p>{sub}</p> : null}
        </div>
      </div>
      {extra ? <div className="media-studios-card-head-extra">{extra}</div> : null}
    </div>
  )
}

export function GuardNote({ children }: { readonly children: ReactNode }) {
  return (
    <p className="media-studios-guard-note">
      <span aria-hidden="true">✦</span>
      <span>{children}</span>
    </p>
  )
}
