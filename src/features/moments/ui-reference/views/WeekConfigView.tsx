import type { Dispatch } from 'react'
import { ArrowLeft, Check, Sparkles, WandSparkles } from 'lucide-react'
import {
  CONFIG_STEPS,
  businessPurposePresets,
  coreTasksPresets,
  formatWeekLabel,
  weekRangeOf,
} from '../fixtures.ts'
import { validateConfigAll, validateConfigStep } from '../model.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState, WeekConfigFormState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const

export default function WeekConfigView({ state, dispatch }: Props) {
  const form = state.config.form
  const step = state.config.step
  const range = weekRangeOf(state.anchorWeekStart)
  const rangeLabel = formatWeekLabel(range.weekStart, range.weekEnd)
  const stepErrors = validateConfigStep(step, form)
  const allErrors = validateConfigAll(form)
  const errorText = state.config.touched ? (stepErrors[0] ?? (step === 2 ? allErrors[0] : undefined)) : undefined

  const patch = (partial: Partial<WeekConfigFormState>) => dispatch({ type: 'config-patch', patch: partial })

  const setMode = (mode: WeekConfigFormState['mode']) => patch({ mode })

  return (
    <div className="mr-config">
      <div className="mr-subhead">
        <div>
          <h2>配置本周朋友圈排期（{rangeLabel}）</h2>
          <p>按三步确认规划模式、发布节奏与经营目标，再生成预置示例周排期。</p>
        </div>
        <div className="mr-subhead__actions">
          <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'config-fill-example' })}>
            填入示例配置
          </button>
          <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'open-overview' })}>
            <ArrowLeft size={14} aria-hidden="true" /> 返回总览
          </button>
        </div>
      </div>

      <div className="mr-wizard">
        <ol className="mr-wizard__steps" aria-label="排期配置步骤">
          {CONFIG_STEPS.map((item, index) => {
            const active = index === step
            const done = index < step
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`mr-wizard__step${active ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                  aria-current={active ? 'step' : undefined}
                  onClick={() => dispatch({ type: 'config-step', step: index })}
                >
                  <span className="mr-wizard__index">{done ? <Check size={12} aria-hidden="true" /> : index + 1}</span>
                  {item.label}
                </button>
              </li>
            )
          })}
        </ol>

        <div className="mr-wizard__body">
          {step === 0 ? (
            <div className="mr-step">
              <div className="mr-field">
                <span className="mr-field__label">规划模式</span>
                <div className="mr-radio-cards" role="radiogroup" aria-label="规划模式">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.mode === 'theme'}
                    className={`mr-radio-card${form.mode === 'theme' ? ' is-active' : ''}`}
                    onClick={() => setMode('theme')}
                  >
                    <strong>主题推广周</strong>
                    <small>围绕一个产品 / 活动做一周主题内容，适合有明确推广目标时。</small>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.mode === 'daily'}
                    className={`mr-radio-card${form.mode === 'daily' ? ' is-active' : ''}`}
                    onClick={() => setMode('daily')}
                  >
                    <strong>日常经营周</strong>
                    <small>围绕真实日常与专业价值稳定更新，适合持续经营熟人关系。</small>
                  </button>
                </div>
                <p className="mr-hint">
                  {form.mode === 'theme'
                    ? '主题推广周：至少填写主推产品或主推活动中的一项。'
                    : '日常经营周：可以不填产品 / 活动，按真实日常经营即可。'}
                </p>
              </div>
              <div className="mr-form-grid">
                <label className="mr-field">
                  <span className="mr-field__label">主推产品（可选）</span>
                  <input
                    className="mr-input"
                    value={form.productName}
                    placeholder="例如：AI超级助理"
                    onChange={(event) => patch({ productName: event.target.value })}
                  />
                </label>
                <label className="mr-field">
                  <span className="mr-field__label">主推活动（可选）</span>
                  <input
                    className="mr-input"
                    value={form.activityName}
                    placeholder="例如：内容创作启动周（示例）"
                    onChange={(event) => patch({ activityName: event.target.value })}
                  />
                </label>
              </div>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="mr-step">
              <div className="mr-field">
                <span className="mr-field__label">发布节奏</span>
                <div className="mr-radio-cards" role="radiogroup" aria-label="发布节奏">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!form.splitByDay}
                    className={`mr-radio-card${!form.splitByDay ? ' is-active' : ''}`}
                    onClick={() => patch({ splitByDay: false })}
                  >
                    <strong>均匀发布</strong>
                    <small>设定一周总条数，由示例排期平均分配到工作日。</small>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.splitByDay}
                    className={`mr-radio-card${form.splitByDay ? ' is-active' : ''}`}
                    onClick={() => patch({ splitByDay: true })}
                  >
                    <strong>按天设置</strong>
                    <small>分别设定周一到周日每天的发布条数（1–4 条）。</small>
                  </button>
                </div>
              </div>
              {!form.splitByDay ? (
                <div className="mr-weekly-count">
                  <label htmlFor="mr-per-week">每周发布条数</label>
                  <input
                    id="mr-per-week"
                    type="number"
                    min={1}
                    max={28}
                    className="mr-input mr-input--number"
                    value={form.perWeek}
                    onChange={(event) => patch({ perWeek: Number(event.target.value) || 1 })}
                  />
                  <span>条 / 周</span>
                </div>
              ) : (
                <div className="mr-day-counts">
                  {DAY_LABELS.map((label, index) => (
                    <label key={label} className="mr-day-counts__item">
                      <span>{label}</span>
                      <input
                        type="number"
                        min={1}
                        max={4}
                        className="mr-input mr-input--number"
                        aria-label={`${label}发布条数`}
                        value={form.perDay[index] ?? 1}
                        onChange={(event) => {
                          const perDay = [...form.perDay]
                          perDay[index] = Number(event.target.value) || 1
                          patch({ perDay })
                        }}
                      />
                    </label>
                  ))}
                </div>
              )}
              <p className="mr-hint">按天设置时每天需为 1–4 的整数；均匀发布时每周需为 1–28 的整数。</p>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="mr-step">
              <div className="mr-field">
                <label className="mr-field__label" htmlFor="mr-business-purpose">
                  本周经营目的
                </label>
                <textarea
                  id="mr-business-purpose"
                  className="mr-textarea"
                  rows={4}
                  value={form.businessPurpose}
                  placeholder="这一周希望让熟人感受到什么、理解什么？"
                  onChange={(event) => patch({ businessPurpose: event.target.value })}
                />
                <div className="mr-preset-row">
                  <span className="mr-hint">预置示例：</span>
                  {businessPurposePresets(form.mode).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="mr-preset"
                      onClick={() => patch({ businessPurpose: preset })}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="mr-assist-btn"
                  onClick={() => dispatch({ type: 'config-assist', field: 'businessPurpose' })}
                >
                  <Sparkles size={14} aria-hidden="true" /> AI 润色（示例）
                </button>
                {state.config.assist?.field === 'businessPurpose' ? (
                  <div className="mr-assist" role="status">
                    <div className="mr-assist__head">
                      <span>示例建议（未调用模型）</span>
                      <button type="button" className="mr-text-btn" onClick={() => dispatch({ type: 'config-assist-dismiss' })}>
                        关闭
                      </button>
                    </div>
                    <p>{state.config.assist.suggestion}</p>
                    <div className="mr-assist__actions">
                      <button type="button" className="mr-btn mr-btn--primary mr-btn--sm" onClick={() => dispatch({ type: 'config-assist-apply' })}>
                        <Check size={13} aria-hidden="true" /> 采用建议
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="mr-field">
                <label className="mr-field__label" htmlFor="mr-core-tasks">
                  本周核心任务
                </label>
                <textarea
                  id="mr-core-tasks"
                  className="mr-textarea"
                  rows={4}
                  value={form.coreTasks}
                  placeholder="这一周要完成哪些内容任务、避免什么？"
                  onChange={(event) => patch({ coreTasks: event.target.value })}
                />
                <div className="mr-preset-row">
                  <span className="mr-hint">预置示例：</span>
                  {coreTasksPresets(form.mode).map((preset) => (
                    <button key={preset} type="button" className="mr-preset" onClick={() => patch({ coreTasks: preset })}>
                      {preset}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="mr-assist-btn"
                  onClick={() => dispatch({ type: 'config-assist', field: 'coreTasks' })}
                >
                  <Sparkles size={14} aria-hidden="true" /> AI 润色（示例）
                </button>
                {state.config.assist?.field === 'coreTasks' ? (
                  <div className="mr-assist" role="status">
                    <div className="mr-assist__head">
                      <span>示例建议（未调用模型）</span>
                      <button type="button" className="mr-text-btn" onClick={() => dispatch({ type: 'config-assist-dismiss' })}>
                        关闭
                      </button>
                    </div>
                    <p>{state.config.assist.suggestion}</p>
                    <div className="mr-assist__actions">
                      <button type="button" className="mr-btn mr-btn--primary mr-btn--sm" onClick={() => dispatch({ type: 'config-assist-apply' })}>
                        <Check size={13} aria-hidden="true" /> 采用建议
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {errorText ? (
            <p className="mr-inline-error" role="alert">
              {errorText}
            </p>
          ) : null}
        </div>

        <footer className="mr-wizard__footer">
          <div>
            {step > 0 ? (
              <button type="button" className="mr-btn mr-btn--outline" onClick={() => dispatch({ type: 'config-prev' })}>
                上一步
              </button>
            ) : null}
          </div>
          <div className="mr-actions">
            {step < 2 ? (
              <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'config-next' })}>
                下一步
              </button>
            ) : (
              <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'config-submit' })}>
                <WandSparkles size={15} aria-hidden="true" /> 生成一周排期
              </button>
            )}
          </div>
        </footer>
      </div>

      <p className="mr-hint">
        UI 预览：提交后只会按示例进度切换到预置排期结果，不会调用模型、不会写入真实存储。
      </p>
    </div>
  )
}
