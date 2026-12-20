import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import {
  getStage3State,
  getTeamProjection,
  getTemplates,
  readRootSessions,
  type NativeMember,
  type NativeTask,
  type SessionSummaryLite,
} from '../stage3/api.ts'
import {
  describeDataError,
  findPresetRole,
  formatTimestamp,
  isAbortError,
  memberDisplayName,
  normalizeStage3State,
  normalizeTemplates,
  sessionOptionLabel,
  taskDisplayTitle,
  taskStatusLabel,
  totalRoleCount,
  type TemplateBrief,
} from './model.ts'

export interface AgentsPanelProps {
  openWorkbench: () => void
  openConversation: () => void
  sessions?: any
  uiWorkspace?: { openSession?: (sessionId: string) => void } | null
}

interface AdoptedView {
  adoptedTemplateId: string | null
  updatedAt: string | null
  presetIds: string[]
}

interface ProjectionView {
  enabled: boolean
  tasks: NativeTask[]
  members: NativeMember[]
}

/**
 * Additive, read-only "智能体" panel. Reuses the stage-3 same-origin APIs and
 * official Agent Teams projections; never creates a team, member, task, or
 * second chat/execution chain.
 */
export function AgentsPanel({ openWorkbench, openConversation, sessions, uiWorkspace }: AgentsPanelProps) {
  const selectId = useId()
  const [templates, setTemplates] = useState<TemplateBrief[]>([])
  const [adopted, setAdopted] = useState<AdoptedView | null>(null)
  const [bootLoading, setBootLoading] = useState(true)
  const [bootError, setBootError] = useState<string | null>(null)
  const [bootKey, setBootKey] = useState(0)
  const [sessionsList, setSessionsList] = useState<SessionSummaryLite[]>([])
  const [sessionId, setSessionId] = useState('')
  const [projection, setProjection] = useState<ProjectionView | null>(null)
  const [projectionLoading, setProjectionLoading] = useState(false)
  const [projectionError, setProjectionError] = useState<string | null>(null)
  const [projectionKey, setProjectionKey] = useState(0)
  const [memberNavError, setMemberNavError] = useState<string | null>(null)

  // Templates and persisted adoption state for the current space (same routes as the homepage).
  useEffect(() => {
    const controller = new AbortController()
    let alive = true
    setBootLoading(true)
    setBootError(null)
    void Promise.all([getTemplates(controller.signal), getStage3State(controller.signal)])
      .then(([listed, current]) => {
        if (!alive) return
        const nextTemplates = normalizeTemplates(listed).templates
        const nextState = normalizeStage3State(current)
        setTemplates(nextTemplates)
        setAdopted({
          adoptedTemplateId: nextState.adoptedTemplateId,
          updatedAt: nextState.updatedAt,
          presetIds: nextState.presetIds,
        })
      })
      .catch((error) => {
        if (!alive || controller.signal.aborted || isAbortError(error)) return
        setAdopted(null)
        setBootError(describeDataError(error, '读取当前空间的组织模板与采用状态失败'))
      })
      .finally(() => {
        if (alive) setBootLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [bootKey])

  const refreshSessions = useCallback(() => {
    const next = readRootSessions(sessions)
    setSessionsList(next)
    setSessionId((current) => (current && next.some((row) => row.id === current) ? current : (next[0]?.id ?? '')))
  }, [sessions])

  useEffect(() => {
    refreshSessions()
    if (!sessions?.list?.subscribe) return undefined
    let unsubscribe: (() => void) | undefined
    try {
      unsubscribe = sessions.list.subscribe(() => refreshSessions())
    } catch {
      unsubscribe = undefined
    }
    return () => {
      try { unsubscribe?.() } catch { /* ignore */ }
    }
  }, [sessions, refreshSessions])

  // Read the official root-session projection for the selected native conversation.
  useEffect(() => {
    if (!sessionId) {
      setProjection(null)
      setProjectionError(null)
      setProjectionLoading(false)
      return undefined
    }
    const controller = new AbortController()
    let alive = true
    setProjection(null)
    setProjectionError(null)
    setProjectionLoading(true)
    void getTeamProjection(sessionId, controller.signal)
      .then((next) => {
        if (!alive) return
        setProjection({ enabled: next.enabled, tasks: next.tasks, members: next.members })
      })
      .catch((error) => {
        if (!alive || controller.signal.aborted || isAbortError(error)) return
        setProjection(null)
        setProjectionError(describeDataError(error, '读取官方 Agent Teams 投影失败'))
      })
      .finally(() => {
        if (alive) setProjectionLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [sessionId, projectionKey])

  const refreshAll = () => {
    refreshSessions()
    setMemberNavError(null)
    setBootKey((value) => value + 1)
    setProjectionKey((value) => value + 1)
  }

  const adoptedTemplate = useMemo(
    () => (adopted?.adoptedTemplateId ? templates.find((template) => template.id === adopted.adoptedTemplateId) ?? null : null),
    [templates, adopted?.adoptedTemplateId],
  )
  const roleTotal = useMemo(() => totalRoleCount(templates), [templates])
  const stateAttr = bootError ? 'error' : bootLoading ? 'loading' : 'ready'

  const openMember = (memberId: string) => {
    setMemberNavError(null)
    try {
      if (typeof uiWorkspace?.openSession === 'function') {
        uiWorkspace.openSession(memberId)
        return
      }
    } catch (error) {
      console.warn('[no996-workbench-brand] 无法直接打开成员会话，转到原生对话', error)
    }
    openConversation()
  }

  const statusText = bootLoading
    ? '正在读取当前空间的组织模板与采用状态…'
    : bootError
      ? '组织模板与采用状态读取失败，可使用下方重试。'
      : adoptedTemplate
        ? `当前已采用：${adoptedTemplate.name} · ${adoptedTemplate.roles.length} 个岗位预设`
        : templates.length > 0
          ? `共 ${templates.length} 套组织模板 · ${roleTotal} 个岗位预设；当前空间尚未采用模板`
          : '当前空间没有返回组织模板'

  return (
    <section
      className="no996-side-page"
      data-no996-sidebar-panel="agents"
      data-no996-side-state={stateAttr}
      aria-label="不加班 · 智能体概览"
      aria-labelledby="no996-side-agents-title"
    >
      <div className="no996-side-inner">
        <header className="no996-side-head">
          <div className="no996-side-headText">
            <span className="no996-side-eyebrow">不加班 AI 工作台 · 只读概览</span>
            <h1 id="no996-side-agents-title" className="no996-side-title">智能体</h1>
            <p className="no996-side-lead">
              查看当前空间已采用的组织模板岗位预设，并只读观察最近原生根会话的官方 Agent Teams 投影。
              这里不创建成员、不派发任务、不模拟进度；执行、成员子会话与工具审批都在官方 DSH 原生界面中完成。
            </p>
          </div>
          <div className="no996-side-actions">
            <button type="button" className="no996-side-btn" onClick={refreshAll} disabled={bootLoading} data-no996-side-refresh="agents">
              {bootLoading ? '读取中…' : '刷新只读状态'}
            </button>
            <button type="button" className="no996-side-btn" onClick={openWorkbench} data-no996-side-action="open-workbench">
              回到首页
            </button>
            <button type="button" className="no996-side-btn no996-side-btn--primary" onClick={openConversation} data-no996-side-action="open-conversation">
              进入原生对话
            </button>
          </div>
        </header>

        <p className="no996-side-statusLine" role="status" data-no996-side-status="agents">{statusText}</p>

        {bootError ? (
          <div className="no996-side-alert" role="alert" data-no996-side-error="agents">
            <span>{bootError}</span>
            <span className="no996-side-alertHint">阶段三业务路由可能尚未接线，或业务插件已在本空间停用；本页不会用示例模板代替真实数据。</span>
            <button type="button" className="no996-side-btn no996-side-btn--small" onClick={() => setBootKey((value) => value + 1)} data-no996-side-retry="agents">
              重试
            </button>
          </div>
        ) : null}

        <div className="no996-side-grid no996-side-grid--two">
          <section className="no996-side-card" aria-labelledby="no996-side-adopted-title" data-no996-side-adopted={adopted?.adoptedTemplateId ?? 'none'}>
            <div className="no996-side-cardHead">
              <h2 id="no996-side-adopted-title" className="no996-side-cardTitle">当前已采用组织</h2>
              <span className="no996-side-tag">{adoptedTemplate ? '已采用' : '未采用'}</span>
            </div>
            {bootLoading && adopted === null ? (
              <p className="no996-side-muted">正在读取采用状态…</p>
            ) : bootError ? (
              <p className="no996-side-muted">暂时无法读取采用状态；重试后可在此显示当前空间的已采用模板。</p>
            ) : adoptedTemplate ? (
              <>
                <h3 className="no996-side-subTitle" data-no996-side-adopted-name={adoptedTemplate.id}>{adoptedTemplate.name}</h3>
                {adoptedTemplate.tagline ? <p className="no996-side-cardText">{adoptedTemplate.tagline}</p> : null}
                <dl className="no996-side-facts">
                  <div><dt>岗位预设数量</dt><dd>{adoptedTemplate.roles.length} 个岗位</dd></div>
                  <div><dt>已登记预设 ID</dt><dd>{adopted?.presetIds.length ?? 0} 个</dd></div>
                  <div><dt>采用更新时间</dt><dd>{formatTimestamp(adopted?.updatedAt) || '未提供'}</dd></div>
                  <div><dt>说明</dt><dd>已采用仅表示岗位预设可用，不代表成员已创建或正在运行。</dd></div>
                </dl>
                <p className="no996-side-note">平面指挥、3D 工位与工作群三种视图共用这份组织与同一条原生主会话，可在首页切换查看。</p>
              </>
            ) : adopted?.adoptedTemplateId ? (
              <div className="no996-side-empty" data-no996-side-adopted-missing="">
                <strong>已记录的模板未出现在当前模板列表中</strong>
                <p>记录的模板 ID：<code className="no996-side-code">{adopted.adoptedTemplateId}</code>。本页不会猜测其岗位内容。</p>
              </div>
            ) : (
              <div className="no996-side-empty" data-no996-side-adopted-empty="">
                <strong>当前空间尚未采用任何组织模板</strong>
                <p>可以在首页预览五套组织架构，确认后再采用并生成岗位预设；本页不会自动采用或创建成员。</p>
                <button type="button" className="no996-side-btn no996-side-btn--small" onClick={openWorkbench} data-no996-side-action="adopt-in-home">
                  去首页预览并采用
                </button>
              </div>
            )}
          </section>

          <section className="no996-side-card" aria-labelledby="no996-side-templates-title" data-no996-side-templates={templates.length}>
            <div className="no996-side-cardHead">
              <h2 id="no996-side-templates-title" className="no996-side-cardTitle">组织模板与岗位预设</h2>
              <span className="no996-side-tag">只读模板</span>
            </div>
            {bootLoading && templates.length === 0 ? (
              <p className="no996-side-muted">正在读取组织模板…</p>
            ) : bootError ? (
              <p className="no996-side-muted">暂时无法读取模板列表；重试后可在此查看各套模板的岗位预设。</p>
            ) : templates.length === 0 ? (
              <p className="no996-side-emptyText" data-no996-side-templates-empty="">当前空间没有返回组织模板。</p>
            ) : (
              <>
                <p className="no996-side-cardText">
                  共 {templates.length} 套组织模板、{roleTotal} 个岗位预设。这里只展示模板结构；真实成员、任务与审批由官方 Agent Teams 提供，三视图入口在首页。
                </p>
                <ul className="no996-side-list">
                  {templates.map((template) => {
                    const isAdopted = adopted?.adoptedTemplateId === template.id
                    return (
                      <li key={template.id} className="no996-side-item" data-no996-side-template={template.id} data-no996-side-template-adopted={isAdopted ? 'true' : 'false'}>
                        <div className="no996-side-itemHead">
                          <strong>{template.name}</strong>
                          <span className="no996-side-tag no996-side-tag--quiet">{template.roles.length} 个岗位{isAdopted ? ' · 已采用' : ''}</span>
                        </div>
                        {template.tagline ? <p className="no996-side-itemText">{template.tagline}</p> : null}
                        {template.roles.length > 0 ? (
                          <ul className="no996-side-chips" aria-label={`${template.name} 的岗位预设`}>
                            {template.roles.map((role) => (
                              <li key={role.id} className="no996-side-chip" data-no996-side-role={role.id} data-no996-side-role-preset={role.presetId ?? ''}>
                                {role.name}{role.lead ? ' · 牵头' : ''}{role.reviewer ? ' · 独立审核' : ''}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="no996-side-muted">该模板未返回岗位列表。</p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </section>
        </div>

        <section className="no996-side-card" aria-labelledby="no996-side-team-title" data-no996-side-team-section="">
          <div className="no996-side-cardHead">
            <h2 id="no996-side-team-title" className="no996-side-cardTitle">官方 Agent Teams · 只读观察</h2>
            <button
              type="button"
              className="no996-side-btn no996-side-btn--small"
              onClick={() => setProjectionKey((value) => value + 1)}
              disabled={projectionLoading || !sessionId}
              data-no996-side-refresh="team-projection"
            >
              {projectionLoading ? '读取中…' : '刷新投影'}
            </button>
          </div>
          <p className="no996-side-cardText">
            数据来自官方 <code className="no996-side-code">session/projections</code> 的只读快照；成员的岗位预设只按官方 <code className="no996-side-code">agentPreset</code> 精确匹配，不按名字猜测。
          </p>

          {sessionsList.length === 0 ? (
            <div className="no996-side-empty" data-no996-side-team="unbound">
              <strong>还没有可观察的原生主会话</strong>
              <p>打开原生对话并开始会话后，这里才会读取该空间最近根会话的官方 Agent Teams 投影。本页不会预填成员、任务或进度。</p>
              <button type="button" className="no996-side-btn no996-side-btn--small" onClick={openConversation} data-no996-side-action="team-open-conversation">
                进入原生对话
              </button>
            </div>
          ) : (
            <>
              <div className="no996-side-field">
                <label className="no996-side-label" htmlFor={selectId}>观察的原生根会话</label>
                <select
                  id={selectId}
                  className="no996-side-select"
                  data-no996-side-session-select=""
                  value={sessionId}
                  onChange={(event) => { setMemberNavError(null); setSessionId(event.target.value) }}
                >
                  {sessionsList.map((row) => (
                    <option key={row.id} value={row.id}>{sessionOptionLabel(row)}</option>
                  ))}
                </select>
              </div>

              {projectionError ? (
                <div className="no996-side-alert" role="alert" data-no996-side-error="team-projection">
                  <span>{projectionError}</span>
                  <span className="no996-side-alertHint">官方投影当前不可用；本页不会显示占位成员或示例任务。</span>
                  <button type="button" className="no996-side-btn no996-side-btn--small" onClick={() => setProjectionKey((value) => value + 1)} data-no996-side-retry="team-projection">
                    重试
                  </button>
                </div>
              ) : projectionLoading && projection === null ? (
                <p className="no996-side-muted" role="status" data-no996-side-team="loading">正在读取官方团队投影…</p>
              ) : projection === null ? (
                <p className="no996-side-muted" role="status" data-no996-side-team="loading">等待读取官方团队投影…</p>
              ) : projection.enabled ? (
                <div className="no996-side-team" data-no996-side-team="enabled">
                  <dl className="no996-side-facts no996-side-facts--three">
                    <div><dt>官方投影成员数</dt><dd>{projection.members.length} 位</dd></div>
                    <div><dt>官方投影任务数</dt><dd>{projection.tasks.length} 条</dd></div>
                    <div><dt>观察来源</dt><dd>当前根会话的只读快照</dd></div>
                  </dl>

                  <h3 className="no996-side-subTitle">成员（官方 subagentCatalog）</h3>
                  {projection.members.length === 0 ? (
                    <p className="no996-side-emptyText" data-no996-side-members-empty="">官方投影已启用，但当前没有返回成员目录。</p>
                  ) : (
                    <ul className="no996-side-list">
                      {projection.members.map((member) => {
                        const matched = findPresetRole(templates, member.agentPreset)
                        const presetText = matched
                          ? `${matched.templateName} · ${matched.roleName}`
                          : member.agentPreset
                            ? `未映射到当前岗位预设（${member.agentPreset}）`
                            : '官方投影未提供岗位预设标识（agentPreset 缺失）'
                        return (
                          <li key={member.id} className="no996-side-item no996-side-item--row" data-no996-side-member={member.id} data-no996-side-member-preset={member.agentPreset ?? ''}>
                            <div className="no996-side-itemGrow">
                              <strong>{memberDisplayName(member)}</strong>
                              <span className="no996-side-itemMeta">{presetText}</span>
                              <code className="no996-side-code no996-side-code--id">{member.id}</code>
                            </div>
                            <button
                              type="button"
                              className="no996-side-btn no996-side-btn--small"
                              onClick={() => openMember(member.id)}
                              data-no996-side-open-member={member.id}
                            >
                              打开成员会话
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {memberNavError ? <p className="no996-side-alert" role="alert">{memberNavError}</p> : null}

                  <h3 className="no996-side-subTitle">任务（官方 agentTeam.tasks）</h3>
                  {projection.tasks.length === 0 ? (
                    <p className="no996-side-emptyText" data-no996-side-tasks-empty="">官方投影已启用，但当前没有返回任务记录。</p>
                  ) : (
                    <ul className="no996-side-list">
                      {projection.tasks.map((task) => (
                        <li key={task.id} className="no996-side-item no996-side-item--row" data-no996-side-task={task.id} data-no996-side-task-status={task.status ?? 'unknown'}>
                          <div className="no996-side-itemGrow">
                            <strong>{taskDisplayTitle(task)}</strong>
                            <span className="no996-side-itemMeta">
                              {taskStatusLabel(task.status)}
                              {task.ownerName ? ` · 负责人 ${task.ownerName}` : ''}
                            </span>
                          </div>
                          <span className="no996-side-tag no996-side-tag--quiet">{taskStatusLabel(task.status)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="no996-side-note">以上均为官方投影的只读快照，不显示进度百分比，也不表示任务由本页启动或完成。</p>
                </div>
              ) : (
                <div className="no996-side-empty" data-no996-side-team="disabled">
                  <strong>该原生主会话当前没有启用官方 Agent Teams 团队投影</strong>
                  <p>官方返回 <code className="no996-side-code">agentTeam.enabled = false</code>（或未提供团队投影）。本页不会据此虚构成员或任务；请在官方原生对话中查看或启用团队能力。</p>
                </div>
              )}
            </>
          )}
        </section>

        <p className="no996-side-foot">
          本页只读：不创建团队、不派发消息、不启动任务、不改模型或权限。停用 <code className="no996-side-code">@no996/workbench-brand</code> 后，本入口、面板与样式会一并释放。
        </p>
      </div>
    </section>
  )
}
