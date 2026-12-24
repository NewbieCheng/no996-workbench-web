import { useState } from 'react'
import { Copy, Frame, RotateCcw, Sparkles } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  REMAKE_LAYOUTS,
  REMAKE_PALETTES,
  type RemakeLayoutId,
  type RemakePaletteId,
} from './data.ts'
import { CitrusArt } from './art.tsx'
import { CardHead, Field, GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'
import { Input, Pressable, Segmented } from '../../../../shared/workbench-ui/client/ui.tsx'

function RemakeWireframe({ layout }: { readonly layout: RemakeLayoutId }) {
  const label = REMAKE_LAYOUTS.find((item) => item.id === layout)?.label ?? layout
  return (
    <div
      className={`media-studios-wire media-studios-wire--${layout}`}
      role="img"
      aria-label={`参考构图线框：${label}（仅布局示意，不含第三方原图）`}
    >
      <span className="media-studios-wire-tag">参考线框 · 仅示意</span>
      <div className="media-studios-wire-title">
        <i /><i />
      </div>
      <div className="media-studios-wire-visual">
        <span /><span /><span />
      </div>
      <div className="media-studios-wire-lines">
        <i /><i /><i />
      </div>
    </div>
  )
}

export function PosterRemakePage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(props.notify)
  const [layout, setLayout] = useState<RemakeLayoutId>('center')
  const [palette, setPalette] = useState<RemakePaletteId>('citrus')
  const [title, setTitle] = useState('青柚一夏')
  const [subtitle, setSubtitle] = useState('清爽微苦 · 冰镇更好喝')
  const [product, setProduct] = useState('青柚气泡水')

  const layoutInfo = REMAKE_LAYOUTS.find((item) => item.id === layout) ?? REMAKE_LAYOUTS[0]
  const paletteInfo = REMAKE_PALETTES.find((item) => item.id === palette) ?? REMAKE_PALETTES[0]

  const resetSample = () => {
    setLayout('center')
    setPalette('citrus')
    setTitle('青柚一夏')
    setSubtitle('清爽微苦 · 冰镇更好喝')
    setProduct('青柚气泡水')
    say('已恢复示例参考构图与替换文案；参考线框由页内自绘，不读取本地文件。', 'ok')
  }

  const preview = () => {
    say(`UI 预览：已按「${layoutInfo.label}」构图和「${paletteInfo.label}」色调查看换稿样张。仅换稿排版，不生成新图、不声称复刻真实海报。`, 'ok')
  }

  const useSampleReference = () => {
    setLayout('center')
    say('UI 预览：已选用页内示例参考构图（居中聚焦）。不打开文件选择器、不上传图片。', 'info')
  }

  return (
    <PageFrame
      pageId="poster-remake"
      label="海报复刻"
      tagline="对照参考构图，替换成自己的产品与文案；参考线框与换稿样张均在页内绘制，不导入真实第三方海报。"
      appearance={props.appearance}
      status={status}
      actions={
        <>
          <Pressable type="button" className="media-studios-ghost-btn" onClick={useSampleReference}>
            <Copy size={14} aria-hidden="true" /> 使用示例参考
          </Pressable>
          <Pressable type="button" className="media-studios-ghost-btn" onClick={resetSample}>
            <RotateCcw size={14} aria-hidden="true" /> 恢复示例
          </Pressable>
        </>
      }
    >
      <div className="media-studios-layout">
        <div className="media-studios-main">
          <section className="media-studios-card">
            <CardHead
              icon={<Frame size={17} />}
              title="构图对照"
              sub={`参考线框：${layoutInfo.label} · ${layoutInfo.hint}`}
              extra={<span className="media-studios-tag media-studios-tag--accent">仅授权参考 · 不导入原图</span>}
            />
            <div className="media-studios-remake-panels">
              <div className="media-studios-remake-panel">
                <span className="media-studios-panel-label">参考构图（示例线框）</span>
                <div className="media-studios-remake-frame">
                  <RemakeWireframe layout={layout} />
                </div>
                <small>只表达标题、画面与说明文字的位置关系，不含第三方原图。</small>
              </div>
              <div className="media-studios-remake-panel">
                <span className="media-studios-panel-label">换稿预览（页内自绘）</span>
                <div className="media-studios-remake-frame">
                  <CitrusArt
                    variant={palette}
                    title={title}
                    subtitle={subtitle}
                    badge={product || '未命名产品'}
                    composition={layout}
                    ratio="portrait"
                  />
                </div>
                <small>替换为「{product || '未命名产品'}」与当前标题，仅供构图对照预览。</small>
              </div>
            </div>
            <GuardNote>请只使用已获得授权的参考图与产品素材；本页不提供真实上传、复刻或生成能力。</GuardNote>
          </section>
        </div>

        <aside className="media-studios-aside" aria-label="换稿设置">
          <section className="media-studios-card media-studios-card--soft">
            <CardHead icon={<Sparkles size={17} />} title="换稿设置" sub="调整后左右两侧即时联动" />
            <Field label="参考构图" hint={layoutInfo.hint}>
              <Segmented
                ariaLabel="参考构图布局"
                className="media-studios-seg"
                value={layout}
                options={REMAKE_LAYOUTS.map((item) => ({
                  value: item.id,
                  label: item.label,
                  data: { 'data-media-studios-seg': item.id },
                }))}
                onChange={(value) => {
                  setLayout(value)
                  const info = REMAKE_LAYOUTS.find((item) => item.id === value)
                  say(`参考构图已切换为「${info?.label}」：${info?.hint}（仅线框与页内样张联动）。`, 'info')
                }}
              />
            </Field>
            <Field label="色调" hint={`当前：${paletteInfo.label}`}>
              <div className="media-studios-swatch-row" role="group" aria-label="换稿色调">
                {REMAKE_PALETTES.map((item) => (
                  <Pressable
                    key={item.id}
                    type="button"
                    className="media-studios-swatch-btn"
                    aria-pressed={palette === item.id}
                    data-media-studios-palette={item.id}
                    onClick={() => {
                      setPalette(item.id)
                      say(`换稿色调已切换为「${item.label}」（仅页内样张）。`, 'info')
                    }}
                  >
                    <span className="media-studios-swatch" style={{ background: item.swatch }} aria-hidden="true" />
                    {item.label}
                  </Pressable>
                ))}
              </div>
            </Field>
            <Field label="主标题" hint={`${title.length} / 12`}>
              <Input
                className="media-studios-input-shell"
                inputClassName="media-studios-input"
                type="text"
                value={title}
                maxLength={12}
                aria-label="换稿主标题"
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Field label="副标题" hint={`${subtitle.length} / 22`}>
              <Input
                className="media-studios-input-shell"
                inputClassName="media-studios-input"
                type="text"
                value={subtitle}
                maxLength={22}
                aria-label="换稿副标题"
                onChange={(event) => setSubtitle(event.target.value)}
              />
            </Field>
            <Field label="产品名" hint="显示在样张角标">
              <Input
                className="media-studios-input-shell"
                inputClassName="media-studios-input"
                type="text"
                value={product}
                maxLength={10}
                aria-label="换稿产品名"
                onChange={(event) => setProduct(event.target.value)}
              />
            </Field>
            <Pressable type="button" className="media-studios-primary media-studios-btn-block" onClick={preview}>
              <Sparkles size={15} aria-hidden="true" /> 预览换稿
            </Pressable>
            <GuardNote>不读取本地上传，不调用生图模型，换稿样张仅作排版示意。</GuardNote>
          </section>
        </aside>
      </div>
    </PageFrame>
  )
}
