import { useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, LayoutTemplate, Sparkles } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  DETAIL_DEFAULT_COPY,
  DETAIL_PALETTES,
  DETAIL_SECTIONS,
  DETAIL_SELLING_POINTS,
  DETAIL_SOURCES,
  DETAIL_SPEC_ROWS,
  DETAIL_STEPS,
  type DetailCopyKey,
  type DetailSectionId,
} from './data.ts'
import { toggleFlag } from './model.ts'
import { CitrusArt } from './art.tsx'
import { CardHead, GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'
import { Input, Pressable, TextArea } from '../../../../shared/workbench-ui/client/ui.tsx'

type DetailCopyState = Record<DetailCopyKey, string>
type DetailPaletteId = 'citrus' | 'aqua' | 'apricot'

function initialSources(): Record<string, boolean> {
  return { product: true, selling: true, brand: true, art: true }
}

function initialSections(): Record<string, boolean> {
  return { hero: true, texture: true, spec: true }
}

function initialSelling(): Record<string, boolean> {
  return { citrus: true, bubble: true, ice: false }
}

export function DetailPage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(props.notify)
  const [step, setStep] = useState(0)
  const [sources, setSources] = useState<Record<string, boolean>>(initialSources)
  const [sections, setSections] = useState<Record<string, boolean>>(initialSections)
  const [selling, setSelling] = useState<Record<string, boolean>>(initialSelling)
  const [palette, setPalette] = useState<DetailPaletteId>('citrus')
  const [copy, setCopy] = useState<DetailCopyState>(() => ({ ...DETAIL_DEFAULT_COPY }))

  const currentStep = DETAIL_STEPS[step] ?? DETAIL_STEPS[0]
  const activeSections = DETAIL_SECTIONS.filter((section) => sections[section.id])
  const paletteInfo = DETAIL_PALETTES.find((item) => item.id === palette) ?? DETAIL_PALETTES[0]
  const activeSelling = DETAIL_SELLING_POINTS.filter((item) => selling[item.id])

  const goStep = (next: number) => {
    const bounded = Math.max(0, Math.min(DETAIL_STEPS.length - 1, next))
    const info = DETAIL_STEPS[bounded]
    setStep(bounded)
    say(`已切换到第 ${bounded + 1} 步「${info.label}」：${info.hint}（页内步骤切换，不保存到服务端）。`, 'info')
  }

  const updateCopy = (key: DetailCopyKey, value: string) => {
    setCopy((previous) => ({ ...previous, [key]: value }))
  }

  const toggleSource = (id: string, label: string) => {
    const next = !sources[id]
    setSources((previous) => toggleFlag(previous, id))
    say(`资料项「${label}」已${next ? '加入' : '移出'}本次示例范围（仅页内示意，不读取真实知识库）。`, 'info')
  }

  const toggleSection = (id: DetailSectionId, label: string) => {
    const next = !sections[id]
    setSections((previous) => toggleFlag(previous, id))
    say(`内容段落「${label}」已${next ? '开启' : '关闭'}，右侧预览即时更新（仅页内）。`, 'info')
  }

  const previewFull = () => {
    say(
      `UI 预览：已按当前分屏查看整页样例，共开启 ${activeSections.length} 段。所有画面由页内自绘，不调用模型、不导出图片、不上架。`,
      'ok',
    )
  }

  const next = () => {
    if (step >= DETAIL_STEPS.length - 1) {
      previewFull()
      return
    }
    goStep(step + 1)
  }

  return (
    <PageFrame
      pageId="detail-page"
      label="电商详情页"
      tagline="资料交接 → 内容框架 → 文案 → 分屏 → 预览：每一步都在页内即时反映到右侧样例预览。"
      appearance={props.appearance}
      status={status}
      actions={<span className="media-studios-count-pill">第 {step + 1} / {DETAIL_STEPS.length} 步</span>}
    >
      <ol className="media-studios-stepper" aria-label="电商详情页制作步骤">
        {DETAIL_STEPS.map((item, index) => (
          <li key={item.id}>
            <Pressable
              type="button"
              className={`media-studios-step-btn${index === step ? ' is-active' : ''}${index < step ? ' is-done' : ''}`}
              aria-current={index === step ? 'step' : undefined}
              data-media-studios-detail-step={item.id}
              onClick={() => goStep(index)}
            >
              <span className="media-studios-step-num" aria-hidden="true">{index < step ? <CheckCircle2 size={15} /> : index + 1}</span>
              <span className="media-studios-step-text"><b>{item.label}</b><small>{item.hint}</small></span>
            </Pressable>
          </li>
        ))}
      </ol>

      <div className="media-studios-layout">
        <div className="media-studios-main">
          <section className="media-studios-card media-studios-detail-card">
            <CardHead
              icon={<LayoutTemplate size={17} />}
              title={`${String(step + 1).padStart(2, '0')} · ${currentStep.label}`}
              sub={currentStep.hint}
              extra={<span className="media-studios-tag media-studios-tag--accent">示例草稿 · 页内联动</span>}
            />

            <div className="media-studios-detail-panel" hidden={step !== 0} data-media-studios-detail-panel="handoff">
              <p className="media-studios-panel-lede">勾选本次示例要带上的资料。它们只是页内示例条目，不读取知识库、不上传文件。</p>
              <div className="media-studios-source-list" role="group" aria-label="资料交接清单">
                {DETAIL_SOURCES.map((source) => {
                  const active = Boolean(sources[source.id])
                  return (
                    <Pressable
                      key={source.id}
                      type="button"
                      className="media-studios-source-row"
                      aria-pressed={active}
                      data-media-studios-source={source.id}
                      onClick={() => toggleSource(source.id, source.label)}
                    >
                      <span className="media-studios-source-check" aria-hidden="true">
                        {active ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                      </span>
                      <span className="media-studios-source-copy"><b>{source.label}</b><small>{source.detail}</small></span>
                      <em className="media-studios-tag">{source.tag}</em>
                    </Pressable>
                  )
                })}
              </div>
            </div>

            <div className="media-studios-detail-panel" hidden={step !== 1} data-media-studios-detail-panel="frame">
              <p className="media-studios-panel-lede">选择详情页要展示的段落。关闭的段落在右侧样例预览里会显示为空位，方便检查节奏。</p>
              <div className="media-studios-section-grid" role="group" aria-label="内容框架段落">
                {DETAIL_SECTIONS.map((section) => {
                  const active = Boolean(sections[section.id])
                  return (
                    <Pressable
                      key={section.id}
                      type="button"
                      className="media-studios-section-toggle"
                      aria-pressed={active}
                      data-media-studios-section={section.id}
                      onClick={() => toggleSection(section.id, section.label)}
                    >
                      <span className="media-studios-source-check" aria-hidden="true">
                        {active ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                      </span>
                      <span><b>{section.label}</b><small>{section.detail}</small></span>
                    </Pressable>
                  )
                })}
              </div>
              <p className="media-studios-panel-meta">已开启 {activeSections.length} / {DETAIL_SECTIONS.length} 段 · 仅影响当前页预览</p>
            </div>

            <div className="media-studios-detail-panel" hidden={step !== 2} data-media-studios-detail-panel="copy">
              <p className="media-studios-panel-lede">调整标题与正文，右侧样例会即时更新。修改只保存在当前页，不会写入真实商品或稿件。</p>
              <div className="media-studios-form-grid">
                <label className="media-studios-field">
                  <span className="media-studios-field-head"><span>首屏主标题</span><small>{copy.heroTitle.length} / 12</small></span>
                  <Input className="media-studios-input-shell" inputClassName="media-studios-input" type="text" value={copy.heroTitle} maxLength={12} aria-label="首屏主标题" onChange={(event) => updateCopy('heroTitle', event.target.value)} />
                </label>
                <label className="media-studios-field">
                  <span className="media-studios-field-head"><span>首屏副标题</span><small>{copy.heroSubtitle.length} / 24</small></span>
                  <Input className="media-studios-input-shell" inputClassName="media-studios-input" type="text" value={copy.heroSubtitle} maxLength={24} aria-label="首屏副标题" onChange={(event) => updateCopy('heroSubtitle', event.target.value)} />
                </label>
                <label className="media-studios-field">
                  <span className="media-studios-field-head"><span>卖点分屏标题</span><small>{copy.textureTitle.length} / 12</small></span>
                  <Input className="media-studios-input-shell" inputClassName="media-studios-input" type="text" value={copy.textureTitle} maxLength={12} aria-label="卖点分屏标题" onChange={(event) => updateCopy('textureTitle', event.target.value)} />
                </label>
                <label className="media-studios-field">
                  <span className="media-studios-field-head"><span>规格说明标题</span><small>{copy.specTitle.length} / 12</small></span>
                  <Input className="media-studios-input-shell" inputClassName="media-studios-input" type="text" value={copy.specTitle} maxLength={12} aria-label="规格说明标题" onChange={(event) => updateCopy('specTitle', event.target.value)} />
                </label>
                <label className="media-studios-field media-studios-field--wide">
                  <span className="media-studios-field-head"><span>卖点分屏正文</span><small>{copy.textureBody.length} / 60</small></span>
                  <TextArea className="media-studios-textarea-shell" textareaClassName="media-studios-textarea" rows={2} value={copy.textureBody} maxLength={60} aria-label="卖点分屏正文" onChange={(event) => updateCopy('textureBody', event.target.value)} />
                </label>
                <label className="media-studios-field media-studios-field--wide">
                  <span className="media-studios-field-head"><span>规格说明正文</span><small>{copy.specBody.length} / 60</small></span>
                  <TextArea className="media-studios-textarea-shell" textareaClassName="media-studios-textarea" rows={2} value={copy.specBody} maxLength={60} aria-label="规格说明正文" onChange={(event) => updateCopy('specBody', event.target.value)} />
                </label>
              </div>
            </div>

            <div className="media-studios-detail-panel" hidden={step !== 3} data-media-studios-detail-panel="layout">
              <p className="media-studios-panel-lede">选择卖点图标与首屏色调，预览不同分屏气质。只是页内样式切换，不生成图片。</p>
              <div className="media-studios-field">
                <span className="media-studios-field-head"><span>首屏色调</span><small>当前：{paletteInfo.label}</small></span>
                <div className="media-studios-swatch-row" role="group" aria-label="详情页首屏色调">
                  {DETAIL_PALETTES.map((item) => (
                    <Pressable
                      key={item.id}
                      type="button"
                      className="media-studios-swatch-btn"
                      aria-pressed={palette === item.id}
                      onClick={() => {
                        setPalette(item.id)
                        say(`详情页首屏色调已切换为「${item.label}」（仅页内预览）。`, 'info')
                      }}
                    >
                      <span className="media-studios-swatch" style={{ background: item.id === 'citrus' ? '#c7da95' : item.id === 'aqua' ? '#a7d7d9' : '#f1c98e' }} aria-hidden="true" />
                      {item.label}
                    </Pressable>
                  ))}
                </div>
              </div>
              <div className="media-studios-field">
                <span className="media-studios-field-head"><span>卖点分屏图标</span><small>可多选，仅作标签示意</small></span>
                <div className="media-studios-chip-row" role="group" aria-label="卖点分屏图标">
                  {DETAIL_SELLING_POINTS.map((item) => (
                    <Pressable
                      key={item.id}
                      type="button"
                      className="media-studios-chip"
                      aria-pressed={Boolean(selling[item.id])}
                      onClick={() => {
                        const nextValue = !selling[item.id]
                        setSelling((previous) => toggleFlag(previous, item.id))
                        say(`卖点标签「${item.label}」已${nextValue ? '显示' : '隐藏'}在样例预览中（仅页内）。`, 'info')
                      }}
                    >
                      {item.label}
                    </Pressable>
                  ))}
                </div>
              </div>
            </div>

            <div className="media-studios-detail-panel" hidden={step !== 4} data-media-studios-detail-panel="preview">
              <p className="media-studios-panel-lede">先核对本页配置，再查看右侧整页样例。该样例不是设计成稿，更不会上传或发布。</p>
              <ul className="media-studios-detail-summary">
                <li><span>内容段落</span><b>{activeSections.length > 0 ? activeSections.map((item) => item.label).join('、') : '未开启任何段落'}</b></li>
                <li><span>资料范围</span><b>{DETAIL_SOURCES.filter((item) => sources[item.id]).map((item) => item.label).join('、') || '未选择任何资料'}</b></li>
                <li><span>卖点标签</span><b>{activeSelling.length > 0 ? activeSelling.map((item) => item.label).join('、') : '未选择卖点标签'}</b></li>
                <li><span>首屏色调</span><b>{paletteInfo.label}</b></li>
                <li><span>当前状态</span><b>待预览（示例）</b></li>
              </ul>
              <div className="media-studios-detail-actions">
                <Pressable type="button" className="media-studios-ghost-btn" onClick={() => goStep(3)}>
                  <ChevronLeft size={14} aria-hidden="true" /> 回到分屏调整
                </Pressable>
                <Pressable type="button" className="media-studios-primary" onClick={previewFull}>
                  <Sparkles size={15} aria-hidden="true" /> 预览整页（仅提示）
                </Pressable>
              </div>
            </div>

            <div className="media-studios-step-foot">
              <Pressable type="button" className="media-studios-ghost-btn" disabled={step === 0} onClick={() => goStep(step - 1)}>
                <ChevronLeft size={15} aria-hidden="true" /> 上一步
              </Pressable>
              <Pressable type="button" className="media-studios-primary" onClick={next}>
                {step === DETAIL_STEPS.length - 1 ? '预览整页（仅提示）' : '下一步'} <ChevronRight size={15} aria-hidden="true" />
              </Pressable>
            </div>
            <GuardNote>全程仅页内预览：不接真实知识库、不上传商品图、不调用模型、不生成或上架详情页。</GuardNote>
          </section>
        </div>

        <aside className="media-studios-aside" aria-label="详情页实时样例预览">
          <section className="media-studios-card media-studios-card--soft">
            <CardHead
              icon={<Sparkles size={17} />}
              title="实时样例预览"
              sub="750 px 详情页 · 页内自绘"
              extra={<span className="media-studios-tag">未定稿</span>}
            />
            <div className="media-studios-detail-preview" data-media-studios-detail-preview="true">
              {activeSections.length === 0 ? (
                <div className="media-studios-empty">全部段落已关闭。请在「内容框架」里至少开启一段，预览才会出现内容。</div>
              ) : null}
              {sections.hero ? (
                <div className="media-studios-detail-hero">
                  <CitrusArt
                    variant={palette}
                    title={copy.heroTitle}
                    subtitle={copy.heroSubtitle}
                    badge="首屏主视觉 · 样张"
                    ratio="banner"
                    composition="split"
                  />
                </div>
              ) : null}
              {sections.texture ? (
                <section className="media-studios-detail-block">
                  <span className="media-studios-detail-kicker">02 · 卖点分屏</span>
                  <h3>{copy.textureTitle}</h3>
                  <p>{copy.textureBody}</p>
                  {activeSelling.length > 0 ? (
                    <div className="media-studios-selling-row">
                      {activeSelling.map((item) => <span key={item.id}>{item.label}</span>)}
                    </div>
                  ) : (
                    <p className="media-studios-muted">未选择卖点标签</p>
                  )}
                </section>
              ) : null}
              {sections.spec ? (
                <section className="media-studios-detail-block">
                  <span className="media-studios-detail-kicker">03 · 规格说明</span>
                  <h3>{copy.specTitle}</h3>
                  <p>{copy.specBody}</p>
                  <dl className="media-studios-spec-list">
                    {DETAIL_SPEC_ROWS.map((row) => (
                      <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>
                    ))}
                  </dl>
                </section>
              ) : null}
            </div>
            <GuardNote>预览与配置均为示例，不导出图片、不生成页面、不上架。</GuardNote>
          </section>
        </aside>
      </div>
    </PageFrame>
  )
}
