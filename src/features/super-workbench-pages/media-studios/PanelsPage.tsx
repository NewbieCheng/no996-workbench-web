import { useState } from 'react'
import { CheckCircle2, Circle, FileText, LayoutGrid, Sparkles } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  PANEL_CATEGORY_LABELS,
  PANEL_CATEGORY_ORDER,
  PANEL_DELIVERABLES,
  PANEL_TEMPLATES,
  type PanelCategoryFilter,
  type PanelDeliverable,
  type PanelTemplate,
} from './data.ts'
import { appendTemplateReference, filterPanelTemplates, resolvePanelTemplate } from './model.ts'
import { CardHead, Field, GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'
import { Input, Pressable, Segmented, TextArea } from '../../../../shared/workbench-ui/client/ui.tsx'

export function PanelsPage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(props.notify)
  const [category, setCategory] = useState<PanelCategoryFilter>('all')
  const [selectedId, setSelectedId] = useState(PANEL_TEMPLATES[0].id)
  const [project, setProject] = useState(PANEL_TEMPLATES[0].defaultProject)
  const [deliverable, setDeliverable] = useState<PanelDeliverable>('editable-doc')
  const [requirement, setRequirement] = useState(PANEL_TEMPLATES[0].defaultRequirement)

  const templates = filterPanelTemplates(category)
  const visible = templates.length > 0 ? templates : PANEL_TEMPLATES
  const selected = resolvePanelTemplate(visible, selectedId)

  const loadTemplate = (template: PanelTemplate) => {
    setSelectedId(template.id)
    setProject(template.defaultProject)
    setDeliverable('editable-doc')
    setRequirement(template.defaultRequirement)
  }

  const pickTemplate = (template: PanelTemplate) => {
    loadTemplate(template)
    say(`已选择模板《${template.name}》，填写项已切换为它的示例默认值（仅页内）。`, 'ok')
  }

  const pickCategory = (next: PanelCategoryFilter) => {
    setCategory(next)
    const list = filterPanelTemplates(next)
    say(
      `模板分类已切换为「${PANEL_CATEGORY_LABELS[next]}」，当前共 ${list.length} 个示例模板（筛选仅在本页生效）。`,
      'info',
    )
    if (list.length > 0 && !list.some((item) => item.id === selected.id)) {
      loadTemplate(list[0])
    }
  }

  const appendReference = () => {
    const result = appendTemplateReference(props.draft, selected, project, deliverable, requirement)
    if (!result.added) {
      say('共享草稿里已包含这份模板引用，未重复追加。', 'info')
      return
    }
    props.setDraft(result.draft)
    say(`已将《${selected.name}》引用追加到共享草稿（仅本地草稿，不会派发任务或执行面板）。`, 'ok')
  }

  return (
    <PageFrame
      pageId="panels"
      label="我的面板"
      tagline="把常用做事方法收成可复用模板：先选一份模板，填写本次要求，再把引用写进共享草稿。"
      appearance={props.appearance}
      status={status}
      actions={<span className="media-studios-count-pill">{visible.length} 个示例模板</span>}
    >
      <div className="media-studios-layout">
        <div className="media-studios-main">
          <section className="media-studios-card">
            <CardHead
              icon={<LayoutGrid size={17} />}
              title="模板库"
              sub="按分类筛选，再选择一份模板作为本次草稿的起点"
              extra={
                <Segmented
                  ariaLabel="模板分类"
                  className="media-studios-seg"
                  value={category}
                  options={PANEL_CATEGORY_ORDER.map((id) => ({
                    value: id,
                    label: PANEL_CATEGORY_LABELS[id],
                    data: { 'data-media-studios-seg': id },
                  }))}
                  onChange={pickCategory}
                />
              }
            />
            <div className="media-studios-template-grid" role="group" aria-label="示例模板列表">
              {visible.map((template) => {
                const active = template.id === selected.id
                return (
                  <Pressable
                    key={template.id}
                    type="button"
                    className="media-studios-template-card"
                    aria-pressed={active}
                    data-media-studios-template={template.id}
                    onClick={() => pickTemplate(template)}
                  >
                    <span className="media-studios-template-head">
                      <span className="media-studios-template-ico" aria-hidden="true"><FileText size={17} /></span>
                      <span className="media-studios-tag">{PANEL_CATEGORY_LABELS[template.category]}</span>
                      <span className="media-studios-template-check" aria-hidden="true">
                        {active ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                      </span>
                    </span>
                    <strong>{template.name}</strong>
                    <span className="media-studios-template-summary">{template.summary}</span>
                    <span className="media-studios-template-fields">
                      {template.fields.map((field) => <em key={field}>{field}</em>)}
                    </span>
                    <span className="media-studios-template-foot">{template.steps.length} 个执行步骤 · 点击选择</span>
                  </Pressable>
                )
              })}
            </div>
            <GuardNote>模板只提供思路与检查项，不会自动执行任务，也不会把样例当作已交付成果。</GuardNote>
          </section>
        </div>

        <aside className="media-studios-aside" aria-label="填写并引用模板">
          <section className="media-studios-card media-studios-card--soft">
            <CardHead
              icon={<Sparkles size={17} />}
              title="引用这份模板"
              sub={`当前模板：${selected.name}`}
            />
            <ol className="media-studios-step-list">
              {selected.steps.map((step, index) => (
                <li key={step.title}>
                  <span className="media-studios-step-no" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <span className="media-studios-step-copy"><b>{step.title}</b><small>{step.detail}</small></span>
                </li>
              ))}
            </ol>
            <Field label="目标项目">
              <Input
                className="media-studios-input-shell"
                inputClassName="media-studios-input"
                type="text"
                value={project}
                maxLength={40}
                aria-label="目标项目"
                onChange={(event) => setProject(event.target.value)}
              />
            </Field>
            <Field label="交付形式" hint="只是草稿里的说明">
              <Segmented<PanelDeliverable>
                ariaLabel="交付形式"
                className="media-studios-seg"
                value={deliverable}
                options={PANEL_DELIVERABLES.map((item) => ({
                  value: item.value,
                  label: item.label,
                  data: { 'data-media-studios-seg': item.value },
                }))}
                onChange={setDeliverable}
              />
            </Field>
            <Field label="本次要求" hint={`${requirement.trim().length} 字`}>
              <TextArea
                className="media-studios-textarea-shell"
                textareaClassName="media-studios-textarea"
                rows={3}
                value={requirement}
                maxLength={160}
                aria-label="本次要求"
                onChange={(event) => setRequirement(event.target.value)}
              />
            </Field>
            <Pressable type="button" className="media-studios-primary media-studios-btn-block" data-media-studios-action="quote-template" onClick={appendReference}>
              <Sparkles size={15} aria-hidden="true" /> 引用模板到草稿
            </Pressable>
            <GuardNote>只在共享草稿尾部追加引用，不覆盖已有内容，不发送请求。</GuardNote>
          </section>

          <section className="media-studios-card media-studios-card--draft" aria-label="共享草稿预览">
            <div className="media-studios-draft-head">
              <b>共享草稿</b>
              <span className="media-studios-muted">{props.draft.length} 字符 · 仅本地</span>
            </div>
            <div className="media-studios-draft-body" data-media-studios-draft-preview="true">
              {props.draft
                ? props.draft
                : '（共享草稿为空。点击「引用模板到草稿」后，模板引用会出现在这里，也会同步给右侧助手。）'}
            </div>
          </section>
        </aside>
      </div>
    </PageFrame>
  )
}
