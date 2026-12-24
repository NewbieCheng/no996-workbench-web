import { useState } from 'react'
import { CheckCircle2, Circle, Palette, RotateCcw, Sparkles } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { ART_SIZE_OPTIONS, POSTER_TEMPLATES, type ArtRatio, type PosterTemplate } from './data.ts'
import { CitrusArt } from './art.tsx'
import { CardHead, Field, GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'
import { Input, Pressable, Segmented } from '../../../../shared/workbench-ui/client/ui.tsx'

type PosterCopy = { readonly title: string; readonly subtitle: string; readonly badge: string }
type PosterCopies = Readonly<Record<string, PosterCopy>>

function initialCopies(): PosterCopies {
  return Object.fromEntries(
    POSTER_TEMPLATES.map((template) => [
      template.id,
      { title: template.defaultTitle, subtitle: template.defaultSubtitle, badge: template.defaultBadge },
    ]),
  )
}

function templateById(id: string): PosterTemplate {
  return POSTER_TEMPLATES.find((item) => item.id === id) ?? POSTER_TEMPLATES[0]
}

export function PostersPage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(props.notify)
  const [selectedId, setSelectedId] = useState(POSTER_TEMPLATES[0].id)
  const [size, setSize] = useState<ArtRatio>('portrait')
  const [showBadge, setShowBadge] = useState(true)
  const [copies, setCopies] = useState<PosterCopies>(initialCopies)

  const selected = templateById(selectedId)
  const copy = copies[selected.id] ?? {
    title: selected.defaultTitle,
    subtitle: selected.defaultSubtitle,
    badge: selected.defaultBadge,
  }

  const pickTemplate = (template: PosterTemplate) => {
    setSelectedId(template.id)
    say(`已切换海报模板为「${template.name}」，主视觉与版式随之切换（仅页内预览）。`, 'ok')
  }

  const updateCopy = (field: keyof PosterCopy, value: string) => {
    setCopies((previous) => ({
      ...previous,
      [selected.id]: {
        title: field === 'title' ? value : copy.title,
        subtitle: field === 'subtitle' ? value : copy.subtitle,
        badge: field === 'badge' ? value : copy.badge,
      },
    }))
  }

  const resetCopy = () => {
    setCopies((previous) => ({
      ...previous,
      [selected.id]: {
        title: selected.defaultTitle,
        subtitle: selected.defaultSubtitle,
        badge: selected.defaultBadge,
      },
    }))
    setShowBadge(true)
    say(`已恢复「${selected.name}」的示例标题、副标题与角标（仅当前页）。`, 'ok')
  }

  const preview = () => {
    say(`UI 预览：已按「${selected.name}」模板查看排版示例（${ART_SIZE_OPTIONS.find((item) => item.value === size)?.label}）。不会导出图片或调用生图模型。`, 'ok')
  }

  return (
    <PageFrame
      pageId="posters"
      label="模板海报"
      tagline="挑一个版式，再调整标题、角标和尺寸；每张海报样张都由页内 CSS / SVG 实时绘制。"
      appearance={props.appearance}
      status={status}
      actions={
        <Pressable type="button" className="media-studios-ghost-btn" onClick={resetCopy}>
          <RotateCcw size={14} aria-hidden="true" /> 恢复模板文案
        </Pressable>
      }
    >
      <div className="media-studios-layout">
        <div className="media-studios-main">
          <section className="media-studios-card media-studios-stage-card">
            <CardHead
              icon={<Palette size={17} />}
              title="海报预览"
              sub={`${selected.name} · ${selected.layoutHint}`}
              extra={<span className="media-studios-tag media-studios-tag--accent">示例样张 · 非真实生成</span>}
            />
            <div className="media-studios-poster-stage" data-media-studios-poster-stage={selected.id}>
              <CitrusArt
                variant={selected.variant}
                title={copy.title}
                subtitle={copy.subtitle}
                badge={showBadge ? copy.badge : undefined}
                ratio={size}
              />
            </div>
            <div className="media-studios-poster-thumbs" role="group" aria-label="选择海报模板">
              {POSTER_TEMPLATES.map((template) => {
                const active = template.id === selected.id
                const itemCopy = copies[template.id] ?? {
                  title: template.defaultTitle,
                  subtitle: template.defaultSubtitle,
                  badge: template.defaultBadge,
                }
                return (
                  <article
                    key={template.id}
                    className={`media-studios-poster-thumb${active ? ' is-selected' : ''}`}
                    data-media-studios-poster-template={template.id}
                  >
                    <div className="media-studios-poster-thumb-art" aria-hidden="true">
                      <CitrusArt
                        variant={template.variant}
                        title={itemCopy.title}
                        subtitle={itemCopy.subtitle}
                        badge={itemCopy.badge}
                        ratio="portrait"
                        compact
                      />
                    </div>
                    <span className="media-studios-poster-thumb-label">
                      {active ? <CheckCircle2 size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
                      <b>{template.name}</b>
                    </span>
                    <small>{template.layoutHint}</small>
                    <Pressable
                      type="button"
                      className="media-studios-hit"
                      aria-pressed={active}
                      aria-label={`选择海报模板：${template.name}`}
                      onClick={() => pickTemplate(template)}
                    />
                  </article>
                )
              })}
            </div>
            <GuardNote>示例排版：点击缩略图切换模板，修改右侧内容后大图即时更新。样张不使用旧截图。</GuardNote>
          </section>
        </div>

        <aside className="media-studios-aside" aria-label="海报设置">
          <section className="media-studios-card media-studios-card--soft">
            <CardHead icon={<Sparkles size={17} />} title="海报设置" sub="所有修改仅保存在当前页状态" />
            <div className="media-studios-summary-row">
              <span>当前模板</span>
              <b>{selected.name}</b>
            </div>
            <Field label="主标题" hint={`${copy.title.length} / 12`}>
              <Input
                className="media-studios-input-shell"
                inputClassName="media-studios-input"
                type="text"
                value={copy.title}
                maxLength={12}
                aria-label="海报主标题"
                onChange={(event) => updateCopy('title', event.target.value)}
              />
            </Field>
            <Field label="副标题" hint={`${copy.subtitle.length} / 20`}>
              <Input
                className="media-studios-input-shell"
                inputClassName="media-studios-input"
                type="text"
                value={copy.subtitle}
                maxLength={20}
                aria-label="海报副标题"
                onChange={(event) => updateCopy('subtitle', event.target.value)}
              />
            </Field>
            <Field label="角标文案" hint="可关闭显示">
              <div className="media-studios-inline-field">
                <Input
                  className="media-studios-input-shell"
                  inputClassName="media-studios-input"
                  type="text"
                  value={copy.badge}
                  maxLength={10}
                  aria-label="角标文案"
                  onChange={(event) => updateCopy('badge', event.target.value)}
                />
                <Pressable
                  type="button"
                  className="media-studios-chip"
                  aria-pressed={showBadge}
                  onClick={() => setShowBadge((value) => !value)}
                >
                  {showBadge ? '显示中' : '已隐藏'}
                </Pressable>
              </div>
            </Field>
            <Field label="画幅尺寸" hint={ART_SIZE_OPTIONS.find((item) => item.value === size)?.hint}>
              <Segmented
                ariaLabel="海报画幅"
                className="media-studios-seg"
                value={size}
                options={ART_SIZE_OPTIONS.map((item) => ({
                  value: item.value,
                  label: item.label,
                  data: { 'data-media-studios-seg': item.value },
                }))}
                onChange={(value) => {
                  setSize(value)
                  say(`海报画幅已切换为「${ART_SIZE_OPTIONS.find((item) => item.value === value)?.label}」，仅改变页内预览比例。`, 'info')
                }}
              />
            </Field>
            <Pressable type="button" className="media-studios-primary media-studios-btn-block" onClick={preview}>
              <Sparkles size={15} aria-hidden="true" /> 预览排版
            </Pressable>
            <GuardNote>示例文案与自绘样张仅供排版预览，不调用生图、不导出、不发布。</GuardNote>
          </section>
        </aside>
      </div>
    </PageFrame>
  )
}
