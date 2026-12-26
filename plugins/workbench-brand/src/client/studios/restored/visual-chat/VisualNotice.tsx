/** Single honest status / alert line for the visual workbench. Pure display. */
export interface NoticeLineProps {
  readonly tone: string
  readonly message: string
  readonly role?: 'status' | 'alert'
  readonly hook: string
}

export function NoticeLine({ tone, message, role = 'status', hook }: NoticeLineProps) {
  const kind = tone === 'error' || tone === 'warning' ? 'alert' : 'status'
  return (
    <p className={`vc-message is-${tone}`} role={role === 'alert' ? 'alert' : kind} data-vc-notice={hook}>
      {message}
    </p>
  )
}
