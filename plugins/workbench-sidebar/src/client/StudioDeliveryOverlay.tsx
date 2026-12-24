/**
 * Bottom-right Studio task completion reminder.
 *
 * Built on the workbench shared controls (Button / IconButton / Pressable /
 * Chip) and tokens, so its radius, focus ring, hover states and typography
 * match the other workbench surfaces instead of maintaining a second skin.
 *
 * The reminder is a read-only projection of the shared delivery store:
 *   - closing the panel collapses it into a single "我的任务" launcher at the
 *     same bottom-right corner; the unread number stays visible and clicking
 *     the launcher expands the panel again;
 *   - collapse/reopen state is tab-session UI only and never changes read state;
 *   - opening a page row or "全部查看" routes through requestOpenDelivery; only
 *     the Studio history reader marks the concrete delivery as viewed.
 */
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, ChevronRight, ListTodo, X } from 'lucide-react'
import { Button, Chip, IconButton, Pressable, acquireSharedStyle } from '../../../../shared/workbench-ui/client/ui.tsx'
import { groupPendingStudioDeliveries } from './model.ts'
import type { StudioDelivery } from '../../../../shared/studio-delivery.ts'
import { requestOpenDelivery } from '../../../../shared/workbench-delivery-store.ts'

/** Session-scoped ids captured when the user explicitly collapses the reminder. */
export const STUDIO_DELIVERY_NOTICE_STORAGE_KEY = 'no996.studio.delivery.dismissed.v1'

function readDismissedDeliveryIds(): string[] {
  try {
    if (typeof sessionStorage === 'undefined') return []
    const raw = sessionStorage.getItem(STUDIO_DELIVERY_NOTICE_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0)
  } catch {
    return []
  }
}

function rememberDismissedDeliveryIds(ids: readonly string[]): void {
  if (ids.length === 0) return
  try {
    if (typeof sessionStorage === 'undefined') return
    const next = [...new Set([...readDismissedDeliveryIds(), ...ids])].slice(-500)
    sessionStorage.setItem(STUDIO_DELIVERY_NOTICE_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be unavailable; the in-memory collapsed state still works.
  }
}

function forgetDismissedDeliveryIds(): void {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(STUDIO_DELIVERY_NOTICE_STORAGE_KEY)
  } catch {
    // Storage can be unavailable; opening still works in this render.
  }
}

const DELIVERY_NOTICE_CSS = `
.wb-ui.no996-deliveryNotice,
.wb-ui.no996-deliveryLauncherWrap {
  font-family: var(--wb-font, var(--dsw-font-family, -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif));
}
.wb-ui.no996-deliveryNotice {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 1400;
  box-sizing: border-box;
  width: min(360px, calc(100vw - 32px));
  padding: 16px;
  border: 1px solid var(--wb-border-strong);
  border-radius: 16px;
  background: var(--wb-surface);
  color: var(--wb-fg);
  box-shadow: var(--wb-elevation);
  text-align: left;
  animation: no996DeliveryIn 180ms cubic-bezier(0.16, 1, 0.3, 1);
}
.wb-ui.no996-deliveryNotice *,
.wb-ui.no996-deliveryNotice *::before,
.wb-ui.no996-deliveryNotice *::after,
.wb-ui.no996-deliveryLauncherWrap *,
.wb-ui.no996-deliveryLauncherWrap *::before,
.wb-ui.no996-deliveryLauncherWrap *::after { box-sizing: border-box; }
@keyframes no996DeliveryIn {
  from { opacity: 0; transform: translateY(8px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.no996-deliveryNotice__head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.no996-deliveryNotice__lead {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  border-radius: 10px;
  color: var(--wb-accent);
  background: var(--wb-accent-soft);
}
.no996-deliveryNotice__heading {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1 1 auto;
  min-width: 0;
  padding-top: 1px;
}
.no996-deliveryNotice__title {
  margin: 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-base);
  font-weight: var(--wb-weight-strong);
  line-height: 1.4;
}
.no996-deliveryNotice__sub {
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-xs);
  line-height: 1.5;
}
.no996-deliveryNotice .no996-deliveryNotice__close {
  width: 28px;
  min-width: 28px;
  height: 28px;
  flex: 0 0 28px;
  padding: 0;
  color: var(--wb-muted);
}
.no996-deliveryNotice .no996-deliveryNotice__close:hover:not(:disabled) {
  color: var(--wb-fg);
  background: var(--wb-hover);
}
.no996-deliveryNotice__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 12px -6px 0;
  max-height: min(248px, 45vh);
  overflow-y: auto;
}
.no996-deliveryNotice__row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 38px;
  padding: 6px 8px 6px 10px;
  border: 0;
  border-radius: var(--wb-radius-md);
  background: transparent;
  color: var(--wb-fg);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 120ms ease;
}
.no996-deliveryNotice__row:hover:not(:disabled) { background: var(--wb-hover); }
.no996-deliveryNotice__pageName {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--wb-fg);
  font-size: var(--wb-fs-base);
  font-weight: 550;
  line-height: 1.4;
}
.no996-deliveryNotice__count.wb-chip {
  min-width: 20px;
  height: 19px;
  padding: 0 7px;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.no996-deliveryNotice__chevron {
  flex: 0 0 auto;
  color: var(--wb-muted);
}
.no996-deliveryNotice__row:hover .no996-deliveryNotice__chevron { color: var(--wb-accent); }
.no996-deliveryNotice__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin: 8px -4px -4px 0;
  padding-top: 8px;
  border-top: 1px solid var(--wb-border);
}
.no996-deliveryNotice .no996-deliveryNotice__all {
  height: 30px;
  padding: 0 8px;
  border-radius: 8px;
  color: var(--wb-accent);
  font-size: var(--wb-fs-sm);
  font-weight: var(--wb-weight-strong);
}
.no996-deliveryNotice .no996-deliveryNotice__all:hover:not(:disabled) {
  color: var(--wb-accent);
  background: var(--wb-accent-soft);
}
.no996-deliveryNotice__all .wb-btn__label {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.wb-ui.no996-deliveryLauncherWrap {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 1400;
  width: 48px;
  height: 48px;
}
.no996-deliveryLauncherWrap .no996-deliveryLauncher {
  width: 48px;
  min-width: 48px;
  height: 48px;
  padding: 0;
  border-radius: 14px;
  box-shadow: 0 10px 26px -10px color-mix(in srgb, var(--wb-accent) 62%, transparent), var(--wb-elevation);
  animation: no996DeliveryLauncherIn 180ms cubic-bezier(0.16, 1, 0.3, 1);
}
.no996-deliveryLauncherWrap .no996-deliveryLauncher:hover:not(:disabled) {
  transform: translateY(-1px);
}
.no996-deliveryLauncher__count {
  position: absolute;
  top: -5px;
  right: -5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border: 2px solid var(--wb-surface);
  border-radius: 999px;
  background: var(--wb-fg);
  color: var(--wb-surface);
  font-size: 10px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  pointer-events: none;
}
@keyframes no996DeliveryLauncherIn {
  from { opacity: 0; transform: translateY(6px) scale(0.94); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@media (max-width: 520px) {
  .wb-ui.no996-deliveryNotice,
  .wb-ui.no996-deliveryLauncherWrap {
    right: 16px;
    bottom: 16px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .wb-ui.no996-deliveryNotice,
  .no996-deliveryLauncherWrap .no996-deliveryLauncher { animation: none; }
  .no996-deliveryNotice__row,
  .no996-deliveryNotice .no996-deliveryNotice__close,
  .no996-deliveryNotice .no996-deliveryNotice__all,
  .no996-deliveryLauncherWrap .no996-deliveryLauncher { transition-duration: 0.01ms !important; }
}
`

export interface StudioDeliveryOverlayProps {
  readonly deliveries: readonly StudioDelivery[]
}

export function StudioDeliveryOverlay({ deliveries }: StudioDeliveryOverlayProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => readDismissedDeliveryIds().length > 0)

  useEffect(() => acquireSharedStyle(), [])

  // Every still-unread delivery participates; "collapsed" is only how the
  // reminder is docked, never a filter on what the user can reopen.
  const groups = useMemo(() => groupPendingStudioDeliveries(deliveries, []), [deliveries])

  const unreadIds = useMemo(
    () => deliveries.filter((delivery) => delivery.status === 'unread').map((delivery) => delivery.id),
    [deliveries],
  )

  const collapseNotice = () => {
    rememberDismissedDeliveryIds(unreadIds)
    setCollapsed(true)
  }

  const expandNotice = () => {
    forgetDismissedDeliveryIds()
    setCollapsed(false)
  }

  const openNotice = (delivery: StudioDelivery) => {
    // Navigation only. The Studio history reader remains the single authority
    // that reports a concrete delivery as actually viewed.
    requestOpenDelivery(delivery)
  }

  if (typeof document === 'undefined') return null

  const stylePortal = createPortal(
    <style data-no996-delivery-ui="">{DELIVERY_NOTICE_CSS}</style>,
    document.head,
  )

  const total = groups.reduce((sum, group) => sum + group.count, 0)
  if (total === 0 || groups.length === 0) return stylePortal

  if (collapsed) {
    return (
      <>
        {stylePortal}
        {createPortal(
          <div className="wb-ui no996-deliveryLauncherWrap" data-delivery-launcher-wrap="">
            <Button
              variant="primary"
              className="no996-deliveryLauncher"
              data-delivery-launcher=""
              data-delivery-unread={total}
              aria-label={`我的任务，${total} 项未读，展开完成提醒`}
              title={`我的任务 · ${total} 项未读`}
              aria-expanded={false}
              onClick={expandNotice}
              icon={<ListTodo size={21} strokeWidth={1.9} aria-hidden="true" />}
            />
            <span className="no996-deliveryLauncher__count" aria-hidden="true">{total > 99 ? '99+' : total}</span>
          </div>,
          document.body,
        )}
      </>
    )
  }

  const latest = groups[0].latest
  return (
    <>
      {stylePortal}
      {createPortal(
        <section
          className="wb-ui no996-deliveryNotice"
          data-studio-delivery-overlay=""
          data-delivery-unread={total}
          role="region"
          aria-label="我的任务完成提醒"
        >
          <header className="no996-deliveryNotice__head">
            <span className="no996-deliveryNotice__lead" aria-hidden="true">
              <CheckCircle2 size={17} strokeWidth={1.9} />
            </span>
            <div className="no996-deliveryNotice__heading">
              <h2 className="no996-deliveryNotice__title">团队完成了 {total} 项任务</h2>
              <span className="no996-deliveryNotice__sub">点开对应页面，查看最新交付成果</span>
            </div>
            <IconButton
              label="收起到我的任务"
              icon={<X size={15} strokeWidth={1.8} aria-hidden="true" />}
              size="sm"
              className="no996-deliveryNotice__close"
              data-delivery-dismiss=""
              aria-expanded={true}
              onClick={collapseNotice}
            />
          </header>
          <div className="no996-deliveryNotice__list">
            {groups.map((group) => (
              <Pressable
                key={group.pageId}
                className="no996-deliveryNotice__row"
                data-delivery-page-id={group.pageId}
                data-delivery-count={group.count}
                aria-label={`${group.pageLabel}，${group.count} 项未读，查看最新交付`}
                onClick={() => openNotice(group.latest)}
              >
                <span className="no996-deliveryNotice__pageName">{group.pageLabel}</span>
                <Chip tone="accent" className="no996-deliveryNotice__count" title={`${group.count} 项未读`}>
                  {group.count}
                </Chip>
                <ChevronRight className="no996-deliveryNotice__chevron" size={15} strokeWidth={1.8} aria-hidden="true" />
              </Pressable>
            ))}
          </div>
          <footer className="no996-deliveryNotice__foot">
            <Button
              variant="ghost"
              size="sm"
              className="no996-deliveryNotice__all"
              data-delivery-open-all=""
              title="打开最新的一项交付"
              onClick={() => openNotice(latest)}
            >
              全部查看
              <ChevronRight size={13} strokeWidth={1.9} aria-hidden="true" />
            </Button>
          </footer>
        </section>,
        document.body,
      )}
    </>
  )
}
