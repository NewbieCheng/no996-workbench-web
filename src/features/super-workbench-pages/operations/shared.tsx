import type { CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { useInRouterContext, useNavigate } from 'react-router-dom'
import { Info } from 'lucide-react'
import { SUPER_PREVIEW_CLASSIC_PATH, superPreviewSearch, type SuperPageId } from '../../super-workbench/model.ts'
import { MISSION_TABS, getPixelPerson, type MissionTabId } from './data.ts'
import { pixelAvatarRects, type StatusTone } from './logic.ts'

/** 12×12 职业像素头像：使用本地 SVG 色块绘制，不加载外部图片。 */
export function PixelAvatar({ person, size = 36, className = '' }: { person: string; size?: number; className?: string }) {
  const info = getPixelPerson(person)
  const rects = pixelAvatarRects(person)
  const box = Math.max(22, size - 10)
  return (
    <span
      className={`operations-ava ${className}`.trim()}
      style={{ '--operations-ava': info.color, width: `${size}px`, height: `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox="0 0 12 12" width={box} height={box} shapeRendering="crispEdges" focusable="false">
        {rects.map((rect, index) => (
          <rect key={`${rect.x}-${rect.y}-${index}`} x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill={rect.fill} />
        ))}
      </svg>
    </span>
  )
}

interface PreviewLinkBaseProps {
  readonly pageId: SuperPageId
  readonly className?: string
  readonly title?: string
  readonly ariaLabel?: string
  readonly ariaCurrent?: 'page'
  readonly onClick?: () => void
  readonly children: ReactNode
}

function hrefFor(pageId: SuperPageId): string {
  return `${SUPER_PREVIEW_CLASSIC_PATH}${superPreviewSearch(pageId)}`
}

function RouterPreviewLink({ pageId, href, className, title, ariaLabel, ariaCurrent, onClick, children }: PreviewLinkBaseProps & { readonly href: string }) {
  const navigate = useNavigate()
  function handleClick(event: ReactMouseEvent<HTMLAnchorElement>) {
    onClick?.()
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate({ pathname: SUPER_PREVIEW_CLASSIC_PATH, search: superPreviewSearch(pageId) })
  }
  return (
    <a href={href} className={className} title={title} aria-label={ariaLabel} aria-current={ariaCurrent} onClick={handleClick}>
      {children}
    </a>
  )
}

/** 页内跳到其他预览页；在路由上下文中软切换，静态渲染时退回普通链接。 */
export function PreviewPageLink(props: PreviewLinkBaseProps) {
  const inRouter = useInRouterContext()
  const href = hrefFor(props.pageId)
  if (!inRouter) {
    const { className, title, ariaLabel, ariaCurrent, onClick, children } = props
    return (
      <a href={href} className={className} title={title} aria-label={ariaLabel} aria-current={ariaCurrent} onClick={onClick}>
        {children}
      </a>
    )
  }
  return <RouterPreviewLink {...props} href={href} />
}

/** 总控台四个运行视图的页内页签：平面指挥 / 3D 空间 / 团队沟通 / 我的团队。 */
export function MissionTabs({ active, children }: { readonly active: MissionTabId; readonly children?: ReactNode }) {
  return (
    <div className="operations-bar">
      <nav className="operations-tabs" aria-label="总控台视图">
        {MISSION_TABS.map((tab) => {
          const selected = tab.id === active
          return (
            <PreviewPageLink
              key={tab.id}
              pageId={tab.id}
              className={`operations-tab ${selected ? 'is-current' : ''}`}
              ariaCurrent={selected ? 'page' : undefined}
            >
              {tab.label}
            </PreviewPageLink>
          )
        })}
      </nav>
      {children ? <div className="operations-bar-side">{children}</div> : null}
    </div>
  )
}

export function StatusPill({ tone = 'neutral', children }: { readonly tone?: StatusTone; readonly children: ReactNode }) {
  return <span className={`operations-pill operations-tone-${tone}`}>{children}</span>
}

export function OfflineHint({ children }: { readonly children: ReactNode }) {
  return (
    <p className="operations-hint">
      <Info size={14} aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

export interface DetailRow {
  readonly label: string
  readonly value: ReactNode
}

export function DetailMeta({ rows }: { readonly rows: readonly DetailRow[] }) {
  return (
    <dl className="operations-meta">
      {rows.map((row, index) => (
        <div className="operations-meta-row" key={`${row.label}-${index}`}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}
