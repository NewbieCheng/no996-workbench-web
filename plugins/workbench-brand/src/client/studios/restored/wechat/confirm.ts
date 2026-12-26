/**
 * Small page-local confirmation queue for the WeChat studio.
 *
 * Renders through the shared ConfirmDialog from the page; persistence/history
 * callbacks await the user's explicit answer instead of a native browser prompt.
 */
import { useCallback, useRef, useState } from 'react'

export interface WechatConfirmRequest {
  readonly title: string
  readonly message: string
  readonly confirmLabel: string
  readonly cancelLabel?: string
  readonly tone?: 'default' | 'danger'
}

export type WechatConfirmHandler = (request: WechatConfirmRequest) => Promise<boolean>

export interface WechatConfirmDialogProps {
  readonly open: boolean
  readonly title: string
  readonly message: string
  readonly confirmLabel: string
  readonly cancelLabel?: string
  readonly tone?: 'default' | 'danger'
  readonly onClose: () => void
  readonly onConfirm: () => void
}

interface PendingWechatConfirm extends WechatConfirmRequest {
  readonly resolve: (ok: boolean) => void
}

export function useWechatConfirm(): {
  readonly ask: WechatConfirmHandler
  readonly dialogProps: WechatConfirmDialogProps
} {
  const [pending, setPending] = useState<PendingWechatConfirm | null>(null)
  const pendingRef = useRef<PendingWechatConfirm | null>(null)

  const ask = useCallback((request: WechatConfirmRequest): Promise<boolean> => (
    new Promise<boolean>((resolve) => {
      // A second request supersedes the first without treating it as confirmed.
      pendingRef.current?.resolve(false)
      const next: PendingWechatConfirm = { ...request, resolve }
      pendingRef.current = next
      setPending(next)
    })
  ), [])

  const settle = useCallback((ok: boolean): void => {
    const current = pendingRef.current
    pendingRef.current = null
    setPending(null)
    current?.resolve(ok)
  }, [])

  const onClose = useCallback((): void => settle(false), [settle])
  const onConfirm = useCallback((): void => settle(true), [settle])

  const dialogProps: WechatConfirmDialogProps = pending
    ? {
        open: true,
        title: pending.title,
        message: pending.message,
        confirmLabel: pending.confirmLabel,
        ...(pending.cancelLabel !== undefined ? { cancelLabel: pending.cancelLabel } : {}),
        ...(pending.tone !== undefined ? { tone: pending.tone } : {}),
        onClose,
        onConfirm,
      }
    : { open: false, title: '', message: '', confirmLabel: '确定', onClose, onConfirm }

  return { ask, dialogProps }
}
