import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  Check,
  ChevronRight,
  ClipboardCheck,
  FolderKanban,
  Info,
  ListTodo,
  MessageCircle,
  Plus,
  Sparkles,
} from 'lucide-react'
import type { SuperPageAppearance, SuperPageProps } from '../../super-workbench/page-contract.ts'
import { Button, Pressable } from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  PROJECTS,
  ROLE_PRESET_NOTE,
  ROLE_TEMPLATES,
  TASKS,
  TASKS_LEDE,
  TASKS_PROJECT_NAME,
  TEAM_MEMBERS,
  TEAM_NOTE,
} from './data.ts'
import {
  PROJECT_STATUS_TONE,
  TASK_STATUS_TONE,
  findById,
  type StatusTone,
} from './logic.ts'
import { DetailMeta, OfflineHint, PixelAvatar, PreviewPageLink, StatusPill } from './shared.tsx'

/* ---------------------------- 共享库页骨架 ---------------------------- */

export function LibraryFrame({ page, appearance, children }: { readonly page: string; readonly appearance: SuperPageAppearance; readonly children: ReactNode }) {
  return (
    <div
      className={`operations operations-library-page operations-${page}-page`}
      data-operations-page={page}
      data-operations-dark={String(appearance.dark)}
      data-operations-glow={appearance.glow ? 'on' : 'off'}
    >
      <div className="operations-library">{children}</div>
    </div>
  )
}

export interface ListCardProps {
  readonly eyebrow: string
  readonly title: string
  readonly lede: string
  readonly action?: ReactNode
  readonly footNote?: string
  readonly children: ReactNode
}

export function ListCard({ eyebrow, title, lede, action, footNote, children }: ListCardProps) {
  return (
    <section className="operations-list-card">
      <div className="operations-list-head">
        <div>
          <span className="operations-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          <p>{lede}</p>
        </div>
        {action ? <div className="operations-list-action">{action}</div> : null}
      </div>
      {children}
      {footNote ? (
        <p className="operations-list-foot"><Info size={13} aria-hidden="true" /><span>{footNote}</span></p>
      ) : null}
    </section>
  )
}

export function DetailCard({ heading, label, children }: { readonly heading: string; readonly label?: string; readonly children: ReactNode }) {
  return (
    <aside className="operations-detail-card" aria-label={label ?? heading}>
      <h3>{heading}</h3>
      {children}
    </aside>
  )
}

export interface SelectRowProps {
  readonly id: string
  readonly selected: boolean
  readonly leading: ReactNode
  readonly title: string
  readonly subtitle: string
  readonly status?: string
  readonly tone?: StatusTone
  readonly onSelect: () => void
}

/** 可选择列表行：选中状态用背景、左侧强调条与 aria-pressed 同时表达。 */
export function SelectRow({ id, selected, leading, title, subtitle, status, tone = 'neutral', onSelect }: SelectRowProps) {
  return (
    <Pressable
      className={`operations-row${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      data-operations-row={id}
      onClick={onSelect}
    >
      <span className="operations-row-lead">{leading}</span>
      <span className="operations-row-copy">
        <b>{title}</b>
        <small>{subtitle}</small>
      </span>
      {status ? <StatusPill tone={tone}>{status}</StatusPill> : null}
      <ChevronRight size={16} className="operations-row-arrow" aria-hidden="true" />
    </Pressable>
  )
}

/* ---------------------------- 我的团队 ---------------------------- */

export function TeamPage({ appearance, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState('lead')
  const member = findById(TEAM_MEMBERS, selectedId)
  const presets = member.relatedPresetIds.map((id) => findById(ROLE_TEMPLATES, id).name)

  return (
    <LibraryFrame page="team" appearance={appearance}>
      <ListCard
        eyebrow="示例团队 · 青柚气泡水上新"
        title="团队成员"
        lede={`共 ${TEAM_MEMBERS.length} 位虚构成员，用于展示岗位职责与协作关系。`}
        action={(
          <Button
            className="operations-btn operations-btn-soft"
            onClick={() => notify('仅预览：不会邀请成员、创建会话或修改真实团队。')}
            aria-label="邀请成员（仅预览）"
            icon={<Plus size={15} aria-hidden="true" />}
          >
            邀请成员（预览）
          </Button>
        )}
        footNote="成员为虚构示例，不显示在线人数或真实运行状态；实际成员以运行会话为准。"
      >
        <div className="operations-row-list" role="group" aria-label="团队成员列表（示例）">
          {TEAM_MEMBERS.map((item) => (
            <SelectRow
              key={item.id}
              id={item.id}
              selected={item.id === member.id}
              onSelect={() => setSelectedId(item.id)}
              leading={<PixelAvatar person={item.avatar} size={40} />}
              title={item.role}
              subtitle={`${item.name} · ${item.sub}`}
            />
          ))}
        </div>
      </ListCard>

      <DetailCard heading="岗位资料" label="成员详情">
        <div className="operations-detail-status">
          <StatusPill tone="neutral">示例成员 · 未启动</StatusPill>
        </div>
        <DetailMeta
          rows={[
            { label: '当前选择', value: <b>{member.role} · {member.name}</b> },
            { label: '说明', value: member.duty },
            { label: '工作范围', value: '按项目分配，可跨团队协作（示例）' },
            { label: '关联预设', value: presets.length ? presets.join('、') : '暂无关联预设' },
          ]}
        />
        <div className="operations-detail-block">
          <h4>职责要点</h4>
          <ul className="operations-bullets">
            {member.responsibilities.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
        <div className="operations-detail-actions">
          <Button
            className="operations-btn operations-btn-primary"
            onClick={() => notify(`仅预览：不会派出任务、创建会话或启动成员「${member.role}」；当前团队为虚构示例。`)}
          >
            @ 派活（预览）
          </Button>
          <PreviewPageLink pageId="group" className="operations-btn" title="打开团队沟通（离线示例）">
            <MessageCircle size={14} aria-hidden="true" />团队沟通
          </PreviewPageLink>
        </div>
        <OfflineHint>{TEAM_NOTE}</OfflineHint>
      </DetailCard>
    </LibraryFrame>
  )
}

/* ---------------------------- 岗位预设 ---------------------------- */

export function RolesPage({ appearance, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState('ops')
  const role = findById(ROLE_TEMPLATES, selectedId)

  return (
    <LibraryFrame page="roles" appearance={appearance}>
      <ListCard
        eyebrow="可复用工作方法"
        title="岗位模板"
        lede={`预设决定如何执行，派活时再选择项目；共 ${ROLE_TEMPLATES.length} 个示例模板。`}
        action={(
          <Button
            className="operations-btn operations-btn-soft"
            onClick={() => notify('仅预览：不会新建岗位预设、创建成员或启动会话。')}
            aria-label="新建岗位预设（仅预览）"
            icon={<Plus size={15} aria-hidden="true" />}
          >
            新建岗位（预览）
          </Button>
        )}
        footNote="共享岗位只引用同一份预设配置，不复制；以上模板均为离线示例。"
      >
        <div className="operations-row-list" role="group" aria-label="岗位预设模板列表（示例）">
          {ROLE_TEMPLATES.map((item) => (
            <SelectRow
              key={item.id}
              id={item.id}
              selected={item.id === role.id}
              onSelect={() => setSelectedId(item.id)}
              leading={<PixelAvatar person={item.avatar} size={40} />}
              title={item.name}
              subtitle={item.summary}
            />
          ))}
        </div>
      </ListCard>

      <DetailCard heading="岗位资料" label="岗位预设详情">
        <div className="operations-detail-status">
          <StatusPill tone="neutral">示例模板 · 未启用</StatusPill>
        </div>
        <DetailMeta
          rows={[
            { label: '当前选择', value: <b>{role.name}</b> },
            { label: '说明', value: role.summary },
            { label: '工作范围', value: '按项目分配，可跨团队协作（示例）' },
            { label: '交付物', value: role.deliverables.join('、') },
          ]}
        />
        <div className="operations-detail-block">
          <h4>职责要点</h4>
          <ul className="operations-bullets">
            {role.duties.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
        <div className="operations-detail-actions">
          <Button
            className="operations-btn operations-btn-primary"
            onClick={() => notify(`仅预览：不会使用预设「${role.name}」创建成员、预设或运行会话；派活时再选择项目。`)}
            icon={<Sparkles size={14} aria-hidden="true" />}
          >
            使用此预设（预览）
          </Button>
        </div>
        <OfflineHint>{ROLE_PRESET_NOTE}</OfflineHint>
      </DetailCard>
    </LibraryFrame>
  )
}

/* ---------------------------- 我的项目 ---------------------------- */

export function ProjectsPage({ appearance, scope, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState('qingyou')
  const project = findById(PROJECTS, selectedId)
  const workspaceText = scope.workspaceLabel ? `${scope.workspaceLabel}（示例）` : '尚未选择示例工作区'

  return (
    <LibraryFrame page="projects" appearance={appearance}>
      <ListCard
        eyebrow="项目空间"
        title="在做的项目"
        lede={`按项目组织任务、对话和参考资料；当前示例空间：${scope.spaceLabel}。`}
        action={(
          <Button
            className="operations-btn operations-btn-soft"
            onClick={() => notify('仅预览：不会创建、归档或修改真实项目，也不会关联真实目录。')}
            aria-label="新建项目（仅预览）"
            icon={<Plus size={15} aria-hidden="true" />}
          >
            新建项目（预览）
          </Button>
        )}
        footNote="项目只保存交付范围与关联示例；当前不会读取或写入真实项目数据。"
      >
        <div className="operations-row-list" role="group" aria-label="项目列表（示例）">
          {PROJECTS.map((item) => (
            <SelectRow
              key={item.id}
              id={item.id}
              selected={item.id === project.id}
              onSelect={() => setSelectedId(item.id)}
              leading={<span className="operations-row-ico"><FolderKanban size={19} aria-hidden="true" /></span>}
              title={item.name}
              subtitle={item.subtitle}
              status={item.statusLabel}
              tone={PROJECT_STATUS_TONE[item.status] ?? 'neutral'}
            />
          ))}
        </div>
      </ListCard>

      <DetailCard heading="项目详情" label="项目详情">
        <div className="operations-detail-status">
          <StatusPill tone={PROJECT_STATUS_TONE[project.status] ?? 'neutral'}>{project.statusLabel} · 示例项目</StatusPill>
        </div>
        <DetailMeta
          rows={[
            { label: '当前选择', value: <b>{project.name}</b> },
            { label: '说明', value: project.description },
            { label: '当前示例空间', value: scope.spaceLabel },
            { label: '关联工作区', value: workspaceText },
            { label: '下一步（示例）', value: project.nextStep },
            { label: '关联任务', value: project.relatedTaskIds.length ? `${project.relatedTaskIds.length} 项示例任务` : '暂无关联任务' },
            { label: '参考资料', value: project.materials.join('、') },
          ]}
        />
        <div className="operations-detail-actions">
          <Button
            className="operations-btn operations-btn-primary"
            onClick={() => notify(`仅预览：不会修改项目「${project.name}」、归档状态或真实工作区关联。`)}
          >
            编辑项目（预览）
          </Button>
          <PreviewPageLink pageId="tasks" className="operations-btn" title="查看我的任务（离线示例）">
            <ListTodo size={14} aria-hidden="true" />我的任务
          </PreviewPageLink>
          <PreviewPageLink pageId="group" className="operations-btn" title="打开项目群聊（离线示例）">
            <MessageCircle size={14} aria-hidden="true" />项目群聊
          </PreviewPageLink>
        </div>
        <OfflineHint>项目只跟踪交付范围；岗位预设不是项目成员。示例工作区仅用于布局演示，不读取真实目录。</OfflineHint>
      </DetailCard>
    </LibraryFrame>
  )
}

/* ---------------------------- 我的任务 ---------------------------- */

export function TasksPage({ appearance, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState('task-poster')
  const task = findById(TASKS, selectedId)

  return (
    <LibraryFrame page="tasks" appearance={appearance}>
      <ListCard
        eyebrow="任务中心 · 示例"
        title={TASKS_PROJECT_NAME}
        lede={`${TASKS_LEDE} 共 ${TASKS.length} 个示例任务，均不会真实执行。`}
        action={<StatusPill tone="neutral">全部任务 · 示例</StatusPill>}
        footNote="任务状态、交接方向与阶段进度均为离线示例，不代表真实运行或回执。"
      >
        <div className="operations-row-list" role="group" aria-label="任务列表（示例）">
          {TASKS.map((item) => (
            <SelectRow
              key={item.id}
              id={item.id}
              selected={item.id === task.id}
              onSelect={() => setSelectedId(item.id)}
              leading={<span className="operations-row-ico"><ListTodo size={19} aria-hidden="true" /></span>}
              title={item.title}
              subtitle={`${item.routeFrom} → ${item.routeTo}`}
              status={item.statusLabel}
              tone={TASK_STATUS_TONE[item.status] ?? 'neutral'}
            />
          ))}
        </div>
      </ListCard>

      <DetailCard heading="当前进度" label="任务进度详情">
        <div className="operations-detail-status">
          <StatusPill tone={TASK_STATUS_TONE[task.status] ?? 'neutral'}>{task.statusLabel} · 示例任务</StatusPill>
        </div>
        <DetailMeta
          rows={[
            { label: '当前选择', value: <b>{task.title}</b> },
            { label: '所属项目', value: TASKS_PROJECT_NAME },
            { label: '交接方向', value: `${task.routeFrom} → ${task.routeTo}` },
            { label: '当前状态', value: task.statusLabel },
            { label: '说明', value: task.summary },
          ]}
        />
        <div className="operations-detail-block">
          <h4>阶段进度（示例）</h4>
          <ol className="operations-steps">
            {task.steps.map((step, index) => (
              <li key={step.label} className={`is-${step.state}`}>
                <i>{step.state === 'done' ? <Check size={12} aria-hidden="true" /> : index + 1}</i>
                <span>{step.label}</span>
                <small>{step.state === 'done' ? '已完成（示例）' : step.state === 'active' ? '当前阶段（示例）' : '未开始（示例）'}</small>
              </li>
            ))}
          </ol>
        </div>
        <div className="operations-detail-actions">
          <Button
            className="operations-btn operations-btn-primary"
            onClick={() => notify(`仅预览：不会修改任务「${task.title}」的状态、阶段或负责人，也不会通知任何成员。`)}
          >
            更新任务状态（预览）
          </Button>
          <PreviewPageLink
            pageId="review"
            className="operations-btn"
            title="查看待我审核（离线示例）"
            onClick={() => notify('仅预览：正在前往「待我审核」查看示例稿件，不改变真实审核状态。')}
          >
            <ClipboardCheck size={14} aria-hidden="true" />查看待我审核
          </PreviewPageLink>
        </div>
        <OfflineHint>{task.note} 所有阶段仅为示例，不会创建真实运行记录或回执。</OfflineHint>
      </DetailCard>
    </LibraryFrame>
  )
}
