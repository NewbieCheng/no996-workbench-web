import { useCallback, useEffect, useRef, useState } from 'react'

interface SpaceContext {
  spaceId: string
  label: string
  controlOrigin: string
}

function SpaceIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3.5h5.2v5.2H3zM9.8 3.5H15v5.2H9.8zM3 9.9h5.2v4.6H3zM9.8 9.9H15v4.6H9.8z" />
    </svg>
  )
}

/**
 * Sidebar footer space switcher. The space's own official Host stays authoritative:
 * this only reads the loopback control origin (no credentials) and navigates the whole
 * page to the control chooser; it never proxies traffic or shares control tokens.
 */
export function SpaceSwitcher({ wide = true }: { wide?: boolean }) {
  const [context, setContext] = useState<SpaceContext | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/local/v1/space/context', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      })
      const body: any = await response.json().catch(() => null)
      if (!response.ok || body?.ok !== true || typeof body.spaceId !== 'string' || typeof body.controlOrigin !== 'string') {
        throw new Error(typeof body?.error?.message === 'string' ? body.error.message : `读取空间信息失败（${response.status}）`)
      }
      setContext({ spaceId: body.spaceId, label: typeof body.label === 'string' && body.label ? body.label : body.spaceId, controlOrigin: body.controlOrigin })
    } catch (loadError) {
      setContext(null)
      setError(loadError instanceof Error ? loadError.message : '读取空间信息失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (confirming) setConfirming(false)
        else setOpen(false)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, confirming])

  const label = context?.label ?? '当前空间'
  const state = error ? 'error' : context ? 'ready' : loading ? 'loading' : 'error'

  const continueSwitch = () => {
    if (!context || leaving) return
    setLeaving(true)
    try {
      // An empty space target tells the control page to stay on its chooser
      // instead of auto-entering the default space.
      window.location.assign(`${context.controlOrigin}/#space=`)
    } catch (switchError) {
      setLeaving(false)
      setError(switchError instanceof Error ? switchError.message : '无法打开控制页')
    }
  }

  return (
    <div className={`no996-space-switcher${wide ? ' is-wide' : ' is-rail'}${open ? ' is-open' : ''}`} data-no996-space-switcher-root="">
      <button
        ref={triggerRef}
        type="button"
        className="no996-space-switcher__trigger"
        data-no996-space-switch=""
        data-no996-space-switch-state={state}
        data-no996-space-id={context?.spaceId ?? ''}
        data-no996-space-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label} · 切换工作空间`}
        title={wide ? `${label} · 切换工作空间` : `当前空间：${label}（切换）`}
        onClick={() => { setOpen((value) => !value); setConfirming(false); if (error) void load() }}
      >
        <span className="no996-space-switcher__icon" aria-hidden="true"><SpaceIcon /></span>
        {wide ? (
          <span className="no996-space-switcher__text">
            <small>当前空间</small>
            <strong>{label}</strong>
          </span>
        ) : null}
        {wide ? <span className="no996-space-switcher__chevron" aria-hidden="true">⌄</span> : null}
      </button>
      {open ? (
        <div className="no996-space-switcher__popover" role="dialog" aria-label="切换工作空间" data-no996-space-switch-dialog="">
          <div className="no996-space-switcher__head">
            <strong>切换工作空间</strong>
            <button type="button" className="no996-space-switcher__close" aria-label="关闭切换空间面板" onClick={() => { setOpen(false); setConfirming(false); triggerRef.current?.focus() }}>×</button>
          </div>
          {context ? (
            <>
              <div className="no996-space-switcher__current" data-no996-space-current={context.spaceId}>
                <small>当前后台空间</small>
                <strong>{context.label}</strong>
                <code>{context.spaceId}</code>
              </div>
              {!confirming ? (
                <>
                  <p className="no996-space-switcher__hint">只切换后台工作空间。当前空间的会话、工作区目录、任务、审批和草稿留在原空间，不会复制到其他空间。</p>
                  <button
                    type="button"
                    className="no996-space-switcher__primary"
                    data-no996-space-action="switch"
                    onClick={() => setConfirming(true)}
                  >
                    去控制页选择其他空间…
                  </button>
                  <button type="button" className="no996-space-switcher__secondary" onClick={() => void load()} disabled={loading}>
                    {loading ? '刷新中…' : '刷新当前空间信息'}
                  </button>
                </>
              ) : (
                <div className="no996-space-switcher__confirm" role="alertdialog" aria-label="确认离开当前空间页面" data-no996-space-confirm="">
                  <p><strong>离开当前空间页面？</strong></p>
                  <p>未发送的输入不会自动带到另一个空间；运行中的任务和待审批仍留在本空间后台，返回后可继续查看。将整页跳到控制页，由你明确选择目标空间。</p>
                  <div className="no996-space-switcher__actions">
                    <button type="button" className="no996-space-switcher__secondary" data-no996-space-confirm-cancel="" onClick={() => { setConfirming(false); triggerRef.current?.focus() }} disabled={leaving}>留在这里</button>
                    <button type="button" className="no996-space-switcher__primary" data-no996-space-confirm-continue="" onClick={continueSwitch} disabled={leaving}>{leaving ? '正在打开控制页…' : '继续切换'}</button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="no996-space-switcher__error" role="alert" data-no996-space-error="">
              <p>{error || '正在读取当前空间信息…'}</p>
              <div className="no996-space-switcher__actions">
                <button type="button" className="no996-space-switcher__secondary" onClick={() => void load()} disabled={loading}>{loading ? '重试中…' : '重试'}</button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
