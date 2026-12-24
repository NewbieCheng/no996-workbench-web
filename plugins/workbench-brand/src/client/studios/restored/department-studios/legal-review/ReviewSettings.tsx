import { Button, Checkbox, CheckboxGroup, Chip, Select, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { StudioSection } from '../../shared/studio-ui.tsx'
import { categories, channels, type Form, type Update } from './model.ts'
import { ProductPicker } from './ProductPicker.tsx'
import type { Engine } from './review-engine.ts'

type Props = {
  form: Form
  update: Update
  engine: Engine
  start: () => void
}

const SCOPE_OPTIONS = [
  { value: 'platformCheck', label: '平台内容合规' },
  { value: 'adCheck', label: '广告营销合规' },
]

export function ReviewSettings({ form, update, engine, start }: Props) {
  const { selected, product, category } = form
  const enabled = engine.health()
  const why = engine.reason(engine.original)
  const mismatch = product && ![category, engine.identity(), categories[0]].includes(product[1])

  function field(key: 'format' | 'purpose' | 'category' | 'legal', label: string, values: string[]) {
    return (
      <Select
        id={key}
        variant="field"
        label={label}
        ariaLabel={label}
        value={form[key]}
        options={values.map((value) => ({ value, label: value }))}
        onChange={(value) => update({ [key]: value })}
      />
    )
  }

  const scopeValue = [
    ...(form.platformCheck ? ['platformCheck'] : []),
    ...(form.adCheck ? ['adCheck'] : []),
  ]

  return (
    <StudioSection title="发布信息">
      <div className="dept-stack">
        <CheckboxGroup
          id="platforms"
          label="发布到哪里？可多选"
          layout="grid"
          columns={3}
          options={channels.slice(0, 3).map((name, index) => ({ value: String(index), label: name }))}
          value={selected.filter((index) => index < 3).map((index) => String(index))}
          onChange={(values) => update({ selected: [...values].map((value) => Number(value)).sort((a, b) => a - b) })}
        />
        <div className="dept-fields-grid">
          {field('format', '内容形式', ['图文笔记', '短视频口播', '直播话术', '商品详情页'])}
          {field('purpose', '发布场景', ['产品推广', '日常分享', '健康科普', '商业合作'])}
        </div>
        <CheckboxGroup
          id="dept-scope"
          label="审核范围"
          layout="row"
          options={SCOPE_OPTIONS}
          value={scopeValue}
          onChange={(values) =>
            update({
              platformCheck: values.includes('platformCheck'),
              adCheck: values.includes('adCheck'),
            })
          }
        />
        <section id="healthBox" className="dept-health-box">
          <div className="dept-row dept-row-tight">
            <Checkbox
              id="medical"
              name="scope"
              label="大健康专项审核"
              checked={enabled}
              containerClassName="dept-health-check"
              onChange={(checked) => update({ manualHealth: checked ? true : why ? false : null })}
            />
            <Chip tone={enabled ? 'ok' : why ? 'warn' : 'neutral'}>
              {enabled ? (form.manualHealth ? '手动开启' : '自动开启') : why ? '已跳过' : '可选'}
            </Chip>
          </div>
          <p className="dept-hint-text" aria-live="polite">
            {enabled
              ? why || '专项检查功效、研究证据和适用人群。'
              : why
                ? why + '，本次将跳过专项审核。'
                : '检查产品功效、疾病宣称、科研依据与医疗背书。'}
          </p>
          {enabled && (
            <>
              {field('category', '产品类别', categories)}
              {['药食同源食品', '营养补充剂'].includes(category) &&
                field('legal', '包装标明的法定类别', ['类别待确认', '普通食品', '保健食品', '其他健康产品'])}
              <p className={mismatch ? 'dept-error-text' : 'dept-hint-text'}>
                {mismatch ? '类别与产品资料不一致，请核对后再提交。' : engine.healthGuide()}
              </p>
              <details className="dept-details-block">
                <summary>查看专项检查项</summary>
                <small className="dept-hint-text">
                  疾病与疗效、保健功能、食药物质、原料与成品、研究数据、专业背书、体验对比、安全和适用人群。审批文件与提示语由人工核对。
                </small>
              </details>
            </>
          )}
        </section>
        <ProductPicker product={product} update={update} />
        <details className="dept-details-block" id="material">
          <summary>补充标签、批准功能或其他依据（选填）</summary>
          <TextArea
            id="notes"
            rows={3}
            aria-label="产品依据或备注"
            value={form.notes}
            onChange={(event) => update({ notes: event.target.value })}
          />
        </details>
        {!enabled && !form.platformCheck && !form.adCheck && (
          <p className="dept-error-text" id="scope" role="alert">
            请至少选择一项审核范围。
          </p>
        )}
        <div className="dept-full-width">
          <Button variant="primary" id="start" onClick={start}>
            开始审核　→
          </Button>
        </div>
        <p className="dept-note-text">本地预审不上传、不保存。刷新后清空。</p>
      </div>
    </StudioSection>
  )
}
