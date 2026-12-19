import { useMemo, useState } from 'react'
import {
  Check,
  FolderKanban,
  Info,
  ListChecks,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  SAMPLE_DOCS,
  SAMPLE_PROJECTS,
  type DocCheckItem,
  type KnowledgeDoc,
} from './data.ts'
import { resolveDocSelection, toggleFlag } from './model.ts'
import { DocRow, PageLead, Pill, ReferenceAction } from './Shared.tsx'

function initialChecks(): Readonly<Record<string, boolean>> {
  const state: Record<string, boolean> = {}
  for (const doc of SAMPLE_DOCS) {
    for (const item of doc.checklist ?? []) state[item.id] = item.done
  }
  return state
}

export function ManualsPage({ setDraft, notify }: SuperPageProps) {
  const [projectId, setProjectId] = useState(SAMPLE_PROJECTS[0].id)
  const [selectedId, setSelectedId] = useState<string | null>(SAMPLE_PROJECTS[0].docIds[0] ?? null)
  const [checks, setChecks] = useState<Readonly<Record<string, boolean>>>(initialChecks)

  const project = SAMPLE_PROJECTS.find((item) => item.id === projectId) ?? SAMPLE_PROJECTS[0]
  const docs = useMemo(() => {
    const result: KnowledgeDoc[] = []
    for (const id of project.docIds) {
      const found = SAMPLE_DOCS.find((doc) => doc.id === id)
      if (found) result.push(found)
    }
    return result
  }, [project])
  const selected = resolveDocSelection(docs, selectedId) ?? docs[0]

  const selectProject = (nextId: string): void => {
    const next = SAMPLE_PROJECTS.find((item) => item.id === nextId)
    if (!next) return
    setProjectId(next.id)
    setSelectedId(next.docIds[0] ?? null)
    notify(`UI 预览：已切换到示例项目「${next.name}」的资料范围；仅改变本页展示，不读取真实项目文件或切换真实空间。`)
  }

  const toggleCheck = (item: DocCheckItem): void => {
    const wasDone = Boolean(checks[item.id])
    setChecks((previous) => toggleFlag(previous, item.id))
    notify(`UI 预览：已${wasDone ? '取消勾选' : '勾选'}「${item.label}」；只更新本页预览，不会写回项目清单、上传文件或通知成员。`)
  }

  const doneCount = selected.checklist?.filter((item) => checks[item.id]).length ?? 0

  return (
    <div className="u04 u04-manuals">
      <PageLead
        eyebrow={`项目资料与手册 · ${SAMPLE_PROJECTS.length} 个示例项目`}
        text="指定项目相关的简报、方案与操作清单。资料只在当前项目范围内可见，离开项目后不自动共享，也不会变成全局记忆。"
      />

      <div className="u04-workbench">
        <section className="u04-card u04-pane" aria-label="项目资料与手册">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>选择项目</h2>
              <p>切换示例项目，查看该项目可见的简报、流程手册与执行清单。</p>
            </div>
            <Pill tone="accent">{project.phase}</Pill>
          </div>

          <div className="u04-project-picker" role="group" aria-label="选择示例项目">
            {SAMPLE_PROJECTS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="u04-project-btn"
                aria-pressed={project.id === item.id}
                onClick={() => selectProject(item.id)}
              >
                <span className="u04-row-glyph" aria-hidden="true"><FolderKanban size={17} /></span>
                <span className="u04-row-copy">
                  <span className="u04-row-title">{item.name}</span>
                  <span className="u04-row-sub">{item.phase} · {item.updated}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="u04-hint">
            <Info size={15} aria-hidden="true" />
            <p>{project.note}</p>
          </div>

          <dl className="u04-fact-chips">
            {project.facts.map((fact) => (
              <div key={fact.label} className="u04-fact-chip">
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>

          <div className="u04-detail-section">
            <div className="u04-section-head">
              <span className="u04-mini-label">项目可见资料</span>
              <span className="u04-search-count">{docs.length} 份示例</span>
            </div>
            <div className="u04-list">
              {docs.map((doc) => (
                <DocRow
                  key={doc.id}
                  doc={doc}
                  selected={selected.id === doc.id}
                  onSelect={() => setSelectedId(doc.id)}
                />
              ))}
            </div>
          </div>
        </section>

        <aside className="u04-card u04-detail" aria-label="项目文档详情">
          <div className="u04-detail-head">
            <span className="u04-eyebrow">项目文档</span>
            <Pill tone="neutral">{selected.kind} · {selected.version}</Pill>
          </div>
          <h3 className="u04-detail-title">{selected.title}</h3>
          <p className="u04-detail-subline">{project.name} · 维护 {selected.owner} · {selected.updated}</p>
          <p className="u04-detail-summary">{selected.summary}</p>

          <div className="u04-summary-list">
            {selected.sections.map((section) => (
              <div key={section.heading} className="u04-summary-item">
                <span className="u04-mini-label">{section.heading}</span>
                <p>{section.text}</p>
              </div>
            ))}
          </div>

          {selected.checklist && selected.checklist.length > 0 ? (
            <div className="u04-detail-section">
              <div className="u04-section-head">
                <span className="u04-mini-label"><ListChecks size={14} aria-hidden="true" />执行清单 · 仅本地预览</span>
                <Pill tone={doneCount === selected.checklist.length ? 'ok' : 'neutral'}>
                  {doneCount} / {selected.checklist.length} 已勾选
                </Pill>
              </div>
              <ul className="u04-check-list">
                {selected.checklist.map((item) => {
                  const checked = Boolean(checks[item.id])
                  return (
                    <li key={item.id}>
                      <label className="u04-check">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCheck(item)}
                        />
                        <span className="u04-check-box" aria-hidden="true"><Check size={12} /></span>
                        <span className="u04-check-text">{item.label}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : null}

          <div className="u04-tag-row">
            {selected.tags.map((tag) => <span key={tag} className="u04-tag">#{tag}</span>)}
          </div>

          <dl className="u04-facts">
            <div>
              <dt>所属项目</dt>
              <dd>{project.name}（示例）</dd>
            </div>
            <div>
              <dt>可见范围</dt>
              <dd>{project.facts.find((fact) => fact.label === '资料范围')?.value ?? '仅参与该项目的岗位可见（示例）'}</dd>
            </div>
            <div>
              <dt>引用出处</dt>
              <dd>{selected.citation}</dd>
            </div>
          </dl>

          <div className="u04-hint">
            <Info size={15} aria-hidden="true" />
            <p>项目资料只在当前项目内取用；跨项目不可见，也不会自动写入全局记忆。勾选仅作交互示意，不保存。</p>
          </div>

          <div className="u04-actions">
            <ReferenceAction
              title={selected.title}
              citation={selected.citation}
              setDraft={setDraft}
              notify={notify}
            />
            <button
              type="button"
              className="u04-btn u04-btn-soft"
              onClick={() => notify(`UI 预览：把清单勾选同步到项目需要接入项目空间并手动保存；本次不会写入项目文件或通知成员（《${selected.title}》）。`)}
            >
              <ListChecks size={15} aria-hidden="true" />
              <span>同步到项目（预览）</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
