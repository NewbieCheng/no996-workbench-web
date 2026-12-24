import { Button, Checkbox, Select, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { categories, channels, type Form, type Update } from './model.ts'
import { ProductPicker } from './ProductPicker.tsx'
import type { Engine } from './review-engine.ts'

type Props = {
  form: Form
  update: Update
  engine: Engine
  start: () => void
}

export function ReviewSettings({ form, update, engine, start }: Props) {
  const { selected, product, category } = form
  const enabled = engine.health()
  const why = engine.reason(engine.original)
  const mismatch = product && ![category, engine.identity(), categories[0]].includes(product[1])

  function field(key: 'format' | 'purpose' | 'category' | 'legal', label: string, values: string[]) {
    return (
      <div className="field">
        <Select
          id={key}
          variant="field"
          label={label}
          ariaLabel={label}
          value={form[key]}
          options={values.map((value) => ({ value, label: value }))}
          onChange={(value) => update({ [key]: value })}
        />
      </div>
    )
  }

  return (
    <section className="box">
      <h2 className="box-title">发布信息</h2>
      <div className="field">
        <div className="label">发布到哪里？　可多选</div>
        <div id="platforms" className="platforms">
          {channels.slice(0, 3).map((name, index) => (
            <Button
              key={name}
              className="platform-option"
              variant="outline"
              data-channel={index}
              aria-pressed={selected.includes(index)}
              onClick={() =>
                update({ selected: selected.includes(index) ? selected.filter((n) => n !== index) : [...selected, index] })
              }
            >
              {name}
            </Button>
          ))}
        </div>
      </div>
      <div className="fields">
        {field('format', '内容形式', ['图文笔记', '短视频口播', '直播话术', '商品详情页'])}
        {field('purpose', '发布场景', ['产品推广', '日常分享', '健康科普', '商业合作'])}
      </div>
      <div className="scopeTitle">审核范围</div>
      <div className="scopeOptions">
        <Checkbox
          id="platformCheck"
          name="scope"
          label="平台内容合规"
          checked={form.platformCheck}
          onChange={(checked) => update({ platformCheck: checked })}
        />
        <Checkbox
          id="adCheck"
          name="scope"
          label="广告营销合规"
          checked={form.adCheck}
          onChange={(checked) => update({ adCheck: checked })}
        />
      </div>
      <section id="healthBox" className={enabled ? 'enabled' : ''}>
        <div className="row health-head">
          <Checkbox
            id="medical"
            name="scope"
            label="大健康专项审核"
            checked={enabled}
            containerClassName="health-check"
            onChange={(checked) => update({ manualHealth: checked ? true : why ? false : null })}
          />
          <span className="pill end">
            {enabled ? (form.manualHealth ? '手动开启' : '自动开启') : why ? '已跳过' : '可选'}
          </span>
        </div>
        <p className="health-description" aria-live="polite">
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
            <p className={mismatch ? 'health-guide danger' : 'health-guide'}>
              {mismatch ? '类别与产品资料不一致，请核对后再提交。' : engine.healthGuide()}
            </p>
            <details className="health-details">
              <summary>查看专项检查项</summary>
              <small className="review-small">
                疾病与疗效、保健功能、食药物质、原料与成品、研究数据、专业背书、体验对比、安全和适用人群。审批文件与提示语由人工核对。
              </small>
            </details>
          </>
        )}
      </section>
      <ProductPicker product={product} update={update} />
      <details className="field" id="material">
        <summary>补充标签、批准功能或其他依据（选填）</summary>
        <TextArea
          id="notes"
          rows={3}
          aria-label="产品依据或备注"
          value={form.notes}
          onChange={(event) => update({ notes: event.target.value })}
          textareaClassName="notes-textarea"
        />
      </details>
      <div className="checkline" id="scope">
        {!enabled && !form.platformCheck && !form.adCheck ? '请至少选择一项审核范围。' : ''}
      </div>
      <Button variant="primary" id="start" className="wide" onClick={start}>
        开始审核　→
      </Button>
      <p className="note">本地预审不上传、不保存。刷新后清空。</p>
    </section>
  )
}
