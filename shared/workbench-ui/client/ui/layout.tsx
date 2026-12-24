/**
 * Page chrome for workbench-ui: full-bleed PageShell, the single 64px
 * PageHeader (title + inline tabs + actions) and the scrolling PageBody.
 */
import type { HTMLAttributes, ReactNode } from 'react'
import { IconChevronLeftOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { IconButton } from './base.tsx'
import type { DataAttrs } from './config.ts'

export function PageShell({
  fill = false,
  className = '',
  children,
  ...rest
}: {
  fill?: boolean
  className?: string
  children: ReactNode
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`wb-page wb-ui ${fill ? 'wb-page--fill' : ''} ${className}`.trim()} {...rest}>
      {children}
    </div>
  )
}

export type HeaderTab = {
  key: string
  label: ReactNode
  count?: ReactNode
  hot?: boolean
  data?: DataAttrs
}

export function PageHeader({
  title,
  titleId,
  tabs,
  activeTab,
  onTabChange,
  tabsLabel = '页面导航',
  actions,
  back,
  className = '',
  data,
}: {
  title: ReactNode
  titleId?: string
  tabs?: readonly HeaderTab[]
  activeTab?: string
  onTabChange?: (key: string) => void
  tabsLabel?: string
  actions?: ReactNode
  back?: { label: string; onClick: () => void; data?: DataAttrs }
  className?: string
  data?: DataAttrs
}) {
  return (
    <header className={`wb-topbar ${className}`.trim()} {...data}>
      <div className="wb-topbar__row">
        {back ? (
          <IconButton
            label={back.label}
            icon={<IconChevronLeftOutlineRegular size={18} />}
            size="sm"
            className="wb-topbar__back"
            onClick={back.onClick}
            {...(back.data ?? {})}
          />
        ) : null}
        <h1 className="wb-topbar__title" id={titleId}>{title}</h1>
        {tabs && tabs.length > 0 ? (
          <div className="wb-topbar__tabs" role="tablist" aria-label={tabsLabel}>
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={tab.key === activeTab}
                tabIndex={tab.key === activeTab ? 0 : -1}
                className={`wb-topbar__tab ${tab.key === activeTab ? 'is-active' : ''}`.trim()}
                onClick={() => { if (tab.key !== activeTab) onTabChange?.(tab.key) }}
                {...(tab.data ?? {})}
              >
                {tab.label}
                {tab.count !== undefined && tab.count !== null ? (
                  <span className={`wb-tab__count ${tab.hot ? 'is-hot' : ''}`.trim()}>{tab.count}</span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
        {actions ? <div className="wb-topbar__actions">{actions}</div> : null}
      </div>
    </header>
  )
}

export function PageBody({
  fill = false,
  className = '',
  children,
  ...rest
}: {
  fill?: boolean
  className?: string
  children: ReactNode
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`wb-page__body ${fill ? 'wb-page__body--fill' : ''} ${className}`.trim()} {...rest}>
      {children}
    </div>
  )
}
