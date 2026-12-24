/** Controlled projects tab: project hall, whole-page project detail and new-project dialog. */
import { IconFolderOpenRegular, IconPlusOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, Dialog, EmptyState, Input, Pressable, SearchField, Select } from '../../../../../shared/workbench-ui/client/ui'
import { deliveryLabelOf, deliveryStateOf, fileNameOfRel, filterProjects, formatDayLabel, formatRelativeDateTime, projectCategories, projectCategory, projectDisplayName, projectHistoryFromChanges, projectProgressText, projectStatusLabel, projectUpdatedAt, sortProjects, type ProjectSortMode } from './project-model'
import { formatTime } from './model'
import { type Tab } from './sidebar-runtime'

export interface ProjectsViewProps {
  projects: any[]
  allFiles: any[]
  changeLog: any[]
  readOnly: boolean
  busy: boolean
  error: string | null
  setError: (next: string | null) => void
  starredProjects: string[]
  selectedProjectId: string | null
  focusProjectId: string | null
  projectCategoryFilter: string
  setProjectCategoryFilter: (value: string) => void
  projectQuery: string
  setProjectQuery: (value: string) => void
  projectSort: ProjectSortMode
  setProjectSort: (value: ProjectSortMode) => void
  projectReturnTab: Tab | null
  closeProjectDetail: () => void
  openProjectDetail: (projectId: string, sourceTab: Tab, focusSelector?: string | null) => void
  toggleProjectStar: (projectId: string) => void
  openDoc: (rel: string) => Promise<void> | void
  deliveryPick: Record<string, string>
  setDeliveryPick: (next: Record<string, string>) => void
  setDelivery: (projectId: string, rel: string) => Promise<void> | void
  newProject: { name: string; category: string; owner: string; goal: string; next: string }
  setNewProject: (next: any) => void
  showNewProject: boolean
  setShowNewProject: (value: boolean) => void
  createProject: () => Promise<void> | void
  meta: any
}

export function ProjectsView(props: ProjectsViewProps) {
  const { projects, allFiles, changeLog, readOnly, busy, error, setError, starredProjects, selectedProjectId, focusProjectId, projectCategoryFilter, setProjectCategoryFilter, projectQuery, setProjectQuery, projectSort, setProjectSort, projectReturnTab, closeProjectDetail, openProjectDetail, toggleProjectStar, openDoc, deliveryPick, setDeliveryPick, setDelivery, newProject, setNewProject, showNewProject, setShowNewProject, createProject, meta } = props
    const categories = projectCategories(projects)
    const docNamesByProject: Record<string, string[]> = {}
    for (const p of projects) {
      docNamesByProject[String(p.id)] = allFiles
        .filter((f: any) => String(f.rel).startsWith(`${p.rel}/`))
        .map((f: any) => fileNameOfRel(f.rel))
    }
    const hallProjects = sortProjects(
      filterProjects(projects, projectCategoryFilter, projectQuery, docNamesByProject),
      starredProjects,
      projectSort,
    )
    const detailProject = selectedProjectId ? (projects.find((p: any) => p.id === selectedProjectId) ?? null) : null
    const fmtHistoryDate = (value: any): string => {
      const text = String(value ?? '').trim()
      const match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text)
      return match ? `${Number(match[2])}月${Number(match[3])}日` : text
    }

    const renderProjectDetail = (p: any) => {
      if (!p) {
        return (
          <div className="nkb-project-detail" data-nkb-project-detail="">
            <Pressable className="nkb-project-back" onClick={closeProjectDetail} data-nkb-project-back="">← 返回项目大厅</Pressable>
            <EmptyState compact title="项目已不存在" hint="该项目可能已从知识库中移除，返回后可刷新查看。 " action={<Button variant="secondary" size="sm" onClick={closeProjectDetail} data-nkb-project-back-empty="">返回项目大厅</Button>} />
          </div>
        )
      }
      const sourceTab = projectReturnTab ?? 'projects'
      const backLabel = sourceTab === 'recent' ? '← 返回最近更新' : sourceTab === 'home' ? '← 返回总控台' : '← 返回项目大厅'
      const statusLabel = projectStatusLabel(p.status)
      const startedAt = p.startedAt || p.createdAt
      const updatedAt = projectUpdatedAt(p)
      const explicitHistory = (Array.isArray(p.history) ? p.history : [])
        .filter((h: any) => h && typeof h.text === 'string' && h.text.trim())
        .map((h: any) => ({ date: fmtHistoryDate(h.date), text: String(h.text) }))
      const fallbackHistory = projectHistoryFromChanges(p, changeLog)
      const history = explicitHistory.length > 0 ? explicitHistory : fallbackHistory
      const historyNote = explicitHistory.length === 0 && fallbackHistory.length > 0 ? '根据文件变更记录整理' : ''
      const materials = allFiles.filter((f: any) => String(f.rel).startsWith(`${p.rel}/02-项目资料/`) && f.kind === 'document')
      const projectDocs = allFiles.filter((f: any) => String(f.rel).startsWith(`${p.rel}/`))
      const picked = deliveryPick[p.id] ?? ''
      const drafts: any[] = Array.isArray(p.drafts) ? p.drafts : []
      const doingText = String(p.doing || p.currentProgress || '').trim()
      const background = String(p.background || p.description || '').trim()
      const dState = deliveryStateOf(p)
      return (
        <div className="nkb-project-detail" data-nkb-project-detail="" data-nkb-project-id={p.id}>
          <Pressable className="nkb-project-back" onClick={closeProjectDetail} data-nkb-project-back="">{backLabel}</Pressable>
          <div className="nkb-project-detail__head">
            <h2 className="nkb-project-detail__name" tabIndex={-1}>{projectDisplayName(p)}</h2>
            {statusLabel ? <span className="nkb-project-detail__status"><span className="nkb-project-detail__dot" aria-hidden="true" />{statusLabel}</span> : null}
          </div>
          {p.goal ? <p className="nkb-project-detail__goal">{p.goal}</p> : null}
          <div className="nkb-project-detail__meta">
            <span>{projectCategory(p)}</span>
            {p.owner ? <span>负责人　{p.owner}</span> : null}
            {startedAt ? <span>启动于 {formatDayLabel(startedAt) || formatTime(startedAt)}</span> : null}
            {updatedAt ? <span>{formatRelativeDateTime(updatedAt)} 更新</span> : null}
          </div>

          <section className="nkb-project-focus" data-nkb-project-progress="">
            <h3>当前进展</h3>
            {p.completed || doingText || p.next ? (
              <dl>
                {p.completed ? <><dt>已完成</dt><dd>{p.completed}</dd></> : null}
                {doingText ? <><dt className="is-doing">正在做</dt><dd className="is-doing">{doingText}</dd></> : null}
                {p.next ? <><dt>下一步</dt><dd>{p.next}</dd></> : null}
              </dl>
            ) : (
              <p className="nkb-muted">尚未记录进展，可在项目说明中补充。</p>
            )}
          </section>

          <div className="nkb-project-detail__grid">
            <section className="nkb-project-history">
              <h3>项目历程</h3>
              {historyNote ? <p className="nkb-project-history__note">{historyNote}</p> : null}
              {history.length > 0 ? (
                <div className="nkb-project-history__list">
                  {history.map((h: any, i: number) => (
                    <div key={i} className="nkb-project-history__row">
                      <time>{h.date}</time>
                      <p>{h.text}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="nkb-muted">暂无项目历程。</p>
              )}
            </section>
            <div className="nkb-project-detail__side">
              <section className="nkb-project-delivery">
                <h3>最新交付</h3>
                {dState === 'exists' ? (
                  <Pressable className="nkb-project-delivery__link" onClick={() => void openDoc(p.delivery.rel)} data-nkb-project-delivery={p.id} data-nkb-open-delivery={p.delivery.rel}>
                    <span className="nkb-project-delivery__name">{deliveryLabelOf(p)} ↗</span>
                  </Pressable>
                ) : dState === 'missing' ? (
                  <p className="nkb-status nkb-status--warn" data-nkb-delivery-missing="">原交付文件已不存在</p>
                ) : (
                  <p className="nkb-muted" data-nkb-delivery-none="">尚未指定交付文件</p>
                )}
              </section>
              <section className="nkb-project-background">
                <h3>项目背景</h3>
                {background ? <p>{background}</p> : <p className="nkb-muted">暂无背景说明。</p>}
              </section>
            </div>
          </div>

          <section className="nkb-project-materials">
            <h3>项目资料</h3>
            {materials.length > 0 ? (
              <div className="nkb-project-materials__list">
                {materials.map((f: any) => (
                  <Pressable key={f.rel} className="nkb-project-material" onClick={() => void openDoc(f.rel)} data-nkb-project-material={f.rel}>
                    <span className="nkb-project-material__name">{fileNameOfRel(f.rel) || String(f.rel).split('/').pop()}</span>
                  </Pressable>
                ))}
              </div>
            ) : (
              <p className="nkb-muted">暂无项目资料。</p>
            )}
          </section>

          <section className="nkb-project-manage" data-nkb-project-manage="">
            <h3>项目管理</h3>
            <div className="nkb-row">
              <Button variant="secondary" size="sm" onClick={() => void openDoc(`${p.rel}/00-项目说明/README.md`)} data-nkb-edit-project-doc={p.id}>编辑项目说明</Button>
            </div>
            <div className="nkb-delivery-row">
              <Select
                ariaLabel={`为 ${projectDisplayName(p)} 选择交付文件`}
                value={picked}
                onChange={(value) => setDeliveryPick({ ...deliveryPick, [p.id]: value })}
                options={projectDocs.map((d: any) => ({ value: String(d.rel), label: String(d.rel).slice(String(p.rel).length + 1) }))}
                placeholder={projectDocs.length === 0 ? '项目内暂无可选文档' : '选择项目内文件…'}
                triggerData={{ 'data-nkb-delivery-select': p.id }}
                disabled={readOnly || projectDocs.length === 0}
                size="sm"
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={busy || readOnly || !picked}
                onClick={() => void setDelivery(p.id, picked)}
                data-nkb-set-delivery={p.id}
              >设为最新交付</Button>
            </div>
            {drafts.length > 0 ? (
              <div className="nkb-drafts" data-nkb-drafts={p.id} role="note">
                <div className="nkb-drafts__title">待定草稿 {drafts.length} 个（仅提示，不自动替换最新交付）</div>
                <div className="nkb-row">
                  {drafts.slice(0, 10).map((d: any) => (
                    <Pressable key={d.rel} className="wb-link nkb-draft-link" onClick={() => void openDoc(d.rel)} data-nkb-draft={d.rel} title={d.rel}>
                      {d.name || String(d.rel).split('/').pop()} · {formatTime(d.updatedAt)}
                    </Pressable>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      )
    }

    const newProjectDialog = (
      <Dialog
        open={showNewProject && !readOnly}
        onClose={() => { if (!busy) setShowNewProject(false) }}
        title="新建项目"
        description="创建在 04-业务项目 下，自动生成 8 个标准子目录并登记到项目索引。"
        size="lg"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setShowNewProject(false)} disabled={busy} data-nkb-project-cancel="">取消</Button>
            <Button
              variant="primary"
              onClick={() => void createProject()}
              disabled={busy || readOnly || !newProject.name.trim()}
              loading={busy}
              icon={<IconPlusOutlineRegular size={15} />}
              data-nkb-project-create=""
            >创建项目（8 个子目录）</Button>
          </>
        )}
      >
        <div className="wb-form wb-form--wide" data-nkb-new-project="">
          {error ? <Banner tone="error" role="alert" data-nkb-project-error="">{error}</Banner> : null}
          <Input
            label="项目名称（必填）"
            placeholder="项目名称"
            aria-label="项目名称"
            data-nkb-project-name=""
            value={newProject.name}
            onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
            disabled={readOnly}
            autoComplete="off"
          />
          <div className="wb-form-row">
            <Input
              label="业务分类"
              placeholder="业务分类，例如 06-技术与研发（可空）"
              aria-label="业务分类"
              data-nkb-project-category=""
              value={newProject.category}
              onChange={(e) => setNewProject({ ...newProject, category: e.target.value })}
              disabled={readOnly}
              autoComplete="off"
            />
            <Input
              label="负责人"
              placeholder="负责人（可空）"
              aria-label="负责人"
              data-nkb-project-owner=""
              value={newProject.owner}
              onChange={(e) => setNewProject({ ...newProject, owner: e.target.value })}
              disabled={readOnly}
              autoComplete="off"
            />
          </div>
          <Input
            label="目标"
            placeholder="目标（可空）"
            aria-label="项目目标"
            data-nkb-project-goal=""
            value={newProject.goal}
            onChange={(e) => setNewProject({ ...newProject, goal: e.target.value })}
            disabled={readOnly}
            autoComplete="off"
          />
          <Input
            label="下一步"
            placeholder="下一步（可空）"
            aria-label="下一步"
            data-nkb-project-next=""
            value={newProject.next}
            onChange={(e) => setNewProject({ ...newProject, next: e.target.value })}
            disabled={readOnly}
            autoComplete="off"
          />
          <details className="nkb-details">
            <summary>查看 8 个项目子目录</summary>
            <ul className="nkb-plain-list">
              {(meta.projectSubdirs ?? []).map((name: string) => <li key={name}>{name}</li>)}
            </ul>
          </details>
        </div>
      </Dialog>
    )

    if (selectedProjectId) {
      return (
        <div className="nkb-projects-wrap">
          {renderProjectDetail(detailProject)}
          {newProjectDialog}
        </div>
      )
    }

    return (
      <div className="nkb-projects-wrap">
        <div className="nkb-project-hall-head">
          <h2 className="nkb-tab-title">项目大厅</h2>
          <span className="nkb-project-count" data-nkb-project-count="">{hallProjects.length} 个项目</span>
        </div>
        <div className="nkb-project-tools">
          <div className="nkb-project-filters" role="group" aria-label="项目分类筛选">
            {categories.map((c) => (
              <Pressable
                key={c}
                className={`nkb-project-filter ${projectCategoryFilter === c ? 'is-active' : ''}`.trim()}
                aria-pressed={projectCategoryFilter === c}
                onClick={() => setProjectCategoryFilter(c)}
                data-nkb-project-category-filter={c}
              >{c}</Pressable>
            ))}
          </div>
          <div className="nkb-project-tools__right">
            <SearchField
              value={projectQuery}
              onChange={(value) => setProjectQuery(value)}
              placeholder="搜索项目、进展或交付物"
              ariaLabel="搜索项目"
              size="sm"
              inputData={{ 'data-nkb-project-search': '' }}
            />
            <Select
              ariaLabel="项目排序"
              value={projectSort}
              onChange={(value) => setProjectSort(value as ProjectSortMode)}
              options={[
                { value: 'pinned', label: '常用优先' },
                { value: 'recent', label: '最近更新' },
                { value: 'name', label: '名称排序' },
              ]}
              triggerData={{ 'data-nkb-project-sort': '' }}
              size="sm"
            />
            <Button
              variant="primary"
              size="sm"
              icon={<IconPlusOutlineRegular size={15} />}
              onClick={() => { setError(null); setShowNewProject(true) }}
              disabled={readOnly}
              data-nkb-project-new=""
            >新建项目</Button>
          </div>
        </div>
        {projects.length === 0 ? (
          <div className="nkb-panel" data-nkb-projects-empty="">
            <EmptyState
              icon={<IconFolderOpenRegular size={18} />}
              title="还没有业务项目"
              hint="用模板创建第一个项目，会自动生成 8 个标准子目录并登记项目索引。"
              action={<Button variant="primary" size="sm" icon={<IconPlusOutlineRegular size={15} />} onClick={() => { setError(null); setShowNewProject(true) }} disabled={readOnly} data-nkb-projects-empty-create="">新建项目</Button>}
            />
          </div>
        ) : hallProjects.length === 0 ? (
          <div className="nkb-project-nomatch" data-nkb-projects-nomatch="">
            <p className="nkb-muted">没有匹配的项目。</p>
            <Button variant="secondary" size="sm" onClick={() => { setProjectCategoryFilter('全部'); setProjectQuery('') }} data-nkb-project-clear-filter="">查看全部</Button>
          </div>
        ) : (
          <div className="nkb-project-deck" data-nkb-projects="">
            {hallProjects.map((p: any) => {
              const starred = starredProjects.includes(String(p.id))
              const updatedAt = projectUpdatedAt(p)
              return (
                <article key={p.id} className="nkb-project-unit">
                  <Pressable
                    className="nkb-project-hall-card"
                    onClick={() => openProjectDetail(p.id, 'projects', `[data-nkb-project-open="${p.id}"]`)}
                    data-nkb-project-card={p.id}
                    data-nkb-project-id={p.id}
                    data-nkb-target={focusProjectId === p.id ? 'true' : undefined}
                    data-nkb-project-open={p.id}
                    aria-label={`查看项目 ${projectDisplayName(p)}`}
                  >
                    <span className="nkb-project-hall-card__tag">{projectCategory(p)}</span>
                    <strong className="nkb-project-hall-card__name">{projectDisplayName(p)}</strong>
                    <span className="nkb-project-hall-card__goal">{p.goal || '待补充'}</span>
                    <span className="nkb-project-hall-card__now">
                      <span className="nkb-project-hall-card__nowrow">
                        <span className="nkb-project-hall-card__label">当前进展</span>
                        {updatedAt ? <time>{formatRelativeDateTime(updatedAt)}</time> : null}
                      </span>
                      <span className="nkb-project-hall-card__progress">{projectProgressText(p) || '待补充'}</span>
                    </span>
                  </Pressable>
                  <Pressable
                    className={`nkb-project-star ${starred ? 'is-starred' : ''}`.trim()}
                    aria-pressed={starred}
                    aria-label={starred ? `取消常用 ${projectDisplayName(p)}` : `设为常用 ${projectDisplayName(p)}`}
                    onClick={() => toggleProjectStar(String(p.id))}
                    data-nkb-project-star={p.id}
                  >{starred ? '★' : '☆'}</Pressable>
                </article>
              )
            })}
          </div>
        )}
        {newProjectDialog}
      </div>
    )
}
