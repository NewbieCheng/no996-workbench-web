/**
 * media-studios 页内自绘样张：全部由 CSS 与 SVG 组成，不加载旧截图、外部图片或真实商品素材。
 */
import type { CSSProperties } from 'react'
import type { ArtComposition, ArtRatio, ArtVariant, DigitalHumanLook } from './data.ts'

export interface CitrusArtProps {
  readonly variant: ArtVariant
  readonly title: string
  readonly subtitle?: string
  readonly badge?: string
  readonly ratio?: ArtRatio
  readonly composition?: ArtComposition
  readonly details?: { readonly ice?: boolean; readonly bubbles?: boolean; readonly mint?: boolean }
  readonly compact?: boolean
}

const FRUIT_WEDGES = Array.from({ length: 8 }, (_, index) => index)

export function CitrusArt({
  variant,
  title,
  subtitle,
  badge,
  ratio = 'portrait',
  composition = 'center',
  details,
  compact = false,
}: CitrusArtProps) {
  const showBubbles = details?.bubbles ?? variant === 'aqua'
  const showIce = details?.ice ?? (variant === 'aqua' || variant === 'peach')
  const showMint = details?.mint ?? (variant === 'citrus' || variant === 'berry')
  return (
    <div
      className={[
        'media-studios-art',
        `media-studios-art--${variant}`,
        `media-studios-art--ratio-${ratio}`,
        `media-studios-art--comp-${composition}`,
        compact ? 'is-compact' : '',
      ].filter(Boolean).join(' ')}
      data-media-studios-art={variant}
      data-media-studios-art-ratio={ratio}
      role="img"
      aria-label={`${title || '未命名'} 样张（页内自绘，离线示例）`}
    >
      <span className="media-studios-art-glow" aria-hidden="true" />
      <span className="media-studios-art-ring" aria-hidden="true" />
      <div className="media-studios-art-type">
        {badge ? <span className="media-studios-art-badge">{badge}</span> : null}
        <strong>{title || '未命名样张'}</strong>
        {subtitle ? <small>{subtitle}</small> : null}
      </div>
      <div className="media-studios-art-stage" aria-hidden="true">
        <span className="media-studios-art-leaf media-studios-art-leaf--a" />
        <span className="media-studios-art-leaf media-studios-art-leaf--b" />
        <span className="media-studios-art-fruit">
          <svg viewBox="0 0 200 200" focusable="false">
            <circle cx="100" cy="100" r="96" fill="var(--u06-fruit-rind)" />
            <circle cx="100" cy="100" r="85" fill="var(--u06-fruit-pith)" />
            <circle cx="100" cy="100" r="77" fill="var(--u06-fruit-deep)" />
            <g>
              {FRUIT_WEDGES.map((index) => (
                <path
                  key={index}
                  d="M100 100 L100 34 A66 66 0 0 1 146.7 53.3 Z"
                  fill="var(--u06-fruit-flesh)"
                  stroke="var(--u06-fruit-pith)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  transform={`rotate(${index * 45} 100 100)`}
                />
              ))}
            </g>
            <circle cx="100" cy="100" r="10" fill="var(--u06-fruit-pith)" />
            <circle cx="100" cy="100" r="4" fill="var(--u06-fruit-deep)" />
            <path d="M70 58 A58 58 0 0 1 118 42" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="5" strokeLinecap="round" />
            <circle cx="76" cy="72" r="3" fill="rgba(255,255,255,.65)" />
            <circle cx="126" cy="132" r="2.4" fill="rgba(255,255,255,.5)" />
          </svg>
        </span>
        <span className="media-studios-art-can">
          <span className="media-studios-art-can-lid" />
          <span className="media-studios-art-can-label">
            <b>青柚</b>
            <i>气泡水</i>
            <small>330 ml</small>
          </span>
        </span>
        {showIce ? (
          <span className="media-studios-art-ice">
            <i /><i /><i />
          </span>
        ) : null}
        {showBubbles ? (
          <span className="media-studios-art-bubbles">
            <i /><i /><i /><i /><i /><i />
          </span>
        ) : null}
        {showMint ? (
          <span className="media-studios-art-mint">
            <i /><i />
          </span>
        ) : null}
      </div>
      <span className="media-studios-art-sheen" aria-hidden="true" />
      <span className="media-studios-art-foot" aria-hidden="true">UI 预览 · 页内自绘样张</span>
    </div>
  )
}

export function DigitalAvatar({ look }: { readonly look: DigitalHumanLook }) {
  const style = {
    '--u06-avatar-hair': look.hairColor,
    '--u06-avatar-top': look.topColor,
    '--u06-avatar-pin': look.pinColor,
  } as CSSProperties
  return (
    <svg
      className={`media-studios-avatar media-studios-avatar--${look.hair} media-studios-avatar--pal-${look.palette}`}
      style={style}
      viewBox="0 0 200 260"
      role="img"
      aria-label={`${look.name} 示例形象（SVG 自绘，非真人照片）`}
    >
      <circle cx="100" cy="118" r="94" fill="rgba(255,255,255,.22)" />
      <circle cx="162" cy="44" r="22" fill="rgba(255,255,255,.2)" />
      <circle cx="28" cy="78" r="10" fill="rgba(255,255,255,.18)" />
      {look.hair === 'pony' ? <circle cx="100" cy="48" r="19" fill="var(--u06-avatar-hair)" /> : null}
      {look.hair === 'bob' ? (
        <path d="M48 112 C44 58 156 58 152 112 L152 168 C152 186 138 192 130 178 L132 120 C120 104 80 104 68 120 L70 178 C62 192 48 186 48 168 Z" fill="var(--u06-avatar-hair)" />
      ) : null}
      {look.hair === 'pony' ? (
        <path d="M56 112 C52 64 148 64 144 112 L146 154 C140 142 138 124 134 112 C122 102 78 102 66 112 C62 124 60 142 54 154 Z" fill="var(--u06-avatar-hair)" />
      ) : null}
      {look.hair === 'short' ? (
        <path d="M55 110 C50 64 146 58 146 108 C140 94 130 84 114 80 C92 84 70 90 55 110 Z" fill="var(--u06-avatar-hair)" />
      ) : null}
      <path d="M32 260 C34 222 54 202 78 194 L122 194 C146 202 166 222 168 260 Z" fill="var(--u06-avatar-top)" />
      <path d="M78 194 L100 224 L122 194 L112 190 L100 208 L88 190 Z" fill="#fffdf8" />
      <path d="M100 224 L100 260" stroke="rgba(45,60,50,.14)" strokeWidth="2" />
      <circle cx="100" cy="240" r="3.2" fill="var(--u06-avatar-pin)" />
      <rect x="88" y="160" width="24" height="36" rx="11" fill="#f2c4a6" />
      <ellipse cx="55" cy="121" rx="8" ry="10" fill="#f7d2ba" />
      <ellipse cx="145" cy="121" rx="8" ry="10" fill="#f7d2ba" />
      <ellipse cx="100" cy="116" rx="43" ry="48" fill="#ffe2cf" />
      {look.hair === 'bob' ? (
        <path d="M58 108 C58 66 142 66 142 108 C132 92 116 84 100 90 C84 82 68 90 58 108 Z" fill="var(--u06-avatar-hair)" />
      ) : null}
      {look.hair === 'pony' ? (
        <path d="M57 108 C60 74 136 64 144 106 C132 90 112 86 94 92 C80 88 68 94 57 108 Z" fill="var(--u06-avatar-hair)" />
      ) : null}
      {look.hair === 'short' ? (
        <path d="M57 108 C60 70 142 64 145 106 C130 88 108 82 88 88 C74 90 64 96 57 108 Z" fill="var(--u06-avatar-hair)" />
      ) : null}
      <path d="M77 116 q8 -7 16 0" stroke="#3c2a23" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M107 116 q8 -7 16 0" stroke="#3c2a23" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M76 103 q8 -4 16 -1" stroke="#6b4a3a" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".55" />
      <path d="M108 102 q8 -3 16 1" stroke="#6b4a3a" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".55" />
      <path d="M100 122 q-2 4 1 6" stroke="#e0a58b" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M88 140 q12 10 24 0" stroke="#c25d4d" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="72" cy="133" rx="9" ry="5" fill="#ff9f94" opacity=".4" />
      <ellipse cx="128" cy="133" rx="9" ry="5" fill="#ff9f94" opacity=".4" />
      <circle cx="55" cy="138" r="3.2" fill="var(--u06-avatar-pin)" />
      <circle cx="145" cy="138" r="3.2" fill="var(--u06-avatar-pin)" />
      <g transform="translate(132 216) rotate(18)">
        <path d="M0 0 C12 -12 26 -10 30 0 C18 10 6 10 0 0 Z" fill="var(--u06-avatar-pin)" />
        <path d="M2 0 L24 0" stroke="rgba(255,255,255,.55)" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  )
}
