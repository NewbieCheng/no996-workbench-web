import { useState } from 'react'
import { ListOrdered, PanelLeftClose, Star } from 'lucide-react'
import {
  ACCOUNT_CARD_MODULES,
  ADVANCED_STEPS,
  MODULE_META,
  PACKAGING_LABELS,
  POSITIONING_LABELS,
  SIMPLE_WIZARD_STEPS,
  packagingNameOf,
  parseMainProfile,
  positioningNameOf,
  questionnairePreviewFields,
  questionnaireProgress,
  type PersonaMode,
  type PersonaQuestionnaire,
  type PersonaRecord,
  type PersonaWorkPhase,
} from './model.ts'

export interface PersonaPreviewPanelProps {
  phase: PersonaWorkPhase
  questionnaire: PersonaQuestionnaire
  mode: PersonaMode
  step: number
  record: PersonaRecord | null
  isDefault: boolean
  onCollapse: () => void
  onSetDefault?: () => void
}

/**
 * 工作台左侧预览：
 * - 问卷阶段：账号卡预览（摘要 / 进度 / 已填字段）
 * - 示例生成阶段：生成过程提示
 * - 主档阶段：档案目录导航（可点击跳转 5 个模块）
 */
export function PersonaPreviewPanel({
  phase,
  questionnaire,
  mode,
  step,
  record,
  isDefault,
  onCollapse,
  onSetDefault,
}: PersonaPreviewPanelProps) {
  const [activeSection, setActiveSection] = useState('advantages')

  const progress = questionnaireProgress(questionnaire, mode)
  const fields = questionnairePreviewFields(questionnaire, mode)
  const steps = mode === 'simple' ? SIMPLE_WIZARD_STEPS : ADVANCED_STEPS
  const stepHint = steps[Math.min(step, steps.length - 1)]?.label
  const displayTitle =
    questionnaire.publicName.trim() || questionnaire.role.trim() || questionnaire.occupation.trim() || '未命名账号'
  const displayTag =
    mode === 'simple'
      ? questionnaire.industry.trim() || '待填写行业'
      : questionnaire.occupation.trim() || questionnaire.industry.trim() || '待填写职业身份'

  if (phase === 'select') return null

  if (phase === 'profile' && record) {
    const parsed = parseMainProfile(record.content)
    const positioningLabel = record.selectedPositioning
      ? POSITIONING_LABELS[record.selectedPositioning]
      : parsed?.positioning.title.split('｜')[1] || positioningNameOf(record)
    const packagingLabel = record.selectedPackaging
      ? PACKAGING_LABELS[record.selectedPackaging]
      : parsed?.packaging.title.split('｜')[1] || packagingNameOf(record)

    function scrollToSection(moduleId: string) {
      setActiveSection(moduleId)
      const element = document.getElementById(`pr-module-${moduleId}`)
      if (element && typeof element.scrollIntoView === 'function') {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }

    return (
      <section className="pr-preview-card pr-toc" data-testid="persona-preview-toc" aria-label="档案目录导航">
        <header className="pr-preview-card__head">
          <div className="pr-preview-card__title-row">
            <span className="pr-preview-card__title">
              <ListOrdered size={15} aria-hidden="true" />
              档案目录导航
            </span>
            <button
              type="button"
              className="pr-icon-btn"
              aria-label="收起预览"
              title="收起预览"
              onClick={onCollapse}
            >
              <PanelLeftClose size={15} aria-hidden="true" />
            </button>
          </div>
          <p className="pr-preview-card__lead">点击章节快速跳转定位并查阅或编辑详情</p>
        </header>

        <div className="pr-toc__overview">
          <div className="pr-toc__overview-item">
            <span>主定位</span>
            <strong>{positioningLabel}</strong>
          </div>
          <div className="pr-toc__overview-item">
            <span>表达风格</span>
            <strong>{packagingLabel}</strong>
          </div>
        </div>

        <nav className="pr-toc__list" aria-label="人设文档目录">
          {ACCOUNT_CARD_MODULES.map((moduleId) => {
            const isActive = activeSection === moduleId
            return (
              <button
                key={moduleId}
                type="button"
                className={`pr-toc__item${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'true' : undefined}
                onClick={() => scrollToSection(moduleId)}
              >
                <span className="pr-toc__num">{MODULE_META[moduleId].number}</span>
                <span className="pr-toc__label">{MODULE_META[moduleId].label}</span>
              </button>
            )
          })}
        </nav>

        <p className="pr-preview-card__foot-note">
          本页为 UI 参考：目录跳转只作用于当前页面，不会读取真实档案。
        </p>
      </section>
    )
  }

  return (
    <section className="pr-preview-card" data-testid="persona-preview-card" aria-label="账号卡预览">
      <header className="pr-preview-card__head">
        <div className="pr-preview-card__title-row">
          <span className="pr-preview-card__title">账号卡预览</span>
          <button
            type="button"
            className="pr-icon-btn"
            aria-label="收起预览"
            title="收起预览"
            onClick={onCollapse}
          >
            <PanelLeftClose size={15} aria-hidden="true" />
          </button>
        </div>
        <div className="pr-preview-card__badges">
          {isDefault ? <span className="pr-badge pr-badge--default">默认</span> : null}
          <span className="pr-badge pr-badge--demo">示例</span>
        </div>
      </header>

      <div className="pr-preview-card__summary">
        <p className="pr-preview-card__summary-title">{displayTitle}</p>
        <div className="pr-preview-card__summary-meta">
          <span className="pr-preview-card__tag">{displayTag}</span>
          <span
            className="pr-preview-card__progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.filled}
            aria-label={`已填写 ${progress.filled} / ${progress.total} 项`}
          >
            已填写 {progress.filled} / {progress.total} 项
          </span>
        </div>
      </div>

      {phase === 'generating' ? (
        <div className="pr-preview-card__generating" data-testid="persona-preview-generating">
          <p className="pr-preview-card__step-hint">当前步骤：示例生成中</p>
          <ul className="pr-preview-card__stages">
            <li className="is-done">读取问卷</li>
            <li className="is-done">归纳定位</li>
            <li className="is-active">形成候选方案</li>
          </ul>
          <p className="pr-preview-card__foot-note">这里只是界面演示，不会调用模型；点击右侧按钮载入预置示例。</p>
        </div>
      ) : (
        <>
          {stepHint ? <p className="pr-preview-card__step-hint">当前步骤：{stepHint}</p> : null}
          <dl className="pr-preview-card__fields">
            {fields.map((field) => (
              <div key={field.id} className="pr-preview-card__field">
                <dt>{field.label}</dt>
                <dd className={field.value ? undefined : 'is-empty'}>{field.value || '待填写'}</dd>
              </div>
            ))}
          </dl>
          {record && !isDefault && onSetDefault ? (
            <footer className="pr-preview-card__footer">
              <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={onSetDefault}>
                <Star size={13} aria-hidden="true" />
                设为默认
              </button>
            </footer>
          ) : null}
        </>
      )}
    </section>
  )
}

export default PersonaPreviewPanel
