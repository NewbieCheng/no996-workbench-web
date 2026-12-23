import { StudioActionBar } from '../../shared/studio-ui.tsx'
import {
  PACKAGING_FIELDS,
  PACKAGING_IDS,
  PACKAGING_LABELS,
  POSITIONING_FIELDS,
  POSITIONING_IDS,
  POSITIONING_LABELS,
} from '../options.ts'
import type { PackagingId, PersonaProfile, PositioningId } from '../types.ts'
import { ContextDetails, FieldList } from './fields.tsx'

export function PersonaSelectView({
  draft,
  positioning,
  packaging,
  onPickPositioning,
  onPickPackaging,
  onBack,
  onSaveDraft,
  saveDisabled,
  saveButtonLabel,
}: {
  readonly draft: PersonaProfile
  readonly positioning: PositioningId | ''
  readonly packaging: PackagingId | ''
  readonly onPickPositioning: (id: PositioningId) => void
  readonly onPickPackaging: (id: PackagingId) => void
  readonly onBack: () => void
  readonly onSaveDraft: () => void
  readonly saveDisabled: boolean
  readonly saveButtonLabel: string
}) {
  const canSave = Boolean(positioning && packaging)
  const pickedPositioning = positioning ? POSITIONING_LABELS[positioning] : null
  const pickedPackaging = packaging ? PACKAGING_LABELS[packaging] : null
  const positioningFields = POSITIONING_FIELDS.map((label) => {
    const value =
      label === '基础身份'
        ? draft.occupation || draft.role
        : label === '核心优势'
          ? draft.strengths
          : label === '精准用户'
            ? draft.audiences || draft.targetClients
            : label === '核心需求'
              ? draft.clientPainPoints
              : label === '细分赛道'
                ? draft.industry
                : label === '差异化价值'
                  ? draft.differentiation
                  : label === '产品承接'
                    ? draft.products || draft.primaryBusiness
                    : label === '一句话专业定位'
                      ? draft.primaryBusiness
                      : label === '三个人格标签'
                        ? draft.desiredImage
                        : ''
    return { label, value }
  })
  const packagingFields = PACKAGING_FIELDS.map((label) => ({
    label,
    value: label === '账号昵称建议' ? draft.publicName : label === '账号简介' ? draft.primaryBusiness : '',
  }))
  return (
    <section className="persona-select" aria-label="选定主定位与账号包装">
      <header className="persona-select__head">
        <div className="persona-select__head-copy">
          <h2>选定主定位与账号包装</h2>
          <p>两组各选一项，组成你的账号卡。</p>
        </div>
        <button type="button" className="persona-btn persona-btn--ghost persona-btn--sm" onClick={onBack}>
          改问卷
        </button>
      </header>

      <ContextDetails draft={draft} />

      <fieldset className="persona-select-group">
        <legend>
          <span className="persona-select-group__step">1</span>
          定位方案
        </legend>
        <div className="persona-select-list" role="radiogroup" aria-label="定位方案">
          {POSITIONING_IDS.map((id) => {
            const selected = positioning === id
            return (
              <label key={id} className={`persona-select-option${selected ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="restored-positioning"
                  checked={selected}
                  onChange={() => onPickPositioning(id)}
                />
                <span className="persona-select-option__mark" aria-hidden="true" />
                <span className="persona-select-option__body">
                  <span className="persona-select-option__title">
                    方案 {id} · {POSITIONING_LABELS[id]}
                  </span>
                  <span className="persona-select-option__lead">
                    {positioningFields[8]?.value.trim() || '一句话专业定位：待补充或采用 AI 候选'}
                  </span>
                  {selected ? (
                    <span className="persona-select-option__detail">
                      <FieldList fields={positioningFields} />
                    </span>
                  ) : null}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="persona-select-group">
        <legend>
          <span className="persona-select-group__step">2</span>
          账号包装
        </legend>
        <div className="persona-select-list" role="radiogroup" aria-label="账号包装">
          {PACKAGING_IDS.map((id) => {
            const selected = packaging === id
            return (
              <label key={id} className={`persona-select-option${selected ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="restored-packaging"
                  checked={selected}
                  onChange={() => onPickPackaging(id)}
                />
                <span className="persona-select-option__mark" aria-hidden="true" />
                <span className="persona-select-option__body">
                  <span className="persona-select-option__title">{PACKAGING_LABELS[id]}</span>
                  <span className="persona-select-option__lead">
                    {packagingFields[1]?.value.trim() || '账号简介：待补充或采用 AI 候选'}
                  </span>
                  {selected ? (
                    <span className="persona-select-option__detail">
                      <FieldList fields={packagingFields} />
                    </span>
                  ) : null}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <StudioActionBar className="persona-select__foot">
        <div className="persona-select__picks" aria-live="polite">
          {pickedPositioning || pickedPackaging ? (
            <>
              {pickedPositioning ? (
                <span className="persona-select__chip">定位 · {pickedPositioning}</span>
              ) : null}
              {pickedPackaging ? (
                <span className="persona-select__chip">包装 · {pickedPackaging}</span>
              ) : null}
            </>
          ) : (
            <span className="persona-select__picks-hint">先选定位，再选包装</span>
          )}
        </div>
        <div className="persona-select__actions">
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            disabled={saveDisabled}
            title={saveDisabled ? '当前未连接业务存储或正在保存' : '保存为当前空间的创作草稿历史，不写入知识库或正式档案'}
            onClick={onSaveDraft}
          >
            {saveButtonLabel}
          </button>
        </div>
      </StudioActionBar>
      {canSave ? (
        <p className="persona-select__saveHint" role="status">
          已记录本地意向：方案 {positioning} · {POSITIONING_LABELS[positioning as PositioningId]} /{' '}
          {PACKAGING_LABELS[packaging as PackagingId]}。只保存在本页创作草稿中，不写入知识库或正式档案。
        </p>
      ) : null}
    </section>
  )
}
