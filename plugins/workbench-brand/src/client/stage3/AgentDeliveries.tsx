import { useSyncExternalStore } from 'react'
import { ArrowUpRight, CheckCircle2 } from 'lucide-react'
import { Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'
import {
  getDeliveryState,
  requestOpenDelivery,
  subscribeDeliveries,
} from '../../../../../shared/workbench-delivery-store.ts'

/**
 * Read-only agent result summary. Conversations remain in the native dock;
 * this only points at already-persisted Studio history for this real member.
 */
export function AgentDeliveries({ memberId, max = 3 }: { readonly memberId?: string; readonly max?: number }) {
  const state = useSyncExternalStore(subscribeDeliveries, getDeliveryState, getDeliveryState)
  if (!memberId) return null
  const deliveries = state.deliveries
    .filter((item) => item.memberId === memberId)
    .sort((a, b) => b.createdAt - a.createdAt)
  if (deliveries.length === 0) return null
  const unread = deliveries.filter((item) => item.status === 'unread').length
  const visible = deliveries.slice(0, max)
  return (
    <section
      className="no996-s3-agentDeliveries"
      data-agent-deliveries={memberId}
      aria-label={`智能体成果，共 ${deliveries.length} 项${unread ? `，${unread} 项未查看` : ''}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        padding: '10px 11px',
        borderRadius: 11,
        border: '1px solid var(--s3-border, rgba(127,127,127,.22))',
        background: 'color-mix(in srgb, var(--s3-surface, #ffffff) 94%, var(--s3-accent, #e77a32) 6%)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <strong style={{ fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <CheckCircle2 size={14} aria-hidden="true" />
          已完成成果 · {deliveries.length}
        </strong>
        {unread > 0 ? (
          <span data-agent-deliveries-unread={unread} style={{ fontSize: 11.5, color: 'var(--s3-accent, #c56a26)', fontWeight: 600 }}>
            {unread} 项未查看
          </span>
        ) : null}
      </div>
      {visible.map((delivery) => (
        <Pressable
          key={delivery.id}
          data-agent-delivery={delivery.id}
          data-agent-delivery-state={delivery.status}
          onClick={() => requestOpenDelivery(delivery)}
          style={{
            appearance: 'none',
            width: '100%',
            textAlign: 'left',
            cursor: 'pointer',
            border: '1px solid var(--s3-border, rgba(127,127,127,.18))',
            borderRadius: 9,
            background: 'var(--s3-surface, #ffffff)',
            color: 'var(--s3-ink, inherit)',
            padding: '8px 9px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            fontSize: 12.5,
          }}
        >
          <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {delivery.status === 'unread' ? '● ' : ''}{delivery.title}
            </span>
            <span style={{ fontSize: 11.5, opacity: 0.72 }}>
              {delivery.pageLabel} · {new Date(delivery.createdAt).toLocaleString()} · {delivery.status === 'unread' ? '待查看' : '已查看'}
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap', fontSize: 12, color: 'var(--s3-accent, #c56a26)' }}>
            查看成果
            <ArrowUpRight size={13} aria-hidden="true" />
          </span>
        </Pressable>
      ))}
      {deliveries.length > visible.length ? (
        <span style={{ fontSize: 11.5, opacity: 0.7 }}>另有 {deliveries.length - visible.length} 项已保存到对应创作页历史</span>
      ) : null}
    </section>
  )
}
