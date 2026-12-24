import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  groupPendingStudioDeliveries,
  latestUnreadDeliveryForPage,
  normalizeStudioPageId,
  studioPageIdForPanel,
  totalUnreadForEntries,
  unreadCountForPanel,
} from '../../../plugins/workbench-sidebar/src/client/model.ts'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const read = (rel) => readFileSync(join(repoRoot, rel), 'utf8')

const SIDEBAR_ROOT = 'plugins/workbench-sidebar/src/client/SidebarRoot.tsx'
const OVERLAY = 'plugins/workbench-sidebar/src/client/StudioDeliveryOverlay.tsx'
const MODEL = 'plugins/workbench-sidebar/src/client/model.ts'
const STORE = 'shared/workbench-delivery-store.ts'

function delivery(overrides = {}) {
  return {
    id: 'delivery-1',
    pageId: 'posters',
    pageLabel: '模板海报',
    title: '交付标题',
    summary: '交付摘要',
    content: '交付内容',
    createdAt: 1_000,
    status: 'unread',
    rootSessionId: 'root-session',
    memberId: 'member-1',
    memberName: '成员',
    taskId: 'task-1',
    actionId: 'action-1',
    skillName: 'skill-1',
    skillVersion: '1.0.0',
    contentHash: 'hash-1',
    seq: 1,
    historyId: 'history-1',
    ...overrides,
  }
}

test('panel entries map to canonical studio page ids without guessing system panels', () => {
  assert.equal(studioPageIdForPanel({ id: 'no996.studio.posters', label: '模板海报' }), 'posters')
  assert.equal(studioPageIdForPanel({ id: 'no996.studio.xiaohongshu', label: '小红书快捷创作' }), 'xiaohongshu')
  // Chinese label fallback works even when the DSH id is not the studio prefix.
  assert.equal(studioPageIdForPanel({ id: 'some-plugin-panel', label: '模板海报' }), 'posters')
  assert.equal(studioPageIdForPanel({ id: 'other', label: ' 产品定位 ' }), 'position')
  // Legacy aliases normalize for both prefixed and unprefixed ids.
  assert.equal(studioPageIdForPanel({ id: 'no996.studio.template-posters', label: '模板海报' }), 'posters')
  assert.equal(studioPageIdForPanel({ id: 'no996.studio.product-position', label: '产品定位' }), 'product-hub')
  assert.equal(studioPageIdForPanel({ id: 'template-posters', label: '旧海报入口' }), 'posters')
  assert.equal(studioPageIdForPanel({ id: 'product-position', label: '旧定位入口' }), 'product-hub')
  assert.equal(normalizeStudioPageId('template-posters'), 'posters')
  assert.equal(normalizeStudioPageId('product-position'), 'product-hub')

  // System panels and unrelated/extensions entries are never matched by guesswork.
  assert.equal(studioPageIdForPanel({ id: 'no996.workbench', label: '总控台' }), null)
  assert.equal(studioPageIdForPanel({ id: 'no996-memory', label: '记忆' }), null)
  assert.equal(studioPageIdForPanel({ id: 'no996-knowledge', label: '知识库' }), null)
  assert.equal(studioPageIdForPanel({ id: 'no996.studio.materials', label: '采集与素材' }), null)
  assert.equal(studioPageIdForPanel({ id: 'plugins', label: '插件' }), null)
  assert.equal(studioPageIdForPanel({ id: 'third-party', label: '客户看板' }), null)
})

test('unread counts are per mapped page and stay zero for unrelated rows', () => {
  const unreadByPage = { posters: 2, 'product-hub': 1, memory: 9 }
  assert.equal(unreadCountForPanel({ id: 'no996.studio.posters', label: '模板海报' }, unreadByPage), 2)
  assert.equal(unreadCountForPanel({ id: 'no996.studio.product-position', label: '产品定位' }, unreadByPage), 1)
  assert.equal(unreadCountForPanel({ id: 'no996.studio.titles', label: '爆款标题' }, unreadByPage), 0)
  assert.equal(unreadCountForPanel({ id: 'no996-memory', label: '记忆' }, unreadByPage), 0)
  assert.equal(unreadCountForPanel({ id: 'no996.studio.posters', label: '模板海报' }, undefined), 0)
  assert.equal(unreadCountForPanel({ id: 'no996.studio.posters', label: '模板海报' }, { posters: 0 }), 0)
})

test('collapsed bucket total sums distinct studio pages only', () => {
  const entries = [
    { id: 'no996.studio.template-posters', label: '模板海报' },
    { id: 'also-posters', label: '模板海报' },
    { id: 'no996.studio.product-position', label: '产品定位' },
    { id: 'no996.studio.titles', label: '爆款标题' },
    { id: 'no996-memory', label: '记忆' },
  ]
  const unreadByPage = { posters: 2, 'product-hub': 1, titles: 4, memory: 9 }
  assert.equal(totalUnreadForEntries(entries, unreadByPage), 7)
  assert.equal(totalUnreadForEntries(entries, {}), 0)
  assert.equal(totalUnreadForEntries(entries, undefined), 0)
})

test('completion notice groups unread deliveries, skips dismissed ids and sorts newest first', () => {
  const deliveries = [
    delivery({ id: 'old', pageId: 'posters', createdAt: 100, seq: 1 }),
    delivery({ id: 'new', pageId: 'posters', createdAt: 300, seq: 2 }),
    delivery({ id: 'position-1', pageId: 'position', pageLabel: '产品定位', createdAt: 200, seq: 1 }),
    delivery({ id: 'viewed', pageId: 'titles', status: 'viewed', createdAt: 400, seq: 1 }),
    delivery({ id: 'dismissed', pageId: 'position', pageLabel: '产品定位', createdAt: 500, seq: 2 }),
  ]
  const groups = groupPendingStudioDeliveries(deliveries, ['dismissed'])
  assert.equal(groups.length, 2)
  assert.equal(groups[0].pageId, 'posters')
  assert.equal(groups[0].count, 2)
  assert.equal(groups[0].pageLabel, '模板海报')
  assert.equal(groups[0].latest.id, 'new')
  assert.equal(groups[1].pageId, 'position')
  assert.equal(groups[1].count, 1)
  assert.equal(groups[1].latest.id, 'position-1')

  assert.deepEqual(groupPendingStudioDeliveries(deliveries, ['old', 'new', 'position-1', 'dismissed']), [])
  assert.deepEqual(groupPendingStudioDeliveries([delivery({ status: 'viewed' })], []), [])
})

test('newest unread delivery for a page ignores other pages and viewed rows', () => {
  const deliveries = [
    delivery({ id: 'older', pageId: 'posters', createdAt: 100, seq: 5 }),
    delivery({ id: 'newest', pageId: 'posters', createdAt: 200, seq: 1 }),
    delivery({ id: 'tie-higher-seq', pageId: 'posters', createdAt: 200, seq: 3 }),
    delivery({ id: 'viewed-newer', pageId: 'posters', createdAt: 999, seq: 9, status: 'viewed' }),
    delivery({ id: 'other-page', pageId: 'position', createdAt: 999, seq: 9 }),
  ]
  assert.equal(latestUnreadDeliveryForPage(deliveries, 'posters')?.id, 'tie-higher-seq')
  assert.equal(latestUnreadDeliveryForPage(deliveries, 'position')?.id, 'other-page')
  assert.equal(latestUnreadDeliveryForPage(deliveries, 'titles'), null)
  assert.equal(latestUnreadDeliveryForPage(deliveries, null), null)
})

test('SidebarRoot polls the shared store for its mounted lifetime and subscribes with useSyncExternalStore', () => {
  const source = read(SIDEBAR_ROOT)
  assert.match(source, /useSyncExternalStore\(subscribeDeliveries,\s*getDeliveryState,\s*getDeliveryState\)/)
  assert.match(source, /useEffect\(\(\) => \{\s*const stopDeliveryPolling = startDeliveryPolling\(\)\s*return stopDeliveryPolling\s*\}, \[\]\)/)
  assert.ok(source.includes('const studioPageId = studioPageIdForPanel(entry)'))
  assert.ok(source.includes('const unread = unreadCountForPanel(entry, unreadByPage)'))
  assert.ok(source.includes('<StudioDeliveryOverlay deliveries={deliveryState.deliveries} />'))
})

test('wide sidebar rows show a nonzero unread pill with accessible label and keep NEW/BETA fallback', () => {
  const source = read(SIDEBAR_ROOT)
  assert.ok(source.includes('aria-label={unread > 0 ? `${entry.label}，${unread} 项未读` : entry.label}'))
  assert.ok(source.includes('data-delivery-page-id={studioPageId ?? undefined}'))
  assert.ok(source.includes('data-delivery-unread={unread}'))
  assert.ok(source.includes('aria-label={`${unread} 项未读`}'))
  assert.ok(source.includes('title={`${unread} 项未读`}'))
  // Zero unread must not render the numeric pill: the branch requires unread > 0.
  assert.match(source, /\{wide && unread > 0 \? \(\s*<span\s+className="no996-l4-unread no996-l4-row__unread"[\s\S]*?\{unread\}\s*<\/span>\s*\) : wide && badge \? \(/)
  // Existing NEW / BETA badges remain for rows without unread deliveries.
  assert.ok(source.includes('const badge = ROW_BADGES.get(entry.label) ?? (unseenExtSet.has(entry.id) ? \'new\' : undefined)'))
  assert.ok(source.includes("badge === 'new' ? 'NEW' : 'BETA'"))
  // Rail mode: icon dot plus the same unread-bearing aria-label on the button.
  assert.ok(source.includes("{!wide && unread > 0 ? ("))
  assert.ok(source.includes('className="no996-l4-row__unreadDot"'))
  assert.ok(source.includes('data-delivery-unread-dot={unread}'))
})

test('search results surface the same unread number and fall back to the row badge', () => {
  const source = read(SIDEBAR_ROOT)
  assert.ok(source.includes('unread: unreadCountForPanel(entry, unreadByPage)'))
  assert.ok(source.includes('studioPageId: studioPageIdForPanel(entry)'))
  assert.match(source, /\{item\.unread > 0 \? \(\s*<span\s+className="no996-l4-unread no996-l4-cmd__unread"[\s\S]*?\{item\.unread\}\s*<\/span>\s*\) : item\.badge \? \(/)
  assert.ok(source.includes('aria-label={item.unread > 0 ? `${item.label}，${item.unread} 项未读` : item.label}'))
})

test('collapsible bucket header always shows the group total, even while collapsed', () => {
  const source = read(SIDEBAR_ROOT)
  assert.ok(source.includes('const unreadTotal = totalUnreadForEntries(items, unreadByPage)'))
  const headerStart = source.indexOf('className="no996-l4-bucket__headLeft"')
  const collapseStart = source.indexOf('className={`no996-l4-bucket__collapse', headerStart)
  assert.ok(headerStart > 0 && collapseStart > headerStart, 'bucket header and collapse region must exist in order')
  const headerBlock = source.slice(headerStart, collapseStart)
  assert.ok(headerBlock.includes('{unreadTotal > 0 ? ('))
  assert.ok(headerBlock.includes('className="no996-l4-unread no996-l4-bucket__unread"'))
  assert.ok(headerBlock.includes('data-bucket-unread={unreadTotal}'))
  assert.ok(headerBlock.includes('data-delivery-unread={unreadTotal}'))
  assert.ok(headerBlock.includes('{unreadTotal}'))
  assert.ok(headerBlock.includes('aria-label={`${unreadTotal} 项未读`}'))
  assert.ok(headerBlock.includes('title={`${label}共 ${unreadTotal} 项未读`}'))
  // The group total is rendered by the header button, outside the foldable body.
  assert.equal(source.slice(collapseStart, collapseStart + 2000).includes('data-bucket-unread'), false)
})

test('row and search activation open the latest unread delivery, otherwise keep selectPanel semantics', () => {
  const source = read(SIDEBAR_ROOT)
  assert.ok(source.includes('const openPanelEntry = useCallback((entry: Pick<SidebarPanelEntry, \'id\' | \'label\'>) => {'))
  assert.ok(source.includes('const latest = latestUnreadDeliveryForPage(deliveryState.deliveries, pageId)'))
  assert.match(source, /if \(latest\) \{\s*requestOpenDelivery\(latest\)\s*return\s*\}/)
  assert.ok(source.includes('handleSelectPanel(entry.id)'))
  assert.ok(source.includes('onClick={() => openPanelEntry(entry)}'))
  assert.equal(source.includes('onClick={() => handleSelectPanel(entry.id)}'), false)
  assert.ok(source.includes('openPanelEntry({ id: result.id, label: result.label })'))
  assert.ok(source.includes('selectSearchResult(searchResults[searchIndex])'))
  assert.ok(source.includes('onClick={() => selectSearchResult(item)}'))
  // Ordinary no-unread navigation still calls the injected selectPanel.
  assert.ok(source.includes('selectPanel?.(id)'))
})

test('existing drag, Alt+arrow sorting, panel id and selection hooks are preserved', () => {
  const source = read(SIDEBAR_ROOT)
  assert.ok(source.includes('draggable={wide}'))
  assert.ok(source.includes('onDragStart={(event) => handleRowDragStart(event, entry.id)}'))
  assert.ok(source.includes('onDragEnd={clearDrag}'))
  assert.ok(source.includes('onDragOver={(event) => handleRowDragOver(event, bucket, entry.id)}'))
  assert.ok(source.includes('onDrop={(event) => handleRowDrop(event, bucket, entry.id)}'))
  assert.ok(source.includes('data-no996-panel-id={entry.id}'))
  assert.ok(source.includes('onKeyDown={(event) => handleRowKeyDown(event, bucket, entry.id)}'))
  assert.ok(source.includes("event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')"))
  assert.ok(source.includes('commitMove(id, bucket, target.id, event.key === \'ArrowUp\' ? \'before\' : \'after\')'))
})

test('completion notice reuses shared workbench controls and tokens in a fixed body portal', () => {
  const source = read(OVERLAY)
  assert.ok(source.includes("import { createPortal } from 'react-dom'"))
  assert.ok(source.includes("from '../../../../shared/workbench-ui/client/ui.tsx'"))
  for (const shared of ['Button', 'Chip', 'IconButton', 'Pressable', 'acquireSharedStyle']) {
    assert.ok(source.includes(shared), `completion notice should reuse shared ${shared}`)
  }
  assert.ok(source.includes('document.body'))
  assert.ok(source.includes('data-studio-delivery-overlay=""'))
  assert.ok(source.includes('data-delivery-unread={total}'))
  assert.match(source, /\.wb-ui\.no996-deliveryNotice\s*\{[^}]*position:\s*fixed;[^}]*\}/)
  const baseRule = source.match(/\.wb-ui\.no996-deliveryNotice\s*\{[^}]*\}/)?.[0] ?? ''
  assert.match(baseRule, /right:\s*20px;/)
  assert.match(baseRule, /bottom:\s*20px;/)
  assert.match(baseRule, /z-index:\s*1400;/)
  assert.ok(baseRule.includes('width: min(360px, calc(100vw - 32px));'))
  assert.ok(baseRule.includes('background: var(--wb-surface)'))
  assert.ok(baseRule.includes('box-shadow: var(--wb-elevation)'))
  assert.ok(source.includes('var(--wb-border-strong)'))
  assert.ok(source.includes('var(--wb-fg)'))
  assert.ok(source.includes('var(--wb-accent)'))
  assert.ok(source.includes('color-mix('))
  assert.ok(source.includes("from 'lucide-react'"))
  assert.ok(source.includes('CheckCircle2') && source.includes('X') && source.includes('ChevronRight') && source.includes('ListTodo'))
  // No second chat input / composer is created by the notice.
  assert.equal(/<(input|textarea|form)\b/i.test(source), false)
  assert.equal(source.includes('contentEditable'), false)
  assert.equal(source.includes('fetch('), false)
  // It also does not hand-roll raw buttons; shared controls render them.
  assert.equal(/<(button|input|textarea|form)\b/.test(source), false)
  // No demo/fake delivery data is embedded.
  assert.equal(/pageId:\s*['"]/.test(source), false)
  assert.equal(/你的团队完成了\s+\d+\s+项任务/.test(source), false)
  assert.ok(source.includes('if (total === 0 || groups.length === 0) return stylePortal'))
})

test('completion notice shows all unread totals by page, including deliveries that existed on load', () => {
  const source = read(OVERLAY)
  const model = read(MODEL)
  assert.ok(source.includes('groupPendingStudioDeliveries(deliveries, [])'))
  assert.ok(model.includes("delivery.status === 'unread' && !dismissed.has(delivery.id)"))
  assert.ok(source.includes('useState<boolean>(() => readDismissedDeliveryIds().length > 0)'))
  // Collapse state is tab-session UI only, never a read-state mutation.
  assert.ok(source.includes('useEffect(() => acquireSharedStyle(), [])'))
  assert.ok(source.includes('团队完成了 {total} 项任务'))
  assert.ok(source.includes('const total = groups.reduce((sum, group) => sum + group.count, 0)'))
  assert.ok(source.includes('data-delivery-page-id={group.pageId}'))
  assert.ok(source.includes('{group.pageLabel}'))
  assert.ok(source.includes('data-delivery-count={group.count}'))
  assert.ok(source.includes('<Chip tone="accent" className="no996-deliveryNotice__count"'))
  assert.ok(source.includes('{group.count}'))
})

test('closing collapses to the my-tasks launcher; reopening restores the same notice without marking viewed', () => {
  const source = read(OVERLAY)
  assert.ok(source.includes('sessionStorage.getItem(STUDIO_DELIVERY_NOTICE_STORAGE_KEY)'))
  assert.ok(source.includes('sessionStorage.setItem(STUDIO_DELIVERY_NOTICE_STORAGE_KEY'))
  assert.ok(source.includes('sessionStorage.removeItem(STUDIO_DELIVERY_NOTICE_STORAGE_KEY)'))
  assert.match(source, /const collapseNotice = \(\) => \{\s*rememberDismissedDeliveryIds\(unreadIds\)\s*setCollapsed\(true\)\s*\}/)
  assert.match(source, /const expandNotice = \(\) => \{\s*forgetDismissedDeliveryIds\(\)\s*setCollapsed\(false\)\s*\}/)
  // Close button collapses only. The collapsed branch is a re-openable launcher.
  const closeStart = source.indexOf('data-delivery-dismiss=""')
  assert.ok(closeStart > 0)
  const closeEnd = source.indexOf('/>', closeStart)
  const closeBlock = source.slice(closeStart, closeEnd)
  assert.ok(closeBlock.includes('onClick={collapseNotice}'))
  assert.equal(closeBlock.includes('requestOpenDelivery'), false)
  assert.ok(source.includes('if (collapsed) {'))
  assert.ok(source.includes('data-delivery-launcher-wrap=""'))
  assert.ok(source.includes('data-delivery-launcher=""'))
  assert.ok(source.includes('aria-label={`我的任务，${total} 项未读，展开完成提醒`}'))
  assert.ok(source.includes('onClick={expandNotice}'))
  assert.ok(source.includes('icon={<ListTodo size={21}'))
  assert.ok(source.includes('className="no996-deliveryLauncher__count"'))
  // No read-state mutation anywhere in the overlay.
  assert.equal(/(markDeliveryViewed|markViewed|announceDeliveryViewed|STUDIO_DELIVERY_VIEW_EVENT)/.test(source), false)
  assert.equal(source.includes('/viewed'), false)
})

test('clicking a page row or all opens through requestOpenDelivery without clearing the remaining notice', () => {
  const source = read(OVERLAY)
  assert.ok(source.includes("import { requestOpenDelivery } from '../../../../shared/workbench-delivery-store.ts'"))
  assert.match(source, /const openNotice = \(delivery: StudioDelivery\) => \{[\s\S]*?requestOpenDelivery\(delivery\)\s*\}/)
  assert.ok(source.includes('onClick={() => openNotice(group.latest)}'))
  assert.ok(source.includes('data-delivery-open-all=""'))
  assert.ok(source.includes('onClick={() => openNotice(latest)}'))
  assert.ok(source.includes('全部查看'))
  // The newest visible delivery across groups supplies the "全部查看" target.
  assert.ok(source.includes('const latest = groups[0].latest'))
  // Only the existing store seam is used: no direct ledger API call.
  assert.equal(source.includes('/local/v1/studio-deliveries'), false)
  // The overlay never imports or calls the mutation helpers.
  assert.equal(source.includes('markDeliveryAdopted'), false)
})

test('shared delivery store contract still exposes the read-only seam used by the UI', () => {
  const store = read(STORE)
  for (const symbol of [
    'export function getDeliveryState',
    'export function subscribeDeliveries',
    'export function startDeliveryPolling',
    'export function requestOpenDelivery',
  ]) {
    assert.ok(store.includes(symbol), `missing shared store export: ${symbol}`)
  }
  // The sidebar must not bypass the store with its own delivery fetch/state.
  const root = read(SIDEBAR_ROOT)
  assert.equal(root.includes('/local/v1/studio-deliveries'), false)
  assert.equal(root.includes('markDeliveryViewed'), false)
  const model = read(MODEL)
  assert.ok(model.includes("from '../../../../shared/studio-delivery.ts'"))
})
