/** Controlled recent-changes tab: grouped updates, sync details and filter tools. */
import { IconRefreshOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, Chip, EmptyState, Pressable, SearchField } from '../../../../../shared/workbench-ui/client/ui'
import { filterRecentDays, formatClockTime, groupRecentChanges, type RecentKindFilter } from './project-model'
import { formatFullTime, formatTime, invalidSkillsOf, pendingDraftsByProject } from './model'
import { type Tab } from './sidebar-runtime'

export interface RecentViewProps {
  projects: any[]
  skills: any[]
  meta: any
  error: string | null
  syncError: string | null
  readOnly: boolean
  busy: boolean
  changeLog: any[]
  changeLogReset: boolean
  lastRefreshOkAt: string | null
  recentKindFilter: RecentKindFilter
  setRecentKindFilter: (value: RecentKindFilter) => void
  recentQuery: string
  setRecentQuery: (value: string) => void
  syncDetailsOpen: boolean
  setSyncDetailsOpen: (updater: (value: boolean) => boolean) => void
  allFileRels: ReadonlySet<string>
  syncNow: () => Promise<void> | void
  openDoc: (rel: string) => Promise<void> | void
  switchTab: (next: Tab) => boolean
  openProjectDetail: (projectId: string, sourceTab: Tab, focusSelector?: string | null) => void
}

export function RecentView(props: RecentViewProps) {
  const { projects, skills, meta, error, syncError, readOnly, busy, changeLog, changeLogReset, lastRefreshOkAt, recentKindFilter, setRecentKindFilter, recentQuery, setRecentQuery, syncDetailsOpen, setSyncDetailsOpen, allFileRels, syncNow, openDoc, switchTab, openProjectDetail } = props
    const pendingDrafts = pendingDraftsByProject(projects)
    const invalidSkills = invalidSkillsOf(skills)
    const failedReason = error || syncError || meta.lastScanError || null
    const lastSuccess = meta.lastScanAt || lastRefreshOkAt
    const days = filterRecentDays(groupRecentChanges(changeLog, projects, skills), recentKindFilter, recentQuery)
    const kindLabelOf = (kind: string) => (kind === 'project' ? '项目' : kind === 'skill' ? '技能' : '资料')
    const clickableOf = (item: any): string | null => {
      if (item.type === 'added' || item.type === 'updated') {
        return allFileRels.has(item.rel) ? item.rel : null
      }
      if (item.type === 'skill-updated') {
        const main = `${item.rel}/SKILL.md`
        return allFileRels.has(main) ? main : null
      }
      return null
    }
    return (
      <>
        <div className="nkb-section-head">
          <div>
            <h2 className="wb-section-title">最近更新</h2>
            <p className="nkb-panel__note">同一天、同一项目的文件变化合并展示，点击展开明细。</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSyncDetailsOpen((v) => !v)}
            aria-expanded={syncDetailsOpen}
            data-nkb-sync-details=""
          >同步详情</Button>
        </div>
        {syncDetailsOpen ? (
          <section className="nkb-panel nkb-sync-details" data-nkb-sync-details-panel="">
            <div className="nkb-sync-grid" data-nkb-sync-status="">
              <div className="nkb-sync-item"><span className="nkb-sync-label">上次同步</span><div data-nkb-last-scan="">{lastSuccess ? formatFullTime(lastSuccess) : '尚无成功记录'}</div></div>
              <div className="nkb-sync-item"><span className="nkb-sync-label">最近变更</span><div>{meta.lastChangeAt ? formatFullTime(meta.lastChangeAt) : '暂无'}</div></div>
              <div className="nkb-sync-item"><span className="nkb-sync-label">自动更新</span><div>{meta.missingRoot ? '根目录离线（保留本地视图）' : meta.watcher === 'fs.watch' ? '文件监听中' : meta.watcher === 'poll' ? '低频轮询中' : '已停止'}</div></div>
              <div className="nkb-sync-item"><span className="nkb-sync-label">待确认</span><div data-nkb-pending="">{pendingDrafts.length + invalidSkills.length > 0 ? `新文件候选 ${pendingDrafts.length} 项 · 无效技能 ${invalidSkills.length} 项` : '无'}</div></div>
              {readOnly ? <div className="nkb-sync-item"><span className="nkb-sync-label">连接方式</span><div>只读模式</div></div> : null}
            </div>
            {failedReason ? <Banner tone="error" role="alert" data-nkb-sync-error=""><strong>失败原因：</strong>{failedReason}</Banner> : null}
            <div className="nkb-row">
              <Button
                variant="secondary"
                size="sm"
                icon={<IconRefreshOutlineRegular size={15} />}
                onClick={() => void syncNow()}
                disabled={busy}
                data-nkb-check-now=""
                aria-label="立即检查知识库更新"
              >{busy ? '检查中…' : failedReason ? '重试检查' : '立即检查更新'}</Button>
            </div>
            {pendingDrafts.length > 0 ? (
              <div className="nkb-drafts" data-nkb-pending-drafts="">
                <div className="nkb-drafts__title">待确认的新文件（仅提示，不顶替正式交付）</div>
                <div className="nkb-row">
                  {pendingDrafts.map((d: any) => (
                    <Pressable key={`${d.projectId}:${d.rel}`} className="wb-link nkb-draft-link" onClick={() => void openDoc(d.rel)} data-nkb-draft={d.rel} title={d.rel}>
                      {d.projectName} · {d.name || String(d.rel).split('/').pop()} · {formatTime(d.updatedAt)}
                    </Pressable>
                  ))}
                </div>
              </div>
            ) : null}
            {invalidSkills.length > 0 ? (
              <Banner
                tone="warn"
                role="status"
                data-nkb-invalid-skills=""
                action={<Button variant="secondary" size="sm" onClick={() => switchTab('skills')} data-nkb-goto-skills="">查看技能库</Button>}
              >
                待修复的技能说明：{invalidSkills.map((s: any) => s.name).join('、')}
              </Banner>
            ) : null}
          </section>
        ) : null}
        <div className="nkb-project-tools">
          <div className="nkb-project-filters" role="group" aria-label="更新类型筛选">
            {([['all', '全部'], ['project', '项目'], ['material', '资料'], ['skill', '技能']] as Array<[RecentKindFilter, string]>).map(([value, label]) => (
              <Pressable
                key={value}
                className={`nkb-project-filter ${recentKindFilter === value ? 'is-active' : ''}`.trim()}
                aria-pressed={recentKindFilter === value}
                onClick={() => setRecentKindFilter(value)}
                data-nkb-recent-filter={value}
              >{label}</Pressable>
            ))}
          </div>
          <div className="nkb-project-tools__right">
            <SearchField
              value={recentQuery}
              onChange={(value) => setRecentQuery(value)}
              placeholder="搜索项目、技能或文件名"
              ariaLabel="搜索最近更新"
              size="sm"
              inputData={{ 'data-nkb-recent-search': '' }}
            />
          </div>
        </div>
        <section data-nkb-recent="">
          {changeLog.length === 0 ? (
            <div data-nkb-changes-empty="">
              <EmptyState
                compact
                title="暂无变更记录"
                hint={changeLogReset ? '更早的变更记录已超出保留范围，当前没有可读取的记录。' : '在本地修改文件后会自动出现在这里。'}
              />
            </div>
          ) : days.length === 0 ? (
            <div className="nkb-project-nomatch" data-nkb-recent-nomatch="">
              <p className="nkb-muted">没有匹配的更新记录。</p>
              <Button variant="secondary" size="sm" onClick={() => { setRecentKindFilter('all'); setRecentQuery('') }} data-nkb-recent-clear-filter="">清除筛选</Button>
            </div>
          ) : (
            days.map((day) => (
              <div key={day.key} className="nkb-recent-day">
                <h3 className="nkb-recent-day__label">{day.label}</h3>
                {day.groups.map((group) => (
                  <details key={group.key} className="nkb-recent-group" data-nkb-recent-group={group.kind} data-nkb-change-group={group.title}>
                    <summary className="nkb-recent-group__summary">
                      <time>{formatClockTime(group.at)}</time>
                      <Chip>{kindLabelOf(group.kind)}</Chip>
                      <span className="nkb-recent-group__text">
                        <strong>{group.title}</strong>
                        {group.summary ? <small>{group.summary}</small> : null}
                      </span>
                    </summary>
                    <div className="nkb-recent-group__items">
                      {group.items.map((item, i) => {
                        const clickable = clickableOf(item)
                        return (
                          <div key={`${item.revision ?? ''}|${item.type}|${item.rel}|${i}`} className="nkb-recent-item" data-nkb-change={item.rel} data-change-type={item.type}>
                            <Chip>{item.label}</Chip>
                            {clickable ? (
                              <Pressable className="wb-link nkb-change__rel" onClick={() => void openDoc(clickable)}>{item.name || item.rel}</Pressable>
                            ) : (
                              <span className="nkb-change__rel">{item.name || item.rel}</span>
                            )}
                          </div>
                        )
                      })}
                      {group.kind === 'project' && group.projectId ? (
                        <Pressable
                          className="nkb-recent-group__project"
                          onClick={() => openProjectDetail(group.projectId as string, 'recent', `[data-nkb-recent-view-project="${group.projectId}"]`)}
                          data-nkb-recent-view-project={group.projectId}
                        >查看项目 ›</Pressable>
                      ) : null}
                    </div>
                  </details>
                ))}
              </div>
            ))
          )}
        </section>
      </>
  )
}
