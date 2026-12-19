import { useState } from 'react'
import {
  CalendarDays,
  ChevronRight,
  CircleAlert,
  Play,
  Plus,
  RotateCcw,
  Save,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  PLAN_FREQUENCIES,
  SAMPLE_PLANS,
  type AutomationPlan,
  type PlanFrequency,
} from './data.ts'
import {
  createDraftPlan,
  describeSchedule,
  planDisplayName,
  togglePlanEnabled,
  updatePlan,
  validatePlan,
  type PlanPatch,
} from './logic.ts'
import {
  Note,
  PageLead,
  PageRoot,
  Pill,
  StatusLine,
  ToggleRow,
} from './Shared.tsx'

/**
 * UI-07 · 自动化任务。
 *
 * 计划列表与字段编辑只保存在本页内存：创建、保存、启用、运行按钮全部只给出预览说明，
 * 不创建定时任务、不注册计时器、不写入调度配置、不产生运行记录。
 */
export function AutomationsPage({ appearance, notify }: SuperPageProps) {
  const [plans, setPlans] = useState<readonly AutomationPlan[]>(SAMPLE_PLANS)
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_PLANS[0]?.id ?? '')
  const [dirtyIds, setDirtyIds] = useState<readonly string[]>([])

  const selectedPlan = plans.find((plan) => plan.id === selectedId) ?? plans[0] ?? null
  const dirty = selectedPlan ? dirtyIds.includes(selectedPlan.id) : false
  const errors = selectedPlan ? validatePlan(selectedPlan) : []

  function markDirty(planId: string): void {
    setDirtyIds((previous) => (previous.includes(planId) ? previous : [...previous, planId]))
  }

  function editPlan(planId: string, patch: PlanPatch): void {
    setPlans((previous) => updatePlan(previous, planId, patch))
    if (!dirtyIds.includes(planId)) {
      markDirty(planId)
      notify('UI 预览：计划字段已改动，仅保存在本页内存；未创建或修改任何自动化任务，也不会在后台执行。')
    }
  }

  function createPlan(): void {
    const draft = createDraftPlan(plans)
    setPlans((previous) => [...previous, draft])
    setSelectedId(draft.id)
    markDirty(draft.id)
    notify('UI 预览：已添加一份自动化计划占位草稿（仅本页内存）；未创建真实定时任务，也未写入调度配置。')
  }

  function toggleEnabled(plan: AutomationPlan): void {
    setPlans((previous) => togglePlanEnabled(previous, plan.id))
    markDirty(plan.id)
    notify(
      `UI 预览：已把计划「${planDisplayName(plan)}」在界面上标记为${plan.enabled ? '停用' : '启用'}（示例）；`
      + '不会触发后台调度，也不会保存。',
    )
  }

  function savePlan(plan: AutomationPlan): void {
    const planErrors = validatePlan(plan)
    if (planErrors.length > 0) {
      notify(`UI 预览：计划未保存（${planErrors.join('；')}）。离线预览不会创建或修改自动化任务。`)
      return
    }
    notify(
      `UI 预览：计划「${plan.name.trim()}」未保存、未创建——离线预览不写入调度配置，`
      + '不会创建真实任务，后台也不会自动执行。',
    )
  }

  function runPlan(plan: AutomationPlan): void {
    notify(
      `UI 预览：未运行计划「${planDisplayName(plan)}」——离线预览不会触发自动化、不创建会话，`
      + '也不产生任何运行记录。',
    )
  }

  function restoreSamples(): void {
    setPlans(SAMPLE_PLANS)
    setSelectedId(SAMPLE_PLANS[0]?.id ?? '')
    setDirtyIds([])
    notify('UI 预览：已恢复为示例计划；未读取、删除或修改任何真实自动化任务。')
  }

  return (
    <PageRoot page="automations" appearance={appearance}>
      <PageLead
        eyebrow="自动化任务 · 仅示例占位"
        title="计划任务（占位）"
        text="查看示例计划，或新建占位草稿并编辑字段。所有内容只保留在本页内存，不会创建、保存或启用真实定时任务，后台也不会自动执行。"
      >
        <button type="button" className="u07-btn u07-btn-primary" data-ui07-plan-new="true" onClick={createPlan}>
          <Plus size={15} aria-hidden="true" />
          <span>新建任务（占位）</span>
        </button>
        <button type="button" className="u07-btn u07-btn-soft" onClick={restoreSamples}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>恢复示例计划</span>
        </button>
      </PageLead>

      <div className="u07-layout">
        <section className="u07-pane" aria-label="自动化计划列表">
          <div className="u07-pane-head">
            <div className="u07-pane-copy">
              <h3 className="u07-pane-title">示例计划与占位草稿</h3>
              <p className="u07-pane-desc">共 {plans.length} 条：示例计划只用于展示，占位草稿只存在于本页内存。</p>
            </div>
            <Pill tone="muted">不会创建定时任务</Pill>
          </div>

          <div className="u07-list">
            {plans.map((plan) => {
              const active = plan.id === selectedPlan?.id
              const planDirty = dirtyIds.includes(plan.id)
              const planErrors = validatePlan(plan)
              return (
                <button
                  key={plan.id}
                  type="button"
                  className={`u07-row ${active ? 'is-selected' : ''}`}
                  aria-pressed={active}
                  data-ui07-plan={plan.id}
                  data-ui07-plan-dirty={planDirty}
                  onClick={() => setSelectedId(plan.id)}
                >
                  <span className="u07-row-glyph" aria-hidden="true"><CalendarDays size={17} /></span>
                  <span className="u07-row-copy">
                    <span className="u07-row-title-line">
                      <span className="u07-row-title">{planDisplayName(plan)}</span>
                      <Pill tone={plan.example ? 'neutral' : 'accent'}>
                        {plan.example ? '示例计划' : '未保存草稿'}
                      </Pill>
                      {planErrors.length > 0 ? <Pill tone="warn">占位待完善</Pill> : null}
                    </span>
                    <span className="u07-row-sub">{plan.scope.trim() || '未填写执行范围（示例占位）'}</span>
                    <span className="u07-row-meta">
                      {describeSchedule(plan)} · {plan.enabled ? '界面标记为启用' : '未启用'} ·{' '}
                      {planDirty ? '有未保存修改' : plan.example ? '示例 · 未启用' : '草稿占位'}
                    </span>
                  </span>
                  <span className="u07-row-side">
                    <Pill tone={plan.enabled ? 'ok' : 'muted'}>
                      {plan.enabled ? '已启用（示例）' : '未启用（示例）'}
                    </Pill>
                    <ChevronRight size={16} aria-hidden="true" />
                  </span>
                </button>
              )
            })}
          </div>

          <Note tone="info">
            自动化计划仅作界面占位：不会创建、保存或启用真实定时任务，不会产生运行记录，也不会调用任何发送、调度或模型接口。
          </Note>
        </section>

        <aside className="u07-pane u07-inspector" aria-label="自动化计划编辑">
          {selectedPlan ? (
            <>
              <div className="u07-pane-head">
                <div className="u07-pane-copy">
                  <h3 className="u07-pane-title">编辑计划（占位）</h3>
                  <p className="u07-pane-desc">字段可编辑，但只保存在本页内存；刷新或切页不写入任何配置。</p>
                </div>
                <Pill tone={selectedPlan.example ? 'neutral' : 'accent'}>
                  {selectedPlan.example ? '示例计划' : '占位草稿'}
                </Pill>
              </div>

              <div className="u07-form-stack" data-ui07-plan-editor={selectedPlan.id}>
                <label className="u07-field">
                  <span className="u07-field-label">计划名称</span>
                  <input
                    className="u07-input"
                    type="text"
                    value={selectedPlan.name}
                    placeholder="例如：每周选题整理"
                    maxLength={60}
                    data-ui07-plan-field="name"
                    onChange={(event) => editPlan(selectedPlan.id, { name: event.target.value })}
                  />
                </label>

                <div className="u07-field-row">
                  <label className="u07-field">
                    <span className="u07-field-label">触发频率</span>
                    <select
                      className="u07-select"
                      value={selectedPlan.frequency}
                      data-ui07-plan-field="frequency"
                      onChange={(event) => editPlan(selectedPlan.id, { frequency: event.target.value as PlanFrequency })}
                    >
                      {PLAN_FREQUENCIES.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="u07-field">
                    <span className="u07-field-label">触发时间</span>
                    <input
                      className="u07-input"
                      type="time"
                      value={selectedPlan.time}
                      data-ui07-plan-field="time"
                      onChange={(event) => editPlan(selectedPlan.id, { time: event.target.value })}
                    />
                  </label>
                </div>

                <label className="u07-field">
                  <span className="u07-field-label">执行范围（占位）</span>
                  <input
                    className="u07-input"
                    type="text"
                    value={selectedPlan.scope}
                    placeholder="例如：社媒运营 · 示例"
                    maxLength={60}
                    data-ui07-plan-field="scope"
                    onChange={(event) => editPlan(selectedPlan.id, { scope: event.target.value })}
                  />
                </label>

                <label className="u07-field">
                  <span className="u07-field-label">说明（占位）</span>
                  <textarea
                    className="u07-textarea"
                    value={selectedPlan.note}
                    placeholder="写下计划要做什么、由谁确认…（仅本地占位）"
                    rows={3}
                    data-ui07-plan-field="note"
                    onChange={(event) => editPlan(selectedPlan.id, { note: event.target.value })}
                  />
                </label>

                <ToggleRow
                  name={`plan-enabled-${selectedPlan.id}`}
                  label="在界面上标记为启用（示例）"
                  description="仅改变本页示例状态；不会注册定时器、后台任务或真实调度。"
                  checked={selectedPlan.enabled}
                  onChange={() => toggleEnabled(selectedPlan)}
                />
              </div>

              {errors.length > 0 ? (
                <Note tone="warn" icon={<CircleAlert size={14} aria-hidden="true" />}>
                  <b>占位校验：</b>{errors.join('；')}。仅用于表单预览，不会提交。
                </Note>
              ) : null}

              <div className="u07-action-row">
                <button
                  type="button"
                  className="u07-btn u07-btn-primary"
                  data-ui07-plan-save="true"
                  onClick={() => savePlan(selectedPlan)}
                >
                  <Save size={15} aria-hidden="true" /><span>保存计划（预览）</span>
                </button>
                <button
                  type="button"
                  className="u07-btn u07-btn-soft"
                  data-ui07-plan-run="true"
                  onClick={() => runPlan(selectedPlan)}
                >
                  <Play size={14} aria-hidden="true" /><span>立即运行（预览）</span>
                </button>
              </div>

              <StatusLine state={dirty ? 'local-draft' : 'sample-preview'}>
                状态：{dirty ? '本地未保存草稿' : '示例计划（未启用）'} · 不会创建任务、保存调度或后台执行。
              </StatusLine>

              <Note tone="info">
                自动化计划仅为可编辑占位：没有创建、保存或启用真实定时任务，也不会产生运行记录；所有修改刷新即还原。
              </Note>
            </>
          ) : (
            <Note tone="warn">暂无示例计划；离线预览不会读取或创建任何自动化任务。</Note>
          )}
        </aside>
      </div>
    </PageRoot>
  )
}
