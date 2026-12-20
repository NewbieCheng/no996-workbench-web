import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { BrandSymbol } from '../shell/brand-logo.tsx'
import { KitButton } from '../design-kit/index.ts'
import { BRAND_TITLE } from '../tokens.ts'

function InfoIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="9" r="6.8" />
      <path d="M9 8.4v4.1" />
      <circle cx="9" cy="5.7" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function AboutFooterAction({ wide = true }: { wide?: boolean }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <button
        type="button"
        className="no996-about-trigger"
        data-no996-about-trigger=""
        aria-label="关于我们"
        title="关于我们"
        onClick={() => setOpen(true)}
      >
        <InfoIcon size={15} />
        {wide ? <span>关于我们</span> : null}
      </button>
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="no996-about__backdrop"
              role="presentation"
              onClick={(event) => {
                if (event.target === event.currentTarget) setOpen(false)
              }}
            >
              <div className="no996-about__dialog" role="dialog" aria-modal="true" aria-label="关于我们">
                <div className="no996-about__head">
                  <span className="no996-about__brand">
                    <BrandSymbol size={24} />
                    <strong>{BRAND_TITLE}</strong>
                  </span>
                  <button type="button" className="no996-about__close" aria-label="关闭关于我们" onClick={() => setOpen(false)}>×</button>
                </div>
                <p className="no996-about__desc">
                  面向内容创作、电商视觉与团队协作的 AI 工作台，基于官方 DSH Web 原生对话与执行链构建。
                </p>
                <div className="no996-about__meta">
                  <span>品牌</span>
                  <span>今天不加班 AI</span>
                </div>
                <div className="no996-about__meta">
                  <span>外观</span>
                  <span>浅色 / 深色双模式</span>
                </div>
                <div className="no996-about__actions">
                  <KitButton variant="primary" onClick={() => setOpen(false)}>知道了</KitButton>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
