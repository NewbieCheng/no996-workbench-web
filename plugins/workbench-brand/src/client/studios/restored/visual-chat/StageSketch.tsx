/**
 * Pure line-art for the four visual pages' empty gallery.
 *
 * Guidance decoration only: every drawing is an abstract wireframe outline.
 * No sample artwork, verified result, fake screenshot, progress bar or data
 * lives here, and nothing in this file is ever mounted beside a real image.
 */
import type { VisualPageKind } from './useOfficialImageSession.ts'

export type StageSketchMode = 'empty' | 'waiting' | 'gate-confirm' | 'gate-reference'

export interface StageSketchProps {
  readonly pageId: VisualPageKind
  readonly mode?: StageSketchMode
}

function ProductSketch() {
  return (
    <>
      <g className="vc-sketchLine">
        <circle cx="156" cy="172" r="90" />
        <rect x="118" y="112" width="80" height="30" rx="8" />
        <rect x="110" y="142" width="96" height="114" rx="16" />
        <rect x="130" y="172" width="56" height="50" rx="4" />
        <path className="vc-sketchHair" d="M132 188 H184" />
        <path className="vc-sketchHair" d="M66 142 V256 M60 142 H72 M60 256 H72" />
        <path className="vc-sketchHair" d="M214 158 H256" />
        <circle cx="262" cy="158" r="2.5" />
      </g>
      <g className="vc-sketchSoft">
        <rect x="276" y="62" width="116" height="28" rx="14" />
        <rect x="276" y="100" width="116" height="28" rx="14" />
        <rect x="276" y="138" width="116" height="28" rx="14" />
      </g>
      <g className="vc-sketchAccent">
        <path d="M156 206 H176" />
        <rect x="276" y="62" width="116" height="28" rx="14" />
        <rect x="424" y="32" width="6" height="6" />
      </g>
      <g className="vc-sketchText">
        <text x="316" y="80">主图</text>
        <text x="316" y="118">细节</text>
        <text x="316" y="156">场景</text>
      </g>
    </>
  )
}

function PosterSketch() {
  return (
    <>
      <g className="vc-sketchLine">
        <rect x="176" y="54" width="112" height="220" rx="2" />
        <path className="vc-sketchHair" d="M148 54 V274 M142 54 H154 M142 274 H154" />
        <circle cx="326" cy="92" r="7" />
        <rect x="312" y="122" width="15" height="15" rx="2" />
        <rect x="312" y="148" width="15" height="15" rx="2" />
        <path className="vc-sketchHair" d="M312 204 H350 M312 216 H338" />
      </g>
      <g className="vc-sketchSoft">
        <rect x="194" y="94" width="76" height="12" rx="2" />
        <rect x="194" y="114" width="52" height="12" rx="2" />
        <circle cx="232" cy="178" r="32" />
        <path className="vc-sketchHair" d="M194 238 H270 M194 252 H248 M194 266 H224" />
      </g>
      <g className="vc-sketchAccent">
        <rect x="194" y="72" width="28" height="3" rx="1.5" />
        <rect x="318" y="128" width="3" height="3" />
        <rect x="424" y="32" width="6" height="6" />
      </g>
      <g className="vc-sketchText">
        <text x="286" y="96">配色</text>
      </g>
    </>
  )
}

function RemakeSketch() {
  return (
    <>
      <g className="vc-sketchLine">
        <rect x="46" y="86" width="152" height="166" rx="2" />
        <path className="vc-sketchHair" d="M46 112 H198" />
        <circle cx="94" cy="158" r="20" />
        <path d="M64 226 L108 188 L138 210 L160 182 L190 222" />
        <rect x="264" y="86" width="152" height="166" rx="2" strokeDasharray="5 5" />
        <path className="vc-sketchHair" d="M264 112 H416" />
      </g>
      <g className="vc-sketchSoft">
        <rect x="286" y="136" width="108" height="76" rx="2" />
        <path d="M340 160 V184 M328 172 H352" />
        <path className="vc-sketchHair" d="M264 280 H416 M46 280 H198" />
      </g>
      <g className="vc-sketchAccent">
        <path d="M216 170 H244 M238 164 L244 170 L238 176" />
        <rect x="52" y="92" width="6" height="6" />
        <rect x="424" y="32" width="6" height="6" />
      </g>
      <g className="vc-sketchText">
        <text x="46" y="72">参考图 · 授权后使用</text>
        <text x="264" y="72">新稿 · 核验后展示</text>
        <text x="200" y="156">保留 / 替换</text>
      </g>
    </>
  )
}

function DetailSketch() {
  return (
    <>
      <g className="vc-sketchLine">
        <rect x="158" y="42" width="124" height="62" rx="2" />
        <rect x="158" y="116" width="124" height="62" rx="2" />
        <rect x="158" y="190" width="124" height="62" rx="2" />
        <rect x="158" y="262" width="124" height="14" rx="2" />
        <path className="vc-sketchHair" d="M300 42 V276" />
        <path className="vc-sketchHair" d="M150 42 H156 M150 104 H156 M150 116 H156 M150 178 H156 M150 190 H156 M150 252 H156" />
      </g>
      <g className="vc-sketchSoft">
        <rect x="170" y="52" width="54" height="42" rx="2" />
        <path className="vc-sketchHair" d="M236 58 H270 M236 68 H260 M236 78 H270 M236 88 H248" />
        <path className="vc-sketchHair" d="M170 126 H270 M170 140 H254 M170 154 H266 M170 168 H242" />
        <rect x="170" y="200" width="24" height="42" rx="2" />
        <rect x="202" y="200" width="24" height="42" rx="2" />
        <rect x="234" y="200" width="36" height="42" rx="2" />
      </g>
      <g className="vc-sketchAccent">
        <rect x="300" y="42" width="16" height="3" rx="1.5" />
        <rect x="424" y="32" width="6" height="6" />
      </g>
      <g className="vc-sketchText">
        <text x="310" y="48">01</text>
        <text x="310" y="122">02</text>
        <text x="310" y="196">03</text>
      </g>
    </>
  )
}

export function StageSketch({ pageId, mode = 'empty' }: StageSketchProps) {
  return (
    <svg
      className={`vc-sketch is-${mode}`}
      viewBox="0 0 460 320"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <g className="vc-sketchFrame">
        <path d="M24 50 V24 H52" />
        <path d="M408 24 H436 V50" />
        <path d="M436 270 V296 H408" />
        <path d="M52 296 H24 V270" />
      </g>
      {pageId === 'product-images' ? <ProductSketch /> : null}
      {pageId === 'posters' ? <PosterSketch /> : null}
      {pageId === 'poster-remake' ? <RemakeSketch /> : null}
      {pageId === 'detail-page' ? <DetailSketch /> : null}
      {mode === 'waiting' ? (
        <g className="vc-sketchDots">
          <circle cx="218" cy="290" r="2.4" />
          <circle cx="232" cy="290" r="2.4" />
          <circle cx="246" cy="290" r="2.4" />
        </g>
      ) : null}
    </svg>
  )
}
