import type { CSSProperties } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import { getDemoImage } from '../../local/ui-reference/index.ts'
import type {
  ReferencePosterKindId,
  ReferencePosterSizeId,
  ReferencePosterThemeId,
} from '../../local/ui-reference/index.ts'
import {
  bulletsOf,
  formatHeadline,
  kindLabelOf,
  posterPreviewWidth,
  posterSizeMeta,
  posterThemePalette,
  posterTitleFontSize,
  previewBullets,
} from './model.ts'
import type { PosterBullet, PosterDraft } from './model.ts'

/**
 * 模板海报的实时版式预览。
 *
 * 这个组件只负责安全 React 渲染：所有可编辑文案都作为文本节点输出；
 * 主题色板、尺寸与字号全部来自共享只读样例 / 纯函数，不接受 HTML 字符串。
 * 三种模板的版式（场景大图、卖点编号卡、成分分栏）在下方分别组合，
 * 同一份草稿切换模板时会呈现不同的内容层次。
 */

type PosterStyle = CSSProperties & {
  '--tp-w'?: number
  '--tp-h'?: number
  '--tp-bg'?: string
  '--tp-fg'?: string
  '--tp-muted'?: string
  '--tp-accent'?: string
  '--tp-accent-fg'?: string
  '--tp-title-size'?: number
}

export interface PosterCanvasProps {
  draft: PosterDraft
  kind: ReferencePosterKindId
  size: ReferencePosterSizeId
  theme: ReferencePosterThemeId
}

function PosterHeadline({ draft }: { draft: PosterDraft }) {
  const hasTitle = draft.title.trim().length > 0
  const subtitle = draft.subtitle.trim()
  return (
    <div className="tp-poster__headline">
      <span className="tp-poster__bar" aria-hidden="true" />
      {hasTitle ? (
        <div className="tp-poster__title">{formatHeadline(draft.title)}</div>
      ) : (
        <div className="tp-poster__title tp-poster__title--placeholder">未填写主标题</div>
      )}
      {subtitle ? <p className="tp-poster__subtitle">{subtitle}</p> : null}
    </div>
  )
}

function PosterMedia({
  draft,
  image,
  variant,
}: {
  draft: PosterDraft
  image: ReturnType<typeof getDemoImage>
  variant: 'hero' | 'thumb' | 'tall'
}) {
  return (
    <figure
      className={`tp-poster__media tp-poster__media--${variant}${image ? '' : ' tp-poster__media--missing'}`}
      data-media-state={image ? 'image' : 'missing'}
    >
      {image ? (
        <img src={image.src} alt={image.alt} width={image.width} height={image.height} draggable={false} />
      ) : (
        <div className="tp-poster__media-missing" role="img" aria-label="缺图占位：当前草稿没有可用配图">
          <ImageIcon className="tp-poster__media-icon" aria-hidden="true" />
          <span className="tp-poster__media-title">缺图占位</span>
          <span className="tp-poster__media-note">
            {draft.imageId ? '配图不在本地示例素材中，版式保留图片位' : '当前草稿未选择配图，版式保留图片位'}
          </span>
        </div>
      )}
    </figure>
  )
}

function PosterPoints({ bullets, variant }: { bullets: PosterBullet[]; variant: 'scene' | 'cards' | 'ingredient' }) {
  return (
    <ul className={`tp-poster__points tp-poster__points--${variant}`}>
      {bullets.map((item, index) => (
        <li className="tp-poster__point" key={index}>
          <span className="tp-poster__point-index" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="tp-poster__point-copy">
            <span className="tp-poster__point-title">{item.title}</span>
            {item.desc ? <span className="tp-poster__point-desc">{item.desc}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function PosterCanvas({ draft, kind, size, theme }: PosterCanvasProps) {
  const palette = posterThemePalette(theme)
  const sizeMeta = posterSizeMeta(size)
  const image = draft.imageId ? getDemoImage(draft.imageId) : undefined
  const bullets = bulletsOf(draft)
  const visible = previewBullets(draft, size)
  const titleText = draft.title.replace(/\s*\n\s*/g, ' ').trim() || '未填写主标题'
  const style: PosterStyle = {
    width: posterPreviewWidth(size),
    '--tp-w': sizeMeta.width,
    '--tp-h': sizeMeta.height,
    '--tp-bg': palette.background,
    '--tp-fg': palette.foreground,
    '--tp-muted': palette.muted,
    '--tp-accent': palette.accent,
    '--tp-accent-fg': palette.accentForeground,
    '--tp-title-size': posterTitleFontSize(size, draft.title),
  }

  const pointsNode =
    visible.length > 0 ? (
      <PosterPoints bullets={visible} variant={kind === 'marketing-scene' ? 'scene' : kind === 'marketing-selling-point' ? 'cards' : 'ingredient'} />
    ) : (
      <div className="tp-poster__points-empty">
        {bullets.length === 0 ? '未填写卖点条 / 组成项' : '当前版式没有可展示的卖点条'}
      </div>
    )

  return (
    <div
      className={`tp-poster tp-poster--${kind}`}
      style={style}
      data-poster-kind={kind}
      data-poster-size={size}
      data-poster-theme={theme}
      data-poster-draft={draft.id}
      data-poster-origin={draft.origin}
      role="img"
      aria-label={`${titleText} · ${kindLabelOf(kind)} · ${sizeMeta.label} · ${palette.label}主题 实时版式预览`}
    >
      <span className="tp-poster__decor tp-poster__decor--a" aria-hidden="true" />
      <span className="tp-poster__decor tp-poster__decor--b" aria-hidden="true" />
      <div className="tp-poster__inner">
        <div className="tp-poster__top">
          <span className="tp-poster__badge">{draft.badge.trim() || kindLabelOf(kind)}</span>
          <span className="tp-poster__product">{draft.productName}</span>
        </div>

        {kind === 'marketing-scene' ? (
          <div className="tp-poster__content tp-poster__content--scene">
            <PosterHeadline draft={draft} />
            <PosterMedia draft={draft} image={image} variant="hero" />
            {pointsNode}
          </div>
        ) : kind === 'marketing-selling-point' ? (
          <div className="tp-poster__content tp-poster__content--selling">
            <div className="tp-poster__selling-head">
              <PosterHeadline draft={draft} />
              <PosterMedia draft={draft} image={image} variant="thumb" />
            </div>
            {pointsNode}
          </div>
        ) : (
          <div className="tp-poster__content tp-poster__content--ingredient">
            <PosterHeadline draft={draft} />
            <div className="tp-poster__ingredient-body">
              {pointsNode}
              <PosterMedia draft={draft} image={image} variant="tall" />
            </div>
          </div>
        )}

        <footer className="tp-poster__footer">
          {draft.footnote.trim() ? <p className="tp-poster__footnote">{draft.footnote}</p> : null}
          <div className="tp-poster__footer-row">
            <span className="tp-poster__signature">{draft.signature}</span>
            {draft.callToAction.trim() ? <span className="tp-poster__cta">{draft.callToAction}</span> : null}
          </div>
        </footer>
      </div>
    </div>
  )
}

export default PosterCanvas
