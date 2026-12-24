import { Button } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { KnowledgeProjectView, KnowledgeProjectsView } from '../model.ts'
import {
  deliveryDraftWarning,
  deliveryStatusLabel,
  projectCategoryTag,
  projectFactRows,
} from './projects-model.ts'

/** Controlled project summary card backed only by normalized real data. */
export function ProjectCard({ project }: { project: KnowledgeProjectView }) {
  const draftWarning = deliveryDraftWarning(project.draftCount)
  return (
    <article className="no996-side-card" data-no996-side-project={project.id}>
      <div className="no996-side-itemHead">
        <h2 className="no996-side-cardTitle">{project.name}</h2>
        <span className="no996-side-tag no996-side-tag--quiet">{projectCategoryTag(project)}</span>
      </div>
      <dl className="no996-side-facts no996-side-facts--stack">
        {projectFactRows(project).map((fact) => (
          <div key={fact.key}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>
        ))}
      </dl>
      {project.delivery ? (
        <div className="no996-side-delivery" data-no996-side-delivery={project.delivery.rel}>
          <span className="no996-side-deliveryLabel">最新交付（人工确认）</span>
          <strong>{project.delivery.name}</strong>
          <span className="no996-side-itemMeta">{deliveryStatusLabel(project.delivery)}</span>
        </div>
      ) : (
        <p className="no996-side-muted" data-no996-side-delivery="none">尚未人工确认最新交付。</p>
      )}
      {draftWarning ? <p className="no996-side-warn">{draftWarning}</p> : null}
      <code className="no996-side-code no996-side-code--id">{project.id}</code>
    </article>
  )
}

/** Loading / error / empty / populated body of the project panel. */
export function ProjectsSummaryBody({
  data,
  loading,
  loadError,
  onRetry,
  onOpenKnowledge,
}: {
  data: KnowledgeProjectsView | null
  loading: boolean
  loadError: { message: string; hint: string } | null
  onRetry: () => void
  onOpenKnowledge: () => void
}) {
  const projects = data?.projects ?? []
  return (
    <>
      {loadError ? (
        <div className="no996-side-card" data-no996-side-error="projects">
          <div className="no996-side-alert" role="alert">
            <span>{loadError.message}</span>
            <span className="no996-side-alertHint">{loadError.hint}</span>
            <Button variant="outline" className="no996-side-btn no996-side-btn--small" onClick={onRetry} data-no996-side-retry="projects">
              重试
            </Button>
          </div>
        </div>
      ) : loading && data === null ? (
        <div className="no996-side-card">
          <p className="no996-side-muted" role="status">正在读取知识库项目摘要…</p>
        </div>
      ) : (
        <div data-no996-side-projects-count={projects.length}>
          {projects.length === 0 ? (
            <div className="no996-side-card">
              <div className="no996-side-empty" data-no996-side-projects-empty="">
                <strong>知识库当前没有项目</strong>
                <p>项目和资料由知识库统一管理；可以在知识库面板中创建项目，随后这里会读取同一份真实摘要。本页不会显示示例项目。</p>
                <Button variant="outline" className="no996-side-btn no996-side-btn--small" onClick={onOpenKnowledge} data-no996-side-action="empty-open-knowledge">
                  打开知识库面板
                </Button>
              </div>
            </div>
          ) : (
            <div className="no996-side-grid">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}

/** Static honest boundary note: the knowledge plugin owns all project writes. */
export function ProjectsGuideCard() {
  return (
    <div className="no996-side-card no996-side-card--soft">
      <h2 className="no996-side-cardTitle">项目详情在哪里继续</h2>
      <p className="no996-side-cardText">
        项目详情、创建与交付确认请在知识库面板的「项目」页签中完成。公开扩展点只允许切换到知识库主面板（
        <code className="no996-side-code">no996.workbench-knowledge</code>
        ），无法定位到某个具体项目，因此本页提供诚实入口而不伪造项目深链。
      </p>
      <p className="no996-side-note">
        任务链接、待复核与业务复核状态尚未接入；若知识库插件在当前空间被停用，本页的数据读取与跳转都会明确失败，而不会回落到样例数据。
      </p>
    </div>
  )
}
