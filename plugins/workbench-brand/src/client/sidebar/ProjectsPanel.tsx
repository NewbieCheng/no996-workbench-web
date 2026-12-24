import { useEffect, useState } from 'react'
import { Button } from '../../../../../shared/workbench-ui/client/ui.tsx'
import { getKnowledgeProjects } from './api.ts'
import {
  describeDataError,
  isAbortError,
  knowledgeErrorHint,
  type KnowledgeProjectsView,
} from './model.ts'
import { ProjectsGuideCard, ProjectsSummaryBody } from './panels/ProjectsCards.tsx'
import { projectsStatusText } from './panels/projects-model.ts'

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
  const statusText = projectsStatusText(loading, loadError !== null, projects.length)
  const retry = () => setRefreshKey((value) => value + 1)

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
            <Button variant="outline" className="no996-side-btn" onClick={retry} disabled={loading} data-no996-side-refresh="projects">
              {loading ? '读取中…' : '刷新项目摘要'}
            </Button>
            <Button variant="outline" className="no996-side-btn" onClick={openKnowledgePanel} data-no996-side-action="open-knowledge">
              打开知识库面板
            </Button>
            <Button variant="primary" className="no996-side-btn no996-side-btn--primary" onClick={openWorkbench} data-no996-side-action="open-workbench">
              回到首页
            </Button>
          </div>
        </header>

        <p className="no996-side-statusLine" role="status" data-no996-side-status="projects">{statusText}</p>

        {navError ? (
          <div className="no996-side-alert" role="alert" data-no996-side-error="navigation">
            <span>{navError}</span>
          </div>
        ) : null}

        <ProjectsSummaryBody
          data={data}
          loading={loading}
          loadError={loadError}
          onRetry={retry}
          onOpenKnowledge={openKnowledgePanel}
        />

        <ProjectsGuideCard />

        <p className="no996-side-foot">
          本页只读：不创建项目、不修改文档、不设置交付、不写知识库。停用 <code className="no996-side-code">@no996/workbench-brand</code> 后，本入口、面板与样式会一并释放。
        </p>
      </div>
    </section>
  )
}
