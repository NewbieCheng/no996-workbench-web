import { Fragment, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Sparkles } from 'lucide-react'
import {
  ACCOUNT_GOAL_OPTIONS,
  ADVANCED_STEPS,
  PAID_STATUS_OPTIONS,
  SHARE_WILLINGNESS_OPTIONS,
  SIMPLE_WIZARD_STEPS,
  advancedStepForField,
  validateAdvancedAll,
  validateAdvancedStep,
  validateSimpleCore,
  validateSimpleStep,
  type AccountGoal,
  type PaidClientStatus,
  type PersonaMode,
  type PersonaQuestionnaire,
  type ShareWillingness,
} from './model.ts'
import { FIELD_PRESETS } from './fixtures.ts'

export interface PersonaFormPanelProps {
  mode: PersonaMode
  questionnaire: PersonaQuestionnaire
  step: number
  busy?: boolean
  onChange: (next: PersonaQuestionnaire) => void
  onStepChange: (step: number) => void
  onSaveDraft: () => void
  onSubmit: () => void
  onTryExample: () => void
  onAttachmentNotice: (label: string) => void
}

type Errors = Record<string, string>

interface TextFieldProps {
  id: string
  label: string
  hint?: string
  required?: boolean
  multiline?: boolean
  rows?: number
  value: string
  error?: string
  placeholder?: string
  presets?: readonly string[]
  onPickPreset?: (value: string) => void
  onChange: (value: string) => void
}

function TextField({
  id,
  label,
  hint,
  required,
  multiline,
  rows = 3,
  value,
  error,
  placeholder,
  presets,
  onPickPreset,
  onChange,
}: TextFieldProps) {
  return (
    <div className={`pr-field${error ? ' has-error' : ''}`} data-field={id}>
      <label className="pr-field__label" htmlFor={id}>
        {label}
        {required ? <span className="pr-field__required">必填</span> : <span className="pr-field__optional">选填</span>}
      </label>
      {hint ? <p className="pr-field__hint">{hint}</p> : null}
      {multiline ? (
        <textarea
          id={id}
          className="pr-input pr-textarea"
          rows={rows}
          value={value}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          id={id}
          className="pr-input"
          type="text"
          value={value}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {presets && presets.length && onPickPreset ? (
        <div className="pr-presets" role="group" aria-label={`${label} 示例建议`}>
          {presets.map((preset) => (
            <button key={preset} type="button" className="pr-preset" onClick={() => onPickPreset(preset)}>
              {preset}
            </button>
          ))}
        </div>
      ) : null}
      {error ? (
        <p className="pr-field__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function OptionalGroup({ children }: { children: ReactNode }) {
  return (
    <details className="pr-optional" open>
      <summary className="pr-optional__summary">
        <span>选填项（可展开补充）</span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="pr-optional__body">{children}</div>
    </details>
  )
}

export function PersonaFormPanel({
  mode,
  questionnaire,
  step,
  busy = false,
  onChange,
  onStepChange,
  onSaveDraft,
  onSubmit,
  onTryExample,
  onAttachmentNotice,
}: PersonaFormPanelProps) {
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')

  const steps = mode === 'simple' ? SIMPLE_WIZARD_STEPS : ADVANCED_STEPS
  const safeStep = Math.min(Math.max(step, 0), steps.length - 1)

  function clearError(key: string) {
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function patch<K extends keyof PersonaQuestionnaire>(key: K, value: PersonaQuestionnaire[K]) {
    onChange({ ...questionnaire, [key]: value })
    clearError(String(key))
  }

  function pickPreset(key: keyof PersonaQuestionnaire, value: string) {
    patch(key, value as never)
  }

  function validateStep(index: number): Errors {
    return mode === 'simple' ? validateSimpleStep(questionnaire, index) : validateAdvancedStep(questionnaire, index)
  }

  function goToStep(target: number) {
    if (target <= safeStep) {
      setFormError('')
      onStepChange(target)
      return
    }
    for (let cursor = safeStep; cursor < target; cursor += 1) {
      const nextErrors = validateStep(cursor)
      if (Object.keys(nextErrors).length) {
        setErrors(nextErrors)
        setFormError('请先补全当前步骤的必填项，再进入下一步。')
        return
      }
    }
    setErrors({})
    setFormError('')
    onStepChange(target)
  }

  function handleNext() {
    const nextErrors = validateStep(safeStep)
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      setFormError('还有必填项没有完成，请补全后再继续。')
      return
    }
    setErrors({})
    setFormError('')
    onStepChange(Math.min(steps.length - 1, safeStep + 1))
  }

  function handleSaveDraft() {
    if (mode === 'simple') {
      const nextErrors = validateSimpleCore(questionnaire)
      if (Object.keys(nextErrors).length) {
        setErrors(nextErrors)
        setFormError('保存草稿前，请先补全身份、业务与客户信息。')
        onStepChange(nextErrors.industry || nextErrors.role ? 0 : 1)
        return
      }
    }
    setErrors({})
    setFormError('')
    onSaveDraft()
  }

  function handleSubmit() {
    if (mode === 'simple') {
      const nextErrors = validateSimpleCore(questionnaire)
      if (Object.keys(nextErrors).length) {
        setErrors(nextErrors)
        setFormError('还有必填项没有完成，请补全后再生成示例方案。')
        onStepChange(nextErrors.industry || nextErrors.role ? 0 : 1)
        return
      }
    } else {
      const nextErrors = validateAdvancedAll(questionnaire)
      const keys = Object.keys(nextErrors)
      if (keys.length) {
        setErrors(nextErrors)
        setFormError(`还有 ${keys.length} 项必填没有完成，已定位到第一处。`)
        onStepChange(advancedStepForField(keys[0]!))
        return
      }
    }
    setErrors({})
    setFormError('')
    onSubmit()
  }

  function handleTryExample() {
    setErrors({})
    setFormError('')
    onTryExample()
  }

  function toggleGoal(goal: AccountGoal, checked: boolean) {
    const current = questionnaire.accountGoals
    patch('accountGoals', checked ? [...current, goal] : current.filter((item) => item !== goal))
  }

  function fieldProps(key: keyof PersonaQuestionnaire) {
    return {
      value: questionnaire[key] as string,
      error: errors[String(key)],
      onChange: (value: string) => patch(key, value as never),
    }
  }

  const isLast = safeStep === steps.length - 1

  return (
    <section className="pr-form-card" data-testid="persona-form" data-mode={mode}>
      <header className="pr-form-card__head">
        <div>
          <span className="pr-eyebrow">{mode === 'simple' ? '简易版问卷' : '高级版问卷'}</span>
          <h2 className="pr-card-title">
            {mode === 'simple' ? SIMPLE_WIZARD_STEPS[safeStep]!.title : ADVANCED_STEPS[safeStep]!.title}
          </h2>
          {mode === 'simple' ? (
            <p className="pr-card-lead">{SIMPLE_WIZARD_STEPS[safeStep]!.lead}</p>
          ) : (
            <p className="pr-card-lead">
              逐页补充身份、客户与表达方式；所有题目都只用于本页的示例预览，不会提交到任何服务。
            </p>
          )}
        </div>
        <span className="pr-progress-pill">
          第 {safeStep + 1} / {steps.length} 步
        </span>
      </header>

      <nav className="pr-stepper" aria-label={mode === 'simple' ? '简易版人设问卷步骤' : '高级版人设问卷步骤'}>
        {steps.map((item, index) => (
          <Fragment key={item.id}>
            <button
              type="button"
              className={`pr-stepper__item${index === safeStep ? ' is-current' : ''}${index < safeStep ? ' is-done' : ''}`}
              aria-current={index === safeStep ? 'step' : undefined}
              onClick={() => goToStep(index)}
            >
              <span className="pr-stepper__num">{index < safeStep ? <Check size={12} aria-hidden="true" /> : index + 1}</span>
              <span>{item.label}</span>
            </button>
            {index < steps.length - 1 ? <span className="pr-stepper__line" aria-hidden="true" /> : null}
          </Fragment>
        ))}
      </nav>

      {formError ? (
        <p className="pr-form-error" role="alert">
          {formError}
        </p>
      ) : null}

      <div className="pr-form-body">
        {mode === 'simple' ? (
          <>
            {safeStep === 0 ? (
              <div className="pr-form-step" data-step="identity">
                <p className="pr-sentence">
                  <span>我是</span>
                  <input
                    id="pr-industry"
                    className="pr-input pr-sentence__input"
                    aria-label="所在行业"
                    value={questionnaire.industry}
                    placeholder="所在行业，例如：企业 AI 落地与业务增长"
                    aria-invalid={Boolean(errors.industry)}
                    onChange={(event) => patch('industry', event.target.value)}
                  />
                  <span>领域的</span>
                  <input
                    id="pr-role"
                    className="pr-input pr-sentence__input"
                    aria-label="职业身份"
                    value={questionnaire.role}
                    placeholder="职业身份，例如：AI 落地操盘手"
                    aria-invalid={Boolean(errors.role)}
                    onChange={(event) => patch('role', event.target.value)}
                  />
                  <span>。</span>
                </p>
                <p className="pr-form-hint">可以直接点选下面的示例建议，也可以写自己的说法。</p>
                <div className="pr-presets" role="group" aria-label="行业示例建议">
                  {(FIELD_PRESETS.industry ?? []).map((preset) => (
                    <button key={preset} type="button" className="pr-preset" onClick={() => pickPreset('industry', preset)}>
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="pr-presets" role="group" aria-label="职业身份示例建议">
                  {(FIELD_PRESETS.role ?? []).map((preset) => (
                    <button key={preset} type="button" className="pr-preset" onClick={() => pickPreset('role', preset)}>
                      {preset}
                    </button>
                  ))}
                </div>
                {errors.industry || errors.role ? (
                  <p className="pr-field__error" role="alert">
                    {errors.industry ?? errors.role}
                  </p>
                ) : null}
              </div>
            ) : null}

            {safeStep === 1 ? (
              <div className="pr-form-step" data-step="business">
                <TextField
                  id="pr-primaryBusiness"
                  label="你主要帮客户解决什么问题？"
                  hint="用一句话写清主要业务，越具体越好。"
                  required
                  multiline
                  rows={3}
                  placeholder="例如：用 AI 帮大健康企业做业务增长与提效"
                  presets={FIELD_PRESETS.primaryBusiness}
                  onPickPreset={(value) => pickPreset('primaryBusiness', value)}
                  {...fieldProps('primaryBusiness')}
                />
                <TextField
                  id="pr-targetClients"
                  label="你最想服务的客户是谁？"
                  hint="描述客户的身份、阶段或所在地区。"
                  required
                  placeholder="例如：大健康行业的创业者、品牌方老板、业务负责人"
                  presets={FIELD_PRESETS.targetClients}
                  onPickPreset={(value) => pickPreset('targetClients', value)}
                  {...fieldProps('targetClients')}
                />
              </div>
            ) : null}

            {safeStep === 2 ? (
              <div className="pr-form-step" data-step="edge">
                <OptionalGroup>
                  <TextField
                    id="pr-clientPainPoints"
                    label="客户现在遇到什么困扰？"
                    multiline
                    rows={3}
                    placeholder="例如：想用 AI 但不知道从哪个环节下手"
                    presets={FIELD_PRESETS.clientPainPoints}
                    onPickPreset={(value) => pickPreset('clientPainPoints', value)}
                    {...fieldProps('clientPainPoints')}
                  />
                  <TextField
                    id="pr-desiredImage"
                    label="你希望建立怎样的形象？"
                    placeholder="例如：真实、口语、有复盘感"
                    presets={FIELD_PRESETS.desiredImage}
                    onPickPreset={(value) => pickPreset('desiredImage', value)}
                    {...fieldProps('desiredImage')}
                  />
                  <TextField
                    id="pr-additionalInfo"
                    label="还有什么想补充的？"
                    multiline
                    rows={2}
                    placeholder="例如：客户案例对外匿名并脱敏"
                    {...fieldProps('additionalInfo')}
                  />
                  <div className="pr-attachment">
                    <button
                      type="button"
                      className="pr-btn pr-btn--outline pr-btn--sm"
                      onClick={() => onAttachmentNotice('添加简历 / 案例附件')}
                    >
                      添加附件（示例）
                    </button>
                    <span className="pr-form-hint">UI 预览：附件上传未连接真实服务，不会读取或上传文件。</span>
                  </div>
                </OptionalGroup>
              </div>
            ) : null}
          </>
        ) : (
          <>
            {safeStep === 0 ? (
              <div className="pr-form-step" data-step="identity">
                <TextField
                  id="pr-publicName"
                  label="您希望公开使用的姓名或昵称是什么？"
                  hint="填写姓名、常用昵称或账号名。"
                  required
                  {...fieldProps('publicName')}
                />
                <TextField
                  id="pr-occupation"
                  label="您目前的职业身份是什么？所在行业和细分领域是什么？从业多久？"
                  hint="分别填写身份、行业、细分领域和年限。"
                  required
                  multiline
                  rows={3}
                  presets={FIELD_PRESETS.occupation}
                  onPickPreset={(value) => pickPreset('occupation', value)}
                  {...fieldProps('occupation')}
                />
                <TextField
                  id="pr-workExperience"
                  label="请介绍与当前业务相关的工作经历。"
                  hint="可填写多段经历，每段说明时间、岗位、职责、服务对象。"
                  required
                  multiline
                  rows={4}
                  {...fieldProps('workExperience')}
                />
                <TextField
                  id="pr-strengths"
                  label="您最擅长的 1—3 件事是什么？请分别举例说明。"
                  hint="说明擅长的事情、应用场景和具体例子。"
                  required
                  multiline
                  rows={3}
                  {...fieldProps('strengths')}
                />
                <TextField
                  id="pr-cases"
                  label="请介绍 1—3 个代表性项目、服务案例或作品。"
                  hint="多个案例请分段或编号；每个案例说明背景、职责、做法、结果。"
                  required
                  multiline
                  rows={4}
                  {...fieldProps('cases')}
                />
                <div className="pr-attachment">
                  <button
                    type="button"
                    className="pr-btn pr-btn--outline pr-btn--sm"
                    onClick={() => onAttachmentNotice('上传简历 / 案例材料')}
                  >
                    添加简历 / 案例附件（示例）
                  </button>
                  <span className="pr-form-hint">支持 Word、PDF、MD（仅界面演示，不会上传文件）。</span>
                </div>
                <OptionalGroup>
                  <TextField
                    id="pr-education"
                    label="您有哪些相关的专业、教育、培训或认证经历？"
                    hint="可逐条填写专业、课程、培训或认证。"
                    multiline
                    rows={2}
                    {...fieldProps('education')}
                  />
                  <TextField
                    id="pr-results"
                    label="您有哪些可以核实的成果或数据？"
                    hint="填写成果、数字、时间范围和统计口径。"
                    multiline
                    rows={2}
                    {...fieldProps('results')}
                  />
                  <TextField
                    id="pr-proofNotes"
                    label="您有哪些证明材料可以提供？是否允许公开引用？"
                    multiline
                    rows={2}
                    {...fieldProps('proofNotes')}
                  />
                  <TextField
                    id="pr-reputation"
                    label="别人通常因为什么来找您帮忙？他们怎样评价您？"
                    multiline
                    rows={2}
                    {...fieldProps('reputation')}
                  />
                </OptionalGroup>
              </div>
            ) : null}

            {safeStep === 1 ? (
              <div className="pr-form-step" data-step="audience">
                <TextField
                  id="pr-audiences"
                  label="您目前想服务或已经服务过哪些人群？最想优先服务谁？"
                  hint="描述人群身份、行业、发展阶段或服务地区。"
                  required
                  multiline
                  rows={3}
                  presets={FIELD_PRESETS.audiences}
                  onPickPreset={(value) => pickPreset('audiences', value)}
                  {...fieldProps('audiences')}
                />
                <TextField
                  id="pr-clientSituations"
                  label="您实际接触过的客户通常在什么情况下遇到问题？他们怎么说？"
                  hint="填写具体场景、问题或客户原话。"
                  required
                  multiline
                  rows={3}
                  {...fieldProps('clientSituations')}
                />
                <div className={`pr-field${errors.paidStatus ? ' has-error' : ''}`} data-field="paidStatus">
                  <label className="pr-field__label" htmlFor="pr-paidStatus">
                    是否有人为您的产品或服务付过费？
                    <span className="pr-field__required">必填</span>
                  </label>
                  <select
                    id="pr-paidStatus"
                    className="pr-input pr-select"
                    value={questionnaire.paidStatus}
                    aria-invalid={Boolean(errors.paidStatus)}
                    onChange={(event) => patch('paidStatus', event.target.value as PaidClientStatus)}
                  >
                    <option value="">请选择</option>
                    {PAID_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {errors.paidStatus ? (
                    <p className="pr-field__error" role="alert">
                      {errors.paidStatus}
                    </p>
                  ) : null}
                </div>
                <TextField
                  id="pr-products"
                  label="您目前有哪些产品或服务？未来计划推出哪些？分别处于什么阶段？"
                  hint="可填写多项；每项说明名称、服务对象和阶段。"
                  required
                  multiline
                  rows={3}
                  presets={FIELD_PRESETS.products}
                  onPickPreset={(value) => pickPreset('products', value)}
                  {...fieldProps('products')}
                />
                <TextField
                  id="pr-delivery"
                  label="这些产品或服务如何交付？能解决什么问题、带来什么结果？有哪些结果不能承诺？"
                  hint="可按产品或服务逐项说明交付方式、效果和边界。"
                  required
                  multiline
                  rows={3}
                  {...fieldProps('delivery')}
                />
                <fieldset className={`pr-field pr-fieldset${errors.accountGoals ? ' has-error' : ''}`} data-field="accountGoals">
                  <legend className="pr-field__label">
                    您希望账号优先实现什么目标？
                    <span className="pr-field__required">必填</span>
                  </legend>
                  <p className="pr-field__hint">可多选；这里的选择只影响本页示例展示。</p>
                  <div className="pr-check-grid">
                    {ACCOUNT_GOAL_OPTIONS.map((option) => {
                      const checked = questionnaire.accountGoals.includes(option.value)
                      return (
                        <label key={option.value} className={`pr-check${checked ? ' is-checked' : ''}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => toggleGoal(option.value, event.target.checked)}
                          />
                          <span>{option.label}</span>
                        </label>
                      )
                    })}
                  </div>
                  {errors.accountGoals ? (
                    <p className="pr-field__error" role="alert">
                      {errors.accountGoals}
                    </p>
                  ) : null}
                </fieldset>
                <OptionalGroup>
                  <TextField
                    id="pr-paidNotes"
                    label="付费情况补充"
                    hint="可补充购买原因、付费方式或客单价范围。"
                    multiline
                    rows={2}
                    {...fieldProps('paidNotes')}
                  />
                  <TextField
                    id="pr-revenueNotes"
                    label="未来主要通过什么方式获得收入？"
                    hint="可补充收入方式或计划。"
                    multiline
                    rows={2}
                    {...fieldProps('revenueNotes')}
                  />
                </OptionalGroup>
              </div>
            ) : null}

            {safeStep === 2 ? (
              <div className="pr-form-step" data-step="method">
                <OptionalGroup>
                  <TextField
                    id="pr-methods"
                    label="您有反复使用的工作方法、流程、工具或判断原则吗？"
                    hint="说明方法是什么、在什么场景下使用。"
                    multiline
                    rows={3}
                    {...fieldProps('methods')}
                  />
                  <TextField
                    id="pr-competitors"
                    label="针对客户面临的问题，您知道有哪些竞品或替代服务？"
                    hint="可填写多个名称或服务类型，并说明其解决方式。"
                    multiline
                    rows={3}
                    {...fieldProps('competitors')}
                  />
                  <TextField
                    id="pr-differentiation"
                    label="您认为自己能提供哪些真实不同？这些不同对客户有什么帮助？"
                    hint="可填写多项，并结合实际做法或客户反馈说明。"
                    multiline
                    rows={3}
                    {...fieldProps('differentiation')}
                  />
                </OptionalGroup>
              </div>
            ) : null}

            {safeStep === 3 ? (
              <div className="pr-form-step" data-step="account">
                <TextField
                  id="pr-platforms"
                  label="您计划经营哪些平台？如果已有账号，请填写账号名称和简介。"
                  hint="可一并填写平台、账号名称、当前简介，以及希望保留或避免使用的词。"
                  required
                  multiline
                  rows={3}
                  presets={FIELD_PRESETS.platforms}
                  onPickPreset={(value) => pickPreset('platforms', value)}
                  {...fieldProps('platforms')}
                />
                <fieldset className={`pr-field pr-fieldset${errors.keyword1 || errors.keyword2 || errors.keyword3 ? ' has-error' : ''}`} data-field="keywords">
                  <legend className="pr-field__label">
                    您希望别人如何记住您？请用 3 个词描述自己。
                    <span className="pr-field__required">必填</span>
                  </legend>
                  <div className="pr-keywords">
                    <input
                      className="pr-input"
                      aria-label="关键词一"
                      placeholder="关键词一"
                      value={questionnaire.keyword1}
                      aria-invalid={Boolean(errors.keyword1)}
                      onChange={(event) => patch('keyword1', event.target.value)}
                    />
                    <input
                      className="pr-input"
                      aria-label="关键词二"
                      placeholder="关键词二"
                      value={questionnaire.keyword2}
                      aria-invalid={Boolean(errors.keyword2)}
                      onChange={(event) => patch('keyword2', event.target.value)}
                    />
                    <input
                      className="pr-input"
                      aria-label="关键词三"
                      placeholder="关键词三"
                      value={questionnaire.keyword3}
                      aria-invalid={Boolean(errors.keyword3)}
                      onChange={(event) => patch('keyword3', event.target.value)}
                    />
                  </div>
                  <p className="pr-field__hint">填写三个关键词，可简要说明原因。</p>
                  <textarea
                    className="pr-input pr-textarea"
                    rows={2}
                    aria-label="关键词说明"
                    placeholder="例如：希望别人想用 AI 提效、做增长时能想到四海"
                    value={questionnaire.keywordNotes}
                    onChange={(event) => patch('keywordNotes', event.target.value)}
                  />
                  {errors.keyword1 || errors.keyword2 || errors.keyword3 ? (
                    <p className="pr-field__error" role="alert">
                      请把三个关键词都填上。
                    </p>
                  ) : null}
                </fieldset>
                <TextField
                  id="pr-contentThemes"
                  label="哪些主题和内容形式是您愿意长期经营的？哪些形式不适合您？"
                  hint="填写主题、适合的形式、不适合的形式。"
                  required
                  multiline
                  rows={3}
                  presets={FIELD_PRESETS.contentThemes}
                  onPickPreset={(value) => pickPreset('contentThemes', value)}
                  {...fieldProps('contentThemes')}
                />
                <TextField
                  id="pr-personaRedlines"
                  label="人设方面有哪些身份、资历或经历不能被包装或暗示？"
                  hint="例如不能假装专家、不能虚构经历。"
                  required
                  multiline
                  rows={2}
                  {...fieldProps('personaRedlines')}
                />
                <TextField
                  id="pr-contentRedlines"
                  label="内容方面有哪些话题、信息或宣传承诺不能出现？"
                  hint="例如不能公开的信息、不能作出的效果承诺。"
                  required
                  multiline
                  rows={2}
                  {...fieldProps('contentRedlines')}
                />
                <TextField
                  id="pr-styleRedlines"
                  label="您不希望内容使用哪些语气或风格表现方式？"
                  hint="例如说教、攻击性、夸张、贩卖焦虑。"
                  required
                  multiline
                  rows={2}
                  {...fieldProps('styleRedlines')}
                />
                <OptionalGroup>
                  <TextField
                    id="pr-signatureStory"
                    label="有没有一段经历、一句常说的话或一个观点能代表您的做事方式？"
                    hint="可填写经历或观点，并选择公开意愿。"
                    multiline
                    rows={2}
                    {...fieldProps('signatureStory')}
                  />
                  <div className="pr-field">
                    <label className="pr-field__label" htmlFor="pr-shareWillingness">
                      是否愿意公开分享？
                    </label>
                    <select
                      id="pr-shareWillingness"
                      className="pr-input pr-select"
                      value={questionnaire.shareWillingness}
                      onChange={(event) => patch('shareWillingness', event.target.value as ShareWillingness)}
                    >
                      <option value="">请选择</option>
                      {SHARE_WILLINGNESS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </OptionalGroup>
              </div>
            ) : null}
          </>
        )}
      </div>

      <footer className="pr-form-foot">
        <div className="pr-form-foot__left">
          <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" disabled={busy} onClick={handleTryExample}>
            <Sparkles size={14} aria-hidden="true" />
            {mode === 'simple' ? '填入示例资料' : '填入示例问卷'}
          </button>
          <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" disabled={busy} onClick={handleSaveDraft}>
            保存草稿
          </button>
        </div>
        <div className="pr-form-foot__right">
          {safeStep > 0 ? (
            <button
              type="button"
              className="pr-btn pr-btn--ghost pr-btn--sm"
              onClick={() => {
                setFormError('')
                onStepChange(safeStep - 1)
              }}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              上一步
            </button>
          ) : null}
          {!isLast ? (
            <button type="button" className="pr-btn pr-btn--primary" disabled={busy} onClick={handleNext}>
              下一步
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="pr-btn pr-btn--primary" disabled={busy} onClick={handleSubmit}>
              <Sparkles size={15} aria-hidden="true" />
              生成示例方案
            </button>
          )}
        </div>
      </footer>
    </section>
  )
}

export default PersonaFormPanel
