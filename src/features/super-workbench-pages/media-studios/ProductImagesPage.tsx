import { useState } from 'react'
import { CheckCircle2, Circle, Image as ImageIcon, Sparkles } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { ART_SIZE_OPTIONS, PRODUCT_DETAIL_OPTIONS, PRODUCT_IMAGES, type ArtRatio, type ProductDetailId } from './data.ts'
import { toggleFlag } from './model.ts'
import { CitrusArt } from './art.tsx'
import { CardHead, Field, GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'
import { Input, Pressable, Segmented } from '../../../../shared/workbench-ui/client/ui.tsx'

type ImageCopy = { readonly title: string; readonly subtitle: string }
type ImageCopies = Readonly<Record<string, ImageCopy>>
type ImageDetails = Readonly<Record<string, Readonly<Record<ProductDetailId, boolean>>>>

function initialCopies(): ImageCopies {
  return Object.fromEntries(
    PRODUCT_IMAGES.map((image) => [image.id, { title: image.defaultTitle, subtitle: image.defaultSubtitle }]),
  )
}

function initialDetails(): ImageDetails {
  return Object.fromEntries(
    PRODUCT_IMAGES.map((image) => [image.id, { ...image.defaultDetails }]),
  )
}

export function ProductImagesPage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(props.notify)
  const [selectedId, setSelectedId] = useState(PRODUCT_IMAGES[0].id)
  const [size, setSize] = useState<ArtRatio>('portrait')
  const [copies, setCopies] = useState<ImageCopies>(initialCopies)
  const [details, setDetails] = useState<ImageDetails>(initialDetails)

  const selected = PRODUCT_IMAGES.find((image) => image.id === selectedId) ?? PRODUCT_IMAGES[0]
  const copy = copies[selected.id] ?? { title: selected.defaultTitle, subtitle: selected.defaultSubtitle }
  const detailFlags = details[selected.id] ?? selected.defaultDetails

  const pickImage = (id: string) => {
    const image = PRODUCT_IMAGES.find((item) => item.id === id) ?? PRODUCT_IMAGES[0]
    setSelectedId(image.id)
    say(`已切换为「${image.name}」样张，画面设置同步为该样例（仅页内切换，不会生成图片）。`, 'ok')
  }

  const updateCopy = (field: keyof ImageCopy, value: string) => {
    setCopies((previous) => ({
      ...previous,
      [selected.id]: {
        title: field === 'title' ? value : copy.title,
        subtitle: field === 'subtitle' ? value : copy.subtitle,
      },
    }))
  }

  const toggleDetail = (id: ProductDetailId) => {
    const next = !detailFlags[id]
    setDetails((previous) => ({
      ...previous,
      [selected.id]: toggleFlag(previous[selected.id] ?? selected.defaultDetails, id) as Readonly<Record<ProductDetailId, boolean>>,
    }))
    const label = PRODUCT_DETAIL_OPTIONS.find((item) => item.id === id)?.label ?? id
    say(`已${next ? '开启' : '关闭'}「${label}」画面细节，样张即时更新（仅页内 CSS/SVG，不生成图片）。`, 'info')
  }

  const preview = () => {
    say(`UI 预览：正在查看「${selected.name}」样张（${ART_SIZE_OPTIONS.find((item) => item.value === size)?.label ?? size}）。画面由页内自绘，未调用生图模型、未上传商品图。`, 'ok')
  }

  return (
    <PageFrame
      pageId="product-images"
      label="产品细节图"
      tagline="挑选需要的画面，检查标题、画幅与细节；样张全部由 CSS / SVG 在页内自绘，可直接试改文案。"
      appearance={props.appearance}
      status={status}
      actions={<span className="media-studios-count-pill">3 张示例画面</span>}
    >
      <div className="media-studios-layout">
        <div className="media-studios-main">
          <section className="media-studios-card">
            <CardHead
              icon={<ImageIcon size={17} />}
              title="选择画面"
              sub="点击样张切换当前选择；修改右侧设置后，所有示例画面会即时预览"
              extra={<span className="media-studios-tag media-studios-tag--accent">页内自绘</span>}
            />
            <div className="media-studios-art-grid media-studios-art-grid--3" role="group" aria-label="产品细节图样张">
              {PRODUCT_IMAGES.map((image) => {
                const active = image.id === selected.id
                const itemCopy = copies[image.id] ?? { title: image.defaultTitle, subtitle: image.defaultSubtitle }
                return (
                  <article
                    key={image.id}
                    className={`media-studios-art-pick${active ? ' is-selected' : ''}`}
                    data-media-studios-image={image.id}
                  >
                    <CitrusArt
                      variant={image.variant}
                      title={itemCopy.title}
                      subtitle={itemCopy.subtitle}
                      badge={image.badge}
                      ratio={size}
                      details={details[image.id] ?? image.defaultDetails}
                    />
                    <Pressable
                      type="button"
                      className="media-studios-hit"
                      aria-pressed={active}
                      aria-label={`选择${image.name}样张：${image.hint}`}
                      onClick={() => pickImage(image.id)}
                    />
                    <div className="media-studios-art-pick-meta">
                      <span className="media-studios-art-pick-name">
                        {active ? <CheckCircle2 size={15} aria-hidden="true" /> : <Circle size={15} aria-hidden="true" />}
                        <b>{image.name}</b>
                      </span>
                      <small>{image.hint}</small>
                    </div>
                  </article>
                )
              })}
            </div>
            <GuardNote>示例排版：点击画面切换当前选择。样张不使用旧整页截图，也不读取或上传本机图片。</GuardNote>
          </section>
        </div>

        <aside className="media-studios-aside" aria-label="画面设置">
          <section className="media-studios-card media-studios-card--soft">
            <CardHead icon={<Sparkles size={17} />} title="画面设置" sub={`当前选择：${selected.name}`} />
            <div className="media-studios-summary-row">
              <span>产品</span>
              <b>青柚气泡水（示例）</b>
            </div>
            <div className="media-studios-summary-row">
              <span>当前画面</span>
              <b>{selected.name}</b>
            </div>
            <Field label="画幅比例" hint={ART_SIZE_OPTIONS.find((item) => item.value === size)?.hint}>
              <Segmented
                ariaLabel="画幅比例"
                className="media-studios-seg"
                value={size}
                options={ART_SIZE_OPTIONS.map((item) => ({
                  value: item.value,
                  label: item.label,
                  data: { 'data-media-studios-seg': item.value },
                }))}
                onChange={(value) => {
                  setSize(value)
                  say(`画幅已切换为「${ART_SIZE_OPTIONS.find((item) => item.value === value)?.label}」，样张即时缩放（仅页内预览）。`, 'info')
                }}
              />
            </Field>
            <Field label="主标题" hint={`${copy.title.length} / 14`}>
              <Input
                className="media-studios-input-shell"
                inputClassName="media-studios-input"
                type="text"
                value={copy.title}
                maxLength={14}
                aria-label="主标题"
                onChange={(event) => updateCopy('title', event.target.value)}
              />
            </Field>
            <Field label="副标题" hint={`${copy.subtitle.length} / 22`}>
              <Input
                className="media-studios-input-shell"
                inputClassName="media-studios-input"
                type="text"
                value={copy.subtitle}
                maxLength={22}
                aria-label="副标题"
                onChange={(event) => updateCopy('subtitle', event.target.value)}
              />
            </Field>
            <Field label="画面细节" hint="可多选，仅影响页内样张">
              <div className="media-studios-chip-row" role="group" aria-label="画面细节">
                {PRODUCT_DETAIL_OPTIONS.map((option) => (
                  <Pressable
                    key={option.id}
                    type="button"
                    className="media-studios-chip"
                    aria-pressed={Boolean(detailFlags[option.id])}
                    data-media-studios-detail={option.id}
                    onClick={() => toggleDetail(option.id)}
                  >
                    {option.label}
                  </Pressable>
                ))}
              </div>
            </Field>
            <Pressable type="button" className="media-studios-primary media-studios-btn-block" onClick={preview}>
              <Sparkles size={15} aria-hidden="true" /> 预览当前画面
            </Pressable>
            <GuardNote>仅作构图与文案示例，不调用图片模型、不上传商品图、不标注为真实生成结果。</GuardNote>
          </section>
        </aside>
      </div>
    </PageFrame>
  )
}
