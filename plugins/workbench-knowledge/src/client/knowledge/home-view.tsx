/** Controlled home / overview tab: summary, 总控台说明, top projects and 11 boards. */
import { IconPlusOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Button, EmptyState, Pressable } from '../../../../../shared/workbench-ui/client/ui'
import { deliveryLabelOf, deliveryStateOf, projectDisplayName, topProjects } from './project-model'
import { KnowledgeOverview } from '../overview'
import { type KnowledgeCategory } from '../overview-model'
import { formatTime } from './model'
import { type Tab } from './sidebar-runtime'

export interface HomeViewProps {
  overviewModel: any
  homeView: any
  emptyLibrary: boolean
  readOnly: boolean
  offline: boolean
  openAddMaterial: () => void
  openSearchMaterial: () => void
  openEntry: (key: KnowledgeCategory) => void
  openHome: () => void
  openSkills: () => void
  homeDoc: any
  openDoc: (rel: string) => Promise<void> | void
  meta: any
  busy: boolean
  onCreateHome: () => Promise<void> | void
  projects: any[]
  starredProjects: string[]
  openProjectFromHome: (projectId: string) => void
  expandSubdirs: () => Promise<void> | void
  expanding: boolean
  switchTab: (tab: Tab) => boolean
  setNewDocDir: (value: string) => void
  setTab: (tab: Tab) => void
  setMobileDetail: (value: boolean) => void
  setShowNewDoc: (value: boolean) => void
}

export function HomeView(props: HomeViewProps) {
  const { overviewModel, homeView, emptyLibrary, readOnly, offline, openAddMaterial, openSearchMaterial, openEntry, openHome, openSkills, homeDoc, openDoc, meta, busy, onCreateHome, projects, starredProjects, openProjectFromHome, expandSubdirs, expanding, switchTab, setNewDocDir, setTab, setMobileDetail, setShowNewDoc } = props
  return (
    <>
      <KnowledgeOverview
        model={overviewModel}
        banner={null}
        empty={emptyLibrary}
        readOnly={readOnly}
        offline={offline}
        onAddMaterial={openAddMaterial}
        onSearch={openSearchMaterial}
        onOpenEntry={openEntry}
        onOpenHome={openHome}
        onOpenSkills={openSkills}
      />

      {homeView.showGuideNote ? (
        <section className="nkb-panel nkb-home-section" data-nkb-home-guide="">
          <div className="nkb-panel__head">
            <h2 className="wb-section-title">总控台说明</h2>
            <span className="nkb-status nkb-status--ok">数据来自本地索引</span>
          </div>
          {homeDoc ? (
            <div className="nkb-home-doc">
              <span className="nkb-mono nkb-home-doc__path" title={homeDoc.rel}>{homeDoc.rel}</span>
              <Button variant="secondary" size="sm" onClick={() => void openDoc(homeDoc.rel)} data-nkb-open-home-doc="">打开总控台说明</Button>
            </div>
          ) : (
            <div className="nkb-home-doc">
              <span className="nkb-muted">还没有总控台说明</span>
              <Button
                variant="primary"
                size="sm"
                icon={<IconPlusOutlineRegular size={15} />}
                disabled={readOnly || busy}
                data-nkb-create-home=""
                onClick={() => { if (!readOnly) void onCreateHome() }}
              >创建总控台说明</Button>
            </div>
          )}
          <p className="nkb-panel__note">
            最近同步：{formatTime(meta.lastScanAt)} · {meta.lastChangeAt ? `最近变更 ${formatTime(meta.lastChangeAt)}` : '暂无外部变更'} · 本地自动刷新（长轮询 + 2.5 秒兜底）
          </p>
        </section>
      ) : null}

      <section className="nkb-home-projects" data-nkb-home-projects="">
        <div className="nkb-section-head">
          <h2 className="wb-section-title">项目目标与最新交付</h2>
          <Button variant="secondary" size="sm" onClick={() => switchTab('projects')} data-nkb-go-projects="">查看全部项目 ›</Button>
        </div>
        {projects.length === 0 ? (
          <div className="nkb-panel" data-nkb-home-projects-empty="">
            <EmptyState
              compact
              title="还没有项目"
              hint="创建项目后，这里会显示项目目标与最新交付。"
              action={<Button variant="secondary" size="sm" onClick={() => switchTab('projects')} data-nkb-home-projects-empty-go="">前往业务项目</Button>}
            />
          </div>
        ) : (
          <div data-nkb-home-project-list="">
            <div className="nkb-home-project-head" aria-hidden="true">
              <span>项目</span>
              <span>当前目标</span>
              <span>最新交付</span>
              <span />
            </div>
            {topProjects(projects, starredProjects, 5).map((p: any) => {
              const dState = deliveryStateOf(p)
              return (
                <Pressable
                  key={p.id}
                  className="nkb-home-project-line"
                  onClick={() => openProjectFromHome(p.id)}
                  data-nkb-project-card={p.id}
                  data-nkb-home-open-project={p.id}
                  aria-label={`查看项目 ${projectDisplayName(p)}`}
                >
                  <span className="nkb-home-project-line__name">{projectDisplayName(p)}</span>
                  <span className="nkb-home-project-line__goal" data-nkb-field="goal">{p.goal || '待补充'}</span>
                  <span
                    className={dState === 'exists' ? 'nkb-home-project-line__delivery' : dState === 'missing' ? 'nkb-home-project-line__delivery nkb-home-project-line__delivery--missing' : 'nkb-home-project-line__delivery nkb-home-project-line__delivery--none'}
                    data-nkb-field="delivery"
                    data-nkb-delivery-state={dState}
                    data-nkb-delivery-missing={dState === 'missing' ? '' : undefined}
                    data-nkb-delivery-none={dState === 'none' ? '' : undefined}
                  >{deliveryLabelOf(p)}</span>
                  <span className="nkb-home-project-line__arrow" aria-hidden="true">›</span>
                </Pressable>
              )
            })}
          </div>
        )}
      </section>

      {homeView.showBoards ? (
        <section className="nkb-home-boards" data-nkb-home-boards="">
          <div className="nkb-section-head">
            <h2 className="wb-section-title">11 大知识板块</h2>
            {!readOnly ? (
              <Button variant="secondary" size="sm" onClick={() => void expandSubdirs()} disabled={expanding || busy} data-nkb-expand-templates="">{expanding ? '补充中…' : '补充二级目录模板'}</Button>
            ) : null}
          </div>
          <div className="nkb-board-grid">
            {(meta.template ?? []).map((d: any) => (
              <Pressable
                key={d.name}
                className="nkb-board"
                onClick={() => { setNewDocDir(d.name); setTab('library'); setMobileDetail(false); setShowNewDoc(true) }}
                data-nkb-board={d.name}
              >
                <span className="nkb-board__name">{d.name}</span>
                <span className="nkb-board__desc">{d.desc}</span>
              </Pressable>
            ))}
          </div>
        </section>
      ) : null}
    </>

  )

}
