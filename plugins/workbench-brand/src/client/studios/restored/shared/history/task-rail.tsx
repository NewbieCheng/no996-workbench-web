/**
 * Controlled task rail for page history: verified deliveries grouped by their
 * real root session + task id, with each verified version as an explicit row.
 */
import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { HistoryTaskGroup } from './task-model.ts'

export interface HistoryTaskRailProps {
  readonly pageLabel: string
  readonly groups: readonly HistoryTaskGroup[]
  readonly selectedDeliveryId: string | null
  readonly selectedHistoryId: string | null
  readonly onSelectDelivery: (group: HistoryTaskGroup, item: HistoryTaskGroup['deliveries'][number]) => void
}

function formatTaskTime(value: number): string {
  return new Date(value).toLocaleString([], {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  })
}

export function HistoryTaskRail({
  pageLabel,
  groups,
  selectedDeliveryId,
  selectedHistoryId,
  onSelectDelivery,
}: HistoryTaskRailProps) {
  const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(() => new Set(
    groups[0] ? [groups[0].key] : [],
  ))

  useEffect(() => {
    const selectedGroup = groups.find((group) =>
      group.deliveries.some(({ delivery }) =>
        delivery.id === selectedDeliveryId || delivery.historyId === selectedHistoryId))
    if (!selectedGroup) return
    setOpenKeys((previous) => previous.has(selectedGroup.key) ? previous : new Set([...previous, selectedGroup.key]))
  }, [groups, selectedDeliveryId, selectedHistoryId])

  const toggle = (key: string): void => {
    setOpenKeys((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <aside className="no996-history__rail no996-history__taskRail" aria-label={`${pageLabel}已完成任务列表`}>
      <div className="no996-history__railHead">
        <span>已完成任务</span>
        <span className="no996-history__railCount">{groups.length} 项</span>
      </div>
      <div className="no996-history__list no996-history__taskList">
        {groups.map((group) => {
          const open = openKeys.has(group.key)
          return (
            <section key={group.key} className="no996-history__taskGroup" data-task-history-group={group.key}>
              <Pressable
                className="no996-history__item no996-history__taskGroupHead"
                aria-expanded={open}
                onClick={() => toggle(group.key)}
              >
                <span className="no996-history__itemMeta">
                  <time className="no996-history__itemTime" dateTime={new Date(group.createdAt).toISOString()}>
                    {formatTaskTime(group.createdAt)}
                  </time>
                  <span className="no996-history__itemTags">
                    {group.unreadCount > 0 ? (
                      <span className="no996-history__tag no996-history__tag--unread">未读 {group.unreadCount}</span>
                    ) : null}
                    <span className="no996-history__tag no996-history__tag--ai">
                      交付 {group.deliveries.length}
                    </span>
                  </span>
                </span>
                <span className="no996-history__taskTitleRow">
                  {open
                    ? <ChevronDown size={13} aria-hidden="true" />
                    : <ChevronRight size={13} aria-hidden="true" />}
                  <span className="no996-history__itemTitle">{group.title}</span>
                </span>
                <span className="no996-history__itemSummary">
                  {[group.memberName, group.taskId ? `任务 #${group.taskId.slice(-6)}` : '', group.summary]
                    .filter(Boolean).join(' · ')}
                </span>
              </Pressable>
              {open ? (
                <div className="no996-history__taskDeliveries" role="listbox" aria-label="任务下的真实交付版本">
                  {group.deliveries.map(({ delivery, entryId }) => {
                    const active = delivery.id === selectedDeliveryId
                      || (!selectedDeliveryId && delivery.historyId === selectedHistoryId)
                    return (
                      <Pressable
                        key={delivery.id}
                        role="option"
                        aria-selected={active}
                        className="no996-history__taskDelivery"
                        data-task-history-delivery={delivery.id}
                        data-studio-history-entry={delivery.historyId}
                        data-studio-history-focus={active ? 'true' : undefined}
                        data-history-unread={delivery.status === 'unread' ? 'true' : undefined}
                        onClick={() => onSelectDelivery(group, { delivery, ...(entryId ? { entryId } : {}) })}
                      >
                        <span className="no996-history__taskDeliveryMeta">
                          <time dateTime={new Date(delivery.createdAt).toISOString()}>
                            {formatTaskTime(delivery.createdAt)}
                          </time>
                          {delivery.status === 'unread' ? (
                            <span className="no996-history__tag no996-history__tag--unread">新交付</span>
                          ) : delivery.adoptedAt ? (
                            <span className="no996-history__tag">已采用</span>
                          ) : (
                            <span className="no996-history__tag">已查看</span>
                          )}
                        </span>
                        <span className="no996-history__taskDeliveryTitle">{delivery.title}</span>
                        <span className="no996-history__taskDeliveryNote">
                          {entryId ? '打开当时版本' : '版本暂不可用：仅保留交付记录'}
                        </span>
                      </Pressable>
                    )
                  })}
                </div>
              ) : null}
            </section>
          )
        })}
      </div>
    </aside>
  )
}
