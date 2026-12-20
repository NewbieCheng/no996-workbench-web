import { useEffect, useState } from 'react'
import { getKnowledgeProjects } from './api.ts'
import {
  describeDataError,
  formatTimestamp,
  isAbortError,
  knowledgeErrorHint,
  type KnowledgeProjectsView,
} from './model.ts'

export interface ProjectsPanelProps {
  openKnowledge: () => boolean | void
  openWorkbench: () => void
}

/**
 * Additive, read-only "项目" panel. The knowledge plugin owns project master
 * data; this page only mirrors its real HTTP summary and links to that
 * existing main panel key. No sample projects, no second data store, and no
 * unverified project deep-link.
 */
export function ProjectsPanel({ openKnowledge, openWorkbench }: ProjectsPanelProps) {
  const [data, setData] = useState<KnowledgeProjectsView | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<{ message: string; hint: string } | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [navError, setNavError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let alive = true
    setLoading(true)
    setLoadError(null)
    void getKnowledgeProjects(controller.signal)
      .then((next) => {
        if (!alive) return
        setData(next)
      })
      .catch((error) => {
        if (!alive || controller.signal.aborted || isAbortError(error)) return
        setData(null)
        setLoadError({
          message: describeDataError(error, '读取知识库项目摘要失败'),
          hint: knowledgeErrorHint(error),
        })
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [refreshKey])

  const stateAttr = loading ? 'loading' : loadError ? 'error' : 'ready'
  const projects = data?.projects ?? []
  const statusText = loading
    ? '正在读取知识库项目摘要…'
    : loadError
      ? '知识库项目摘要读取失败，可使用下方重试。'
      : `共 ${projects.length} 个真实项目（来自知识库只读摘要）`

  const openKnowledgePanel = () => {
    setNavError(null)
    try {
      const result = openKnowledge()
      if (result === false) {
        setNavError('知识库面板当前不可用（可能已在本空间停用，或尚未装配）。本页不会跳转到未知面板。')
      }
    } catch (error) {
      setNavError(describeDataError(error, '无法打开知识库面板'))
    }
  }

  return (
    <section
      className="no996-side-page"
      data-no996-sidebar-panel="projects"
      data-no996-side-state={stateAttr}
      aria-label="不加班 · 项目概览"
      aria-labelledby="no996-side-projects-title"
    >
      <div className="no996-side-inner">
        <header className="no996-side-head">
          <div className="no996-side-headText">
            <span className="no996-side-eyebrow">不加班 AI 工作台 · 只读概览</span>
            <h1 id="no996-side-projects-title" className="no996-side-title">项目</h1>
            <p className="no996-side-lead">
              项目与资料由当前空间的知识库统一维护。本页只读展示知识库公开的项目摘要，不维护第二份项目主数据，也不预置示例项目；
              任务链接、待复核与业务复核状态尚未接入，不会在本页伪造。
            </p>
          </div>
          <div className="no996-side-actions">
            <button type="button" className="no996-side-btn" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading} data-no996-side-refresh="projects">
              {loading ? '读取中…' : '刷新项目摘要'}
            </button>
            <button type="button" className="no996-side-btn" onClick={openKnowledgePanel} data-no996-side-action="open-knowledge">
              打开知识库面板
            </button>
            <button type="button" className="no996-side-btn no996-side-btn--primary" onClick={openWorkbench} data-no996-side-action="open-workbench">
              回到首页
            </button>
          </div>
        </header>

        <p className="no996-side-statusLine" role="status" data-no996-side-status="projects">{statusText}</p>

        {navError ? (
          <div className="no996-side-alert" role="alert" data-no996-side-error="navigation">
            <span>{navError}</span>
          </div>
        ) : null}

        {loadError ? (
          <div className="no996-side-card" data-no996-side-error="projects">
            <div className="no996-side-alert" role="alert">
              <span>{loadError.message}</span>
              <span className="no996-side-alertHint">{loadError.hint}</span>
              <button type="button" className="no996-side-btn no996-side-btn--small" onClick={() => setRefreshKey((value) => value + 1)} data-no996-side-retry="projects">
                重试
              </button>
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
                  <button type="button" className="no996-side-btn no996-side-btn--small" onClick={openKnowledgePanel} data-no996-side-action="empty-open-knowledge">
                    打开知识库面板
                  </button>
                </div>
              </div>
            ) : (
              <div className="no996-side-grid">
                {projects.map((project) => (
                  <article key={project.id} className="no996-side-card" data-no996-side-project={project.id}>
                    <div className="no996-side-itemHead">
                      <h2 className="no996-side-cardTitle">{project.name}</h2>
                      {project.category ? <span className="no996-side-tag no996-side-tag--quiet">{project.category}</span> : <span className="no996-side-tag no996-side-tag--quiet">知识库项目</span>}
                    </div>
                    <dl className="no996-side-facts no996-side-facts--stack">
                      <div><dt>负责人</dt><dd>{project.owner || '待补充'}</dd></div>
                      <div><dt>目标</dt><dd>{project.goal || '待补充'}</dd></div>
                      <div><dt>下一步</dt><dd>{project.next || '待补充'}</dd></div>
                    </dl>
                    {project.delivery ? (
                      <div className="no996-side-delivery" data-no996-side-delivery={project.delivery.rel}>
                        <span className="no996-side-deliveryLabel">最新交付（人工确认）</span>
                        <strong>{project.delivery.name}</strong>
                        <span className="no996-side-itemMeta">
                          {project.delivery.exists ? '文件当前存在于库中' : '文件当前不在库中'}
                          {project.delivery.updatedAt ? ` · 更新于 ${formatTimestamp(project.delivery.updatedAt)}` : ''}
                        </span>
                      </div>
                    ) : (
                      <p className="no996-side-muted" data-no996-side-delivery="none">尚未人工确认最新交付。</p>
                    )}
                    {project.draftCount > 0 ? (
                      <p className="no996-side-warn">有 {project.draftCount} 个新增或更新文件待人工确认，不自动替换正式交付。</p>
                    ) : null}
                    <code className="no996-side-code no996-side-code--id">{project.id}</code>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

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

        <p className="no996-side-foot">
          本页只读：不创建项目、不修改文档、不设置交付、不写知识库。停用 <code className="no996-side-code">@no996/workbench-brand</code> 后，本入口、面板与样式会一并释放。
        </p>
      </div>
    </section>
  )
}
