import { Button } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { formatTimestamp, memberDisplayName, taskDisplayTitle, taskStatusLabel, type TemplateBrief } from '../model.ts'
import type { NativeMember, NativeTask } from '../../stage3/api.ts'
import { ACTIVE_CAPABILITY_PRESETS, type CapabilityPresetBrief } from './agents-config.ts'
import {
  adoptedTagLabel,
  memberPresetLabel,
  taskOwnerMeta,
  type AdoptedView,
  type ProjectionView,
} from './agents-model.ts'

/** Read-only adopted-template card; missing templates are shown honestly. */
export function AdoptedTemplateCard({
  bootLoading,
  bootError,
  adopted,
  adoptedTemplate,
  onOpenWorkbench,
}: {
  bootLoading: boolean
  bootError: string | null
  adopted: AdoptedView | null
  adoptedTemplate: TemplateBrief | null
  onOpenWorkbench: () => void
}) {
  return (
    <section className="no996-side-card" aria-labelledby="no996-side-adopted-title" data-no996-side-adopted={adopted?.adoptedTemplateId ?? 'none'}>
      <div className="no996-side-cardHead">
        <h2 id="no996-side-adopted-title" className="no996-side-cardTitle">当前已采用组织</h2>
        <span className="no996-side-tag">{adoptedTagLabel(adoptedTemplate)}</span>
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
          <Button variant="outline" className="no996-side-btn no996-side-btn--small" onClick={onOpenWorkbench} data-no996-side-action="adopt-in-home">
            去首页预览并采用
          </Button>
        </div>
      )}
    </section>
  )
}

/** Static capability preset list; labels only, never an execution trigger. */
export function CapabilityPresetsCard({
  presets = ACTIVE_CAPABILITY_PRESETS,
}: {
  presets?: readonly CapabilityPresetBrief[]
}) {
  return (
    <section className="no996-side-card" aria-labelledby="no996-side-templates-title" data-no996-side-templates={presets.length}>
      <div className="no996-side-cardHead">
        <h2 id="no996-side-templates-title" className="no996-side-cardTitle">团队能力预设</h2>
        <span className="no996-side-tag">{presets.length} 项预设</span>
      </div>
      <p className="no996-side-cardText">
        主管根据任务创建或复用成员。以下是岗位说明，不代表成员已启动；可用能力以当前空间的插件和授权为准。
      </p>
      <ul className="no996-side-list">
        {presets.map((preset) => (
          <li key={preset.id} className="no996-side-item" data-no996-side-preset={preset.id}>
            <div className="no996-side-itemHead">
              <strong>{preset.name}</strong>
              <span className="no996-side-tag no996-side-tag--quiet">{preset.badge} · {preset.role}</span>
            </div>
            <p className="no996-side-itemText">{preset.summary}</p>
            <code className="no996-side-code">{preset.id}</code>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function TeamMembersList({
  members,
  templates,
  memberNavError,
  onOpenMember,
}: {
  members: readonly NativeMember[]
  templates: readonly TemplateBrief[]
  memberNavError: string | null
  onOpenMember: (memberId: string) => void
}) {
  return (
    <>
      <h3 className="no996-side-subTitle">成员（官方 subagentCatalog）</h3>
      {members.length === 0 ? (
        <p className="no996-side-emptyText" data-no996-side-members-empty="">官方投影已启用，但当前没有返回成员目录。</p>
      ) : (
        <ul className="no996-side-list">
          {members.map((member) => (
            <li key={member.id} className="no996-side-item no996-side-item--row" data-no996-side-member={member.id} data-no996-side-member-preset={member.agentPreset ?? ''}>
              <div className="no996-side-itemGrow">
                <strong>{memberDisplayName(member)}</strong>
                <span className="no996-side-itemMeta">{memberPresetLabel(member, templates)}</span>
                <code className="no996-side-code no996-side-code--id">{member.id}</code>
              </div>
              <Button
                variant="outline"
                className="no996-side-btn no996-side-btn--small"
                onClick={() => onOpenMember(member.id)}
                data-no996-side-open-member={member.id}
              >
                打开成员会话
              </Button>
            </li>
          ))}
        </ul>
      )}
      {memberNavError ? <p className="no996-side-alert" role="alert">{memberNavError}</p> : null}
    </>
  )
}

export function TeamTasksList({ tasks }: { tasks: readonly NativeTask[] }) {
  return (
    <>
      <h3 className="no996-side-subTitle">任务（官方 agentTeam.tasks）</h3>
      {tasks.length === 0 ? (
        <p className="no996-side-emptyText" data-no996-side-tasks-empty="">官方投影已启用，但当前没有返回任务记录。</p>
      ) : (
        <ul className="no996-side-list">
          {tasks.map((task) => (
            <li key={task.id} className="no996-side-item no996-side-item--row" data-no996-side-task={task.id} data-no996-side-task-status={task.status ?? 'unknown'}>
              <div className="no996-side-itemGrow">
                <strong>{taskDisplayTitle(task)}</strong>
                <span className="no996-side-itemMeta">{taskOwnerMeta(task)}</span>
              </div>
              <span className="no996-side-tag no996-side-tag--quiet">{taskStatusLabel(task.status)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** Read-only rendering of an enabled official Agent Teams projection. */
export function TeamProjectionSnapshot({
  projection,
  templates,
  memberNavError,
  onOpenMember,
}: {
  projection: ProjectionView
  templates: readonly TemplateBrief[]
  memberNavError: string | null
  onOpenMember: (memberId: string) => void
}) {
  return (
    <div className="no996-side-team" data-no996-side-team="enabled">
      <dl className="no996-side-facts no996-side-facts--three">
        <div><dt>官方投影成员数</dt><dd>{projection.members.length} 位</dd></div>
        <div><dt>官方投影任务数</dt><dd>{projection.tasks.length} 条</dd></div>
        <div><dt>观察来源</dt><dd>当前根会话的只读快照</dd></div>
      </dl>

      <TeamMembersList members={projection.members} templates={templates} memberNavError={memberNavError} onOpenMember={onOpenMember} />
      <TeamTasksList tasks={projection.tasks} />

      <p className="no996-side-note">以上均为官方投影的只读快照，不显示进度百分比，也不表示任务由本页启动或完成。</p>
    </div>
  )
}
