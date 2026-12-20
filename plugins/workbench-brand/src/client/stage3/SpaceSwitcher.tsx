import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { isAbortError, loadSpaceContext, type SpaceContext } from '../shell/space-context.ts'

function SpaceIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 3.5h5.2v5.2H3zM9.8 3.5H15v5.2H9.8zM3 9.9h5.2v4.6H3zM9.8 9.9H15v4.6H9.8z" />
    </svg>
  )
}

/**
 * Space-switch trigger reparented to the official workspace heading row.
 *
 * DSH rc.4 exposes the whole `sidebar.workspaces` section as a single slot and
 * no public slot beside its native heading. Rather than replacing the native
 * directory/session browser, this plugin appends its own small button to that
 * existing heading via a React portal and hides only the non-interactive text
 * label. The official workspace browser, search and actions remain untouched.
 * The portal and scoped CSS disappear with this plugin; all data still belongs
 * to the current space's official Host and switching only navigates to the
 * control page. No token is read or shared.
 */
export function SpaceSwitcher({ wide = true }: { wide?: boolean }) {
  const [context, setContext] = useState<SpaceContext | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [headingHost, setHeadingHost] = useState<HTMLElement | null>(null)
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const mountedRef = useRef(true)

  const load = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)
    try {
      const next = await loadSpaceContext(controller.signal)
      if (!mountedRef.current || controller.signal.aborted) return
      setContext(next)
    } catch (loadError) {
      if (!mountedRef.current || controller.signal.aborted || isAbortError(loadError)) return
      setContext(null)
      setError(loadError instanceof Error && loadError.message.trim().length > 0 ? loadError.message : '读取空间信息失败')
    } finally {
      if (mountedRef.current && !controller.signal.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    void load()
    return () => {
      mountedRef.current = false
      abortRef.current?.abort()
    }
  }, [load])

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined
    let active = true
    const locate = (): void => {
      const host = document.querySelector<HTMLElement>('[data-sidebar-workspace-header]')
      if (!active || !host) return
      setHeadingHost((current) => current === host ? current : host)
    }
    locate()
    const observer = new MutationObserver(locate)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      active = false
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!headingHost) return undefined
    headingHost.setAttribute('data-no996-space-host', '')
    return () => { headingHost.removeAttribute('data-no996-space-host') }
  }, [headingHost])

  const close = useCallback(() => {
    setOpen(false)
    setConfirming(false)
    triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      if (confirming) setConfirming(false)
      else close()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, confirming, close])

  useEffect(() => {
    if (!open) return
    if (confirming) {
      dialogRef.current?.querySelector<HTMLButtonElement>('[data-no996-space-confirm-cancel]')?.focus()
      return
    }
    dialogRef.current?.querySelector<HTMLButtonElement>('[data-no996-space-action="switch"]')?.focus()
  }, [open, confirming])

  useEffect(() => {
    if (!open) return undefined
    const update = (): void => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect || typeof window === 'undefined') return
      const width = Math.min(310, Math.max(240, window.innerWidth - 24))
      setPopoverPosition({
        top: Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - 140)),
        left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
      })
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [open])

  const continueSwitch = () => {
    if (!context || leaving) return
    setLeaving(true)
    try {
      // An empty target keeps the control page on its chooser instead of
      // auto-entering the default space; the user explicitly picks the target.
      window.location.assign(`${context.controlOrigin}/#space=`)
    } catch (switchError) {
      setLeaving(false)
      setError(switchError instanceof Error ? switchError.message : '无法打开控制页')
    }
  }

  const state = error ? 'error' : context ? 'ready' : loading ? 'loading' : 'error'
  const triggerLabel = context ? `工作区，当前 ${context.label}，切换工作区` : '工作区，切换'

  if (!headingHost) return null

  return createPortal(
    <div className={`no996-space-top no996-space-switcher${wide ? ' is-wide' : ' is-rail'}${open ? ' is-open' : ''}`} data-no996-space-switcher-root="">
      <button
        ref={triggerRef}
        type="button"
        className="no996-space-switcher__trigger"
        data-no996-space-switch=""
        data-no996-space-switch-state={state}
        data-no996-space-id={context?.spaceId ?? ''}
        data-no996-space-label={context?.label ?? '切换空间'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={triggerLabel}
        title={context ? `${context.label} · 切换工作区` : '切换工作区'}
        onClick={() => {
          if (open) { close(); return }
          setOpen(true)
          setConfirming(false)
          if (error !== null) void load()
        }}
      >
        <span className="no996-space-switcher__icon" aria-hidden="true"><SpaceIcon /></span>
        <span className="no996-space-switcher__label">工作区</span>
        <span className="no996-space-switcher__chevron" aria-hidden="true">⌄</span>
      </button>
      {open ? (
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="no996-space-switcher__popover"
          role="dialog"
          aria-label={context ? `切换工作区，当前 ${context.label}` : '切换工作区'}
          data-no996-space-switch-dialog=""
          style={popoverPosition ?? undefined}
        >
          <div className="no996-space-switcher__head">
            <strong>切换工作区</strong>
            <button type="button" className="no996-space-switcher__close" aria-label="关闭切换空间面板" onClick={close}>×</button>
          </div>
          {context ? (
            <>
              <div className="no996-space-switcher__current" data-no996-space-current={context.spaceId}>
                <small>当前工作区</small>
                <strong>{context.label}</strong>
              </div>
              {!confirming ? (
                <>
                  <p className="no996-space-switcher__hint">只切换工作区，不迁移或复制会话与数据。当前工作区的会话、目录、任务、审批和草稿留在原处，返回后可继续。</p>
                  <button
                    type="button"
                    className="no996-space-switcher__primary"
                    data-no996-space-action="switch"
                    onClick={() => setConfirming(true)}
                  >
                    选择其他工作区…
                  </button>
                  <button type="button" className="no996-space-switcher__secondary" onClick={() => void load()} disabled={loading}>
                    {loading ? '刷新中…' : '刷新工作区信息'}
                  </button>
                </>
              ) : (
                <div className="no996-space-switcher__confirm" role="alertdialog" aria-label="确认离开当前工作区页面" data-no996-space-confirm="">
                  <p><strong>离开当前工作区页面？</strong></p>
                  <p>未发送的输入不会自动带到另一个工作区；运行中的任务和待审批仍留在原工作区后台。将打开工作区选择页，由你明确选择目标。</p>
                  <div className="no996-space-switcher__actions">
                    <button type="button" className="no996-space-switcher__secondary" data-no996-space-confirm-cancel="" onClick={() => setConfirming(false)} disabled={leaving}>留在这里</button>
                    <button type="button" className="no996-space-switcher__primary" data-no996-space-confirm-continue="" onClick={continueSwitch} disabled={leaving}>{leaving ? '正在打开选择页…' : '继续切换'}</button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="no996-space-switcher__error" role="alert" data-no996-space-error="">
              <p>{error || '正在读取当前工作区信息…'}</p>
              <div className="no996-space-switcher__actions">
                <button type="button" className="no996-space-switcher__secondary" onClick={() => void load()} disabled={loading}>{loading ? '重试中…' : '重试'}</button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>,
    headingHost,
  )
}
