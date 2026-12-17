import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Save } from 'lucide-react'
import {
  PACKAGING_FIELDS,
  PACKAGING_IDS,
  PACKAGING_LABELS,
  POSITIONING_FIELDS,
  POSITIONING_IDS,
  POSITIONING_LABELS,
  fieldValue,
  parseAccountCard,
  type NamedFieldBlock,
  type PackagingId,
  type PositioningId,
} from './model.ts'

export interface PersonaSelectPanelProps {
  markdown: string
  initialPositioning?: PositioningId
  initialPackaging?: PackagingId
  onSave: (positioning: PositioningId, packaging: PackagingId) => void
  onBack: () => void
}

function FieldList({ block, fields }: { block: NamedFieldBlock; fields: readonly string[] }) {
  return (
    <dl className="pr-select-fields">
      {fields.map((label) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{fieldValue(block, label) || '待补充'}</dd>
        </div>
      ))}
    </dl>
  )
}

function ContextDetails({
  advantages,
  audience,
  redlines,
}: {
  advantages: NamedFieldBlock
  audience: NamedFieldBlock
  redlines: NamedFieldBlock
}) {
  return (
    <details className="pr-select-context">
      <summary>查看上下文：人物优势 / 目标人群与需求 / 表达红线</summary>
      <div className="pr-select-context__body">
        <section>
          <h3>人物优势</h3>
          <dl className="pr-select-fields">
            {advantages.fields.map((field) => (
              <div key={field.label}>
                <dt>{field.label}</dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h3>目标人群与需求</h3>
          <dl className="pr-select-fields">
            {audience.fields.map((field) => (
              <div key={field.label}>
                <dt>{field.label}</dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h3>表达红线</h3>
          <dl className="pr-select-fields">
            {redlines.fields.map((field) => (
              <div key={field.label}>
                <dt>{field.label}</dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </details>
  )
}

/**
 * 候选方案选择：从示例候选 Markdown 中选 1 套定位 + 1 套表达风格，再保存为人设主档。
 */
export function PersonaSelectPanel({
  markdown,
  initialPositioning,
  initialPackaging,
  onSave,
  onBack,
}: PersonaSelectPanelProps) {
  const [positioning, setPositioning] = useState<PositioningId | ''>(initialPositioning ?? '')
  const [packaging, setPackaging] = useState<PackagingId | ''>(initialPackaging ?? '')
  const parsed = useMemo(() => parseAccountCard(markdown), [markdown])

  if (!parsed) {
    return (
      <section className="pr-select" data-testid="persona-select" aria-label="选择主定位与表达风格">
        <header className="pr-select__head">
          <div>
            <span className="pr-eyebrow">候选方案</span>
            <h2 className="pr-card-title">还没有可选的候选方案</h2>
            <p className="pr-card-lead">当前记录没有候选 Markdown，可以返回问卷并重新运行一次示例生成。</p>
          </div>
          <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={onBack}>
            <ArrowLeft size={14} aria-hidden="true" />
            返回问卷
          </button>
        </header>
        <div className="pr-empty pr-empty--inline">
          <p>候选方案为空。这是示例空态：不会从网络或旧版服务读取任何内容。</p>
        </div>
      </section>
    )
  }

  const canSave = Boolean(positioning && packaging)
  const pickedPositioning = positioning ? POSITIONING_LABELS[positioning] : null
  const pickedPackaging = packaging ? PACKAGING_LABELS[packaging] : null

  return (
    <section className="pr-select" data-testid="persona-select" aria-label="选择主定位与表达风格">
      <header className="pr-select__head">
        <div>
          <span className="pr-eyebrow">第 2 步 · 选定主档</span>
          <h2 className="pr-card-title">选择主定位与表达风格</h2>
          <p className="pr-card-lead">
            下面是示例候选方案。先选 1 套主定位，再选 1 套表达风格，保存后会生成一份可继续编辑的人设主档。
          </p>
        </div>
        <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" onClick={onBack}>
          <ArrowLeft size={14} aria-hidden="true" />
          返回编辑问卷
        </button>
      </header>

      <ContextDetails advantages={parsed.advantages} audience={parsed.audience} redlines={parsed.redlines} />

      <fieldset className="pr-select-group">
        <legend>
          <span className="pr-select-group__step">1</span>
          选择主定位
        </legend>
        <div className="pr-select-list" role="radiogroup" aria-label="选择主定位">
          {POSITIONING_IDS.map((id) => {
            const selected = positioning === id
            return (
              <label key={id} className={`pr-select-option${selected ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="pr-positioning"
                  checked={selected}
                  onChange={() => setPositioning(id)}
                />
                <span className="pr-select-option__mark" aria-hidden="true" />
                <span className="pr-select-option__body">
                  <span className="pr-select-option__title">
                    方案 {id} · {POSITIONING_LABELS[id]}
                  </span>
                  <span className="pr-select-option__lead">
                    {fieldValue(parsed.positioning[id], '一句话专业定位') || '（示例缺少一句话定位）'}
                  </span>
                  {selected ? (
                    <span className="pr-select-option__detail">
                      <FieldList block={parsed.positioning[id]} fields={POSITIONING_FIELDS} />
                    </span>
                  ) : null}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="pr-select-group">
        <legend>
          <span className="pr-select-group__step">2</span>
          选择表达风格
        </legend>
        <div className="pr-select-list" role="radiogroup" aria-label="选择表达风格">
          {PACKAGING_IDS.map((id) => {
            const selected = packaging === id
            return (
              <label key={id} className={`pr-select-option${selected ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="pr-packaging"
                  checked={selected}
                  onChange={() => setPackaging(id)}
                />
                <span className="pr-select-option__mark" aria-hidden="true" />
                <span className="pr-select-option__body">
                  <span className="pr-select-option__title">{PACKAGING_LABELS[id]}</span>
                  <span className="pr-select-option__lead">
                    {fieldValue(parsed.packaging[id], '账号简介') || '（示例缺少账号简介）'}
                  </span>
                  {selected ? (
                    <span className="pr-select-option__detail">
                      <FieldList block={parsed.packaging[id]} fields={PACKAGING_FIELDS} />
                    </span>
                  ) : null}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <footer className="pr-select__foot">
        <div className="pr-select__picks" aria-live="polite">
          {pickedPositioning || pickedPackaging ? (
            <>
              {pickedPositioning ? (
                <span className="pr-chip">
                  <Check size={12} aria-hidden="true" />
                  主定位：方案 {positioning} · {pickedPositioning}
                </span>
              ) : null}
              {pickedPackaging ? (
                <span className="pr-chip">
                  <Check size={12} aria-hidden="true" />
                  表达风格：{pickedPackaging}
                </span>
              ) : null}
            </>
          ) : (
            <span className="pr-select__picks-hint">请先各选一项：主定位与表达风格缺一不可。</span>
          )}
        </div>
        <button
          type="button"
          className="pr-btn pr-btn--primary"
          disabled={!canSave}
          onClick={() => {
            if (!positioning || !packaging) return
            onSave(positioning, packaging)
          }}
        >
          <Save size={15} aria-hidden="true" />
          保存主定位与表达风格
        </button>
      </footer>
    </section>
  )
}

export default PersonaSelectPanel
