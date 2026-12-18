import {
  DEMO_PRODUCT_ID,
  DETAIL_THEME_BY_ID,
  POSTER_THEME_BY_ID,
} from './catalog.ts'
import {
  detailHistoryItems,
  detailScreens,
  posterCopyById,
  referencePoster,
  samplePosters,
} from './fixtures.ts'
import type {
  ReferenceDetailTheme,
  ReferenceImage,
  ReferencePhotoAsset,
  ReferencePhotoAngleId,
  ReferencePoster,
  ReferencePosterCopy,
  ReferencePosterPalette,
  ReferencePosterSizeId,
} from './types.ts'

/**
 * 五页 UI 参考共用的本地示例素材。
 *
 * 所有图片都是本文件生成的 `data:image/svg+xml` 矢量（或未来可替换为同源静态文件），
 * 不包含外网热链、脚本、外链字体或远程资源；页面只需把它们当作普通 `<img src>` 渲染。
 * 这里只编辑受控的虚构文案，不接受用户输入拼进 SVG。
 */

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function dataUrl(svg: string): string {
  const compact = svg.replace(/\s{2,}/g, ' ').replace(/>\s+</g, '><').trim()
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(compact)}`
}

const FONT = "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif"

function linesOf(value: string, maxChars: number, maxLines: number): string[] {
  const out: string[] = []
  for (const raw of value.split('\n')) {
    let rest = raw
    while (rest.length > maxChars && out.length < maxLines) {
      out.push(rest.slice(0, maxChars))
      rest = rest.slice(maxChars)
    }
    if (out.length < maxLines) out.push(rest)
    if (out.length >= maxLines) break
  }
  return out.slice(0, maxLines)
}

function svgTextLines(
  lines: string[],
  x: number,
  startY: number,
  options: { size: number; lineHeight: number; fill: string; weight?: number; anchor?: 'start' | 'middle'; opacity?: number },
): string {
  const { size, lineHeight, fill, weight = 400, anchor = 'start', opacity = 1 } = options
  return lines
    .map(
      (line, i) =>
        `<text x="${x}" y="${startY + i * lineHeight}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" opacity="${opacity}" text-anchor="${anchor}">${esc(line)}</text>`,
    )
    .join('')
}

/* ------------------------------------------------------------------ */
/* 产品 / 场景示例图（640 × 800）                                      */
/* ------------------------------------------------------------------ */

type CanView = 'front' | 'side' | 'back'

/** 在局部坐标（约 200 × 380）里画一件示例“AI超级助理”包装（沿用原有轮廓），供图片与海报复用。 */
function canArt(options: {
  x: number
  y: number
  scale?: number
  rotate?: number
  view?: CanView
  body?: string
  band?: string
  accent?: string
  ink?: string
}): string {
  const {
    x,
    y,
    scale = 1,
    rotate = 0,
    view = 'front',
    body = '#f8f1dd',
    band = '#3f7a4e',
    accent = '#d9ef86',
    ink = '#20352a',
  } = options
  const label =
    view === 'side'
      ? `<rect x="72" y="126" width="56" height="142" fill="${band}"/><circle cx="100" cy="168" r="10" fill="${accent}" opacity=".85"/><circle cx="100" cy="204" r="6" fill="${accent}" opacity=".6"/>`
      : view === 'back'
        ? `<rect x="38" y="108" width="124" height="180" rx="6" fill="#fffaf0" opacity=".72"/>
           ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="50" y="${126 + i * 18}" width="${i === 0 ? 78 : 94}" height="6" rx="3" fill="${ink}" opacity=".38"/>`).join('')}
           <rect x="50" y="246" width="42" height="26" fill="${ink}" opacity=".55"/>
           ${[0, 1, 2, 3, 4].map((i) => `<rect x="${98 + i * 4}" y="246" width="2" height="26" fill="${ink}" opacity=".55"/>`).join('')}`
        : `<rect x="14" y="120" width="172" height="146" fill="${band}"/>
           <rect x="14" y="120" width="172" height="8" fill="${accent}" opacity=".9"/>
           <rect x="14" y="258" width="172" height="8" fill="${accent}" opacity=".9"/>
           <text x="100" y="186" text-anchor="middle" font-family="${FONT}" font-size="42" font-weight="800" fill="${accent}">AI助理</text>
           <text x="100" y="218" text-anchor="middle" font-family="${FONT}" font-size="22" font-weight="600" fill="#ffffff">超级助理</text>
           <text x="100" y="246" text-anchor="middle" font-family="${FONT}" font-size="11" fill="${accent}">本地部署 · 一套</text>
           <circle cx="154" cy="146" r="8" fill="${accent}" opacity=".75"/>
           <circle cx="170" cy="166" r="4" fill="${accent}" opacity=".6"/>
           <circle cx="42" cy="232" r="5" fill="${accent}" opacity=".55"/>`

  return `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">
    <ellipse cx="100" cy="366" rx="88" ry="12" fill="#1f2a22" opacity=".16"/>
    <rect x="12" y="28" width="176" height="332" rx="28" fill="${body}" stroke="#2f3b33" stroke-width="3"/>
    <ellipse cx="100" cy="28" rx="88" ry="17" fill="#d8dcc8" stroke="#2f3b33" stroke-width="3"/>
    <ellipse cx="100" cy="29" rx="68" ry="9" fill="#c3c9b2" stroke="#2f3b33" stroke-width="1.5"/>
    <path d="M84 26 q16 -10 32 0" fill="none" stroke="#8c937e" stroke-width="3" stroke-linecap="round"/>
    <rect x="28" y="54" width="15" height="284" rx="7.5" fill="#ffffff" opacity=".42"/>
    <rect x="162" y="70" width="8" height="250" rx="4" fill="#000000" opacity=".06"/>
    ${label}
    <rect x="12" y="330" width="176" height="22" rx="12" fill="#c6ccb6" opacity=".65"/>
  </g>`
}

function photoFrame(inner: string, background: string, label: string, caption: string, fg = '#24382d'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800" viewBox="0 0 640 800">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${background}"/>
        <stop offset="1" stop-color="#ffffff" stop-opacity=".55"/>
      </linearGradient>
    </defs>
    <rect width="640" height="800" fill="url(#bg)"/>
    ${inner}
    <rect x="28" y="28" width="150" height="40" rx="20" fill="#ffffff" opacity=".78"/>
    <text x="103" y="55" text-anchor="middle" font-family="${FONT}" font-size="19" font-weight="700" fill="${fg}">${esc(label)}</text>
    <rect x="28" y="736" width="332" height="38" rx="19" fill="#ffffff" opacity=".82"/>
    <text x="46" y="762" font-family="${FONT}" font-size="16" font-weight="600" fill="${fg}">${esc(caption)}</text>
  </svg>`
}

function bubbles(cx: number, cy: number, r: number, fill: string, opacity = 0.65): string {
  return [
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" opacity="${opacity}"/>`,
    `<circle cx="${cx + r * 1.4}" cy="${cy - r * 0.9}" r="${r * 0.55}" fill="${fill}" opacity="${opacity * 0.8}"/>`,
    `<circle cx="${cx - r * 1.2}" cy="${cy + r * 0.8}" r="${r * 0.38}" fill="${fill}" opacity="${opacity * 0.7}"/>`,
  ].join('')
}

function citrusSlice(cx: number, cy: number, r: number): string {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315]
    .map(
      (angle) =>
        `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos((angle * Math.PI) / 180) * (r - 10)}" y2="${cy + Math.sin((angle * Math.PI) / 180) * (r - 10)}" stroke="#f3d98d" stroke-width="4"/>`,
    )
    .join('')
  return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="#d8e27e" stroke="#9fb456" stroke-width="7"/>
    <circle cx="${cx}" cy="${cy}" r="${r - 12}" fill="#f5e7a8"/>${spokes}
    <circle cx="${cx}" cy="${cy}" r="10" fill="#fbf1c8"/></g>`
}

function photoSvg(variant: string): string {
  switch (variant) {
    case 'front':
      return photoFrame(
        `<ellipse cx="320" cy="662" rx="236" ry="42" fill="#c3d2ab" opacity=".55"/>
         ${canArt({ x: 218, y: 154, scale: 1.42 })}`,
        '#edf1df',
        '正面',
        '正面 · 白底示例主图',
      )
    case 'angle-45':
      return photoFrame(
        `<ellipse cx="322" cy="668" rx="238" ry="40" fill="#b7c9a5" opacity=".55"/>
         ${canArt({ x: 224, y: 150, scale: 1.4, rotate: -8 })}`,
        '#e4eedc',
        '45°',
        '45° · 侧转层次示例',
      )
    case 'side':
      return photoFrame(
        `<rect x="96" y="600" width="448" height="70" rx="30" fill="#c9d8b4" opacity=".6"/>
         ${canArt({ x: 220, y: 156, scale: 1.42, view: 'side' })}`,
        '#edf1e4',
        '侧面',
        '侧面 · 外观示例',
      )
    case 'back':
      return photoFrame(
        `<ellipse cx="320" cy="664" rx="220" ry="38" fill="#c3d2ab" opacity=".5"/>
         ${canArt({ x: 220, y: 154, scale: 1.42, view: 'back' })}`,
        '#eef0e6',
        '背面',
        '背面 · 规格与费用示例',
      )
    case 'top':
      return photoFrame(
        `<circle cx="320" cy="410" r="206" fill="#1f2a22" opacity=".1"/>
         <circle cx="320" cy="392" r="196" fill="#f8f1dd" stroke="#2f3b33" stroke-width="4"/>
         <circle cx="320" cy="392" r="172" fill="#d4d9c2" stroke="#2f3b33" stroke-width="3"/>
         <circle cx="320" cy="392" r="140" fill="#c7cdb4" opacity=".6"/>
         <rect x="298" y="330" width="44" height="118" rx="22" fill="#e7e8d8" stroke="#55614f" stroke-width="3"/>
         <ellipse cx="320" cy="386" rx="42" ry="30" fill="#f7f2e5" stroke="#55614f" stroke-width="3"/>
         <circle cx="320" cy="386" r="12" fill="#b9c1a4"/>
         ${bubbles(470, 270, 16, '#ffffff', 0.6)}${bubbles(170, 520, 12, '#ffffff', 0.55)}
         <text x="320" y="640" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="700" fill="#46543f">AI超级助理 · 本地部署</text>`,
        '#e8f0df',
        '俯视',
        '俯视 · 包装与细节示例',
      )
    case 'detail':
      return photoFrame(
        `<circle cx="410" cy="420" r="190" fill="#ffffff" opacity=".14"/>
         ${bubbles(250, 330, 42, '#ffffff', 0.35)}
         ${bubbles(470, 560, 30, '#ffffff', 0.3)}
         ${bubbles(360, 250, 20, '#ffffff', 0.55)}
         ${citrusSlice(420, 430, 152)}
         <circle cx="250" cy="560" r="26" fill="#ffffff" opacity=".32"/>
         <circle cx="290" cy="600" r="14" fill="#ffffff" opacity=".4"/>
         <text x="320" y="690" text-anchor="middle" font-family="${FONT}" font-size="22" font-weight="700" fill="#f7f4df">本地资料库 × 真实业务资料</text>`,
        '#2f6653',
        '细节',
        '细节 · 资料库与界面特写',
      )
    case 'package':
      return photoFrame(
        `<ellipse cx="320" cy="664" rx="270" ry="44" fill="#1f2a22" opacity=".14"/>
         <rect x="118" y="262" width="404" height="322" rx="28" fill="#e7d8b9" stroke="#7a6a50" stroke-width="4"/>
         <rect x="118" y="262" width="404" height="88" rx="28" fill="#3f7a4e"/>
         <rect x="118" y="322" width="404" height="28" fill="#3f7a4e"/>
         <text x="320" y="318" text-anchor="middle" font-family="${FONT}" font-size="32" font-weight="800" fill="#f5f0d8">AI超级助理</text>
         <text x="320" y="376" text-anchor="middle" font-family="${FONT}" font-size="18" fill="#6f5f48">一套 · 本地部署工作台</text>
         ${canArt({ x: 164, y: 348, scale: 0.78 })}
         ${canArt({ x: 330, y: 348, scale: 0.78 })}`,
        '#f1e8d5',
        '包装',
        '包装 · 整套交付物陈列示例',
      )
    case 'scene-ice':
      return photoFrame(
        `<circle cx="500" cy="150" r="72" fill="#f3d67f" opacity=".7"/>
         <rect x="0" y="590" width="640" height="210" fill="#d6b790"/>
         <rect x="0" y="590" width="640" height="16" fill="#b8966f" opacity=".6"/>
         ${canArt({ x: 290, y: 252, scale: 1.05 })}
         <rect x="128" y="396" width="128" height="216" rx="22" fill="#eef8f5" opacity=".72" stroke="#ffffff" stroke-width="4"/>
         <rect x="150" y="432" width="46" height="46" rx="9" fill="#ffffff" opacity=".7" transform="rotate(-12 173 455)"/>
         <rect x="188" y="486" width="42" height="42" rx="9" fill="#ffffff" opacity=".55" transform="rotate(16 209 507)"/>
         <rect x="160" y="540" width="38" height="38" rx="8" fill="#ffffff" opacity=".45" transform="rotate(-6 179 559)"/>
         ${citrusSlice(486, 628, 56)}
         ${bubbles(540, 360, 16, '#ffffff', 0.55)}`,
        '#dcebe1',
        '场景 · 内容创作',
        '朋友圈内容创作 · 场景示例',
      )
    case 'scene-commute':
      return photoFrame(
        `<rect x="86" y="100" width="468" height="300" rx="22" fill="#cfe2e5" opacity=".55"/>
         <rect x="110" y="124" width="150" height="250" rx="10" fill="#b3cfd4" opacity=".5"/>
         <rect x="286" y="124" width="110" height="250" rx="10" fill="#c5dadb" opacity=".45"/>
         <rect x="422" y="124" width="108" height="250" rx="10" fill="#b3cfd4" opacity=".4"/>
         <path d="M184 340 q0 -118 120 -118 q120 0 120 118" fill="none" stroke="#8d785c" stroke-width="16" stroke-linecap="round"/>
         <rect x="160" y="326" width="304" height="330" rx="34" fill="#eadfc7" stroke="#8d785c" stroke-width="4"/>
         <rect x="160" y="452" width="304" height="14" fill="#cdbfa1" opacity=".7"/>
         ${canArt({ x: 366, y: 244, scale: 0.82, rotate: 8 })}
         <rect x="150" y="404" width="132" height="132" rx="16" fill="none" stroke="#c7b690" stroke-width="4"/>
         <text x="312" y="614" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="700" fill="#6e5d45">打开电脑就能用</text>`,
        '#e4ece6',
        '场景 · 移动办公',
        '移动办公 · 场景示例',
      )
    case 'scene-party':
      return photoFrame(
        `<circle cx="120" cy="170" r="80" fill="#f4c9a4" opacity=".45"/>
         <circle cx="540" cy="220" r="120" fill="#f4df9b" opacity=".4"/>
         <rect x="0" y="596" width="640" height="204" fill="#d7b48d"/>
         ${canArt({ x: 92, y: 344, scale: 0.84, rotate: -7 })}
         ${canArt({ x: 250, y: 300, scale: 0.96 })}
         ${canArt({ x: 412, y: 344, scale: 0.84, rotate: 7 })}
         ${bubbles(170, 250, 14, '#ffffff', 0.7)}${bubbles(520, 120, 20, '#ffffff', 0.55)}
         <circle cx="500" cy="560" r="12" fill="#e9a45d" opacity=".6"/>
         <circle cx="160" cy="600" r="9" fill="#7fae6d" opacity=".6"/>
         <text x="320" y="710" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="700" fill="#6e5138">团队一起用 · 示例</text>`,
        '#f4ecdd',
        '场景 · 团队协作',
        '团队协作 · 场景示例',
      )
    case 'output-white':
      return photoFrame(
        `<ellipse cx="320" cy="662" rx="210" ry="30" fill="#6e7a68" opacity=".14"/>
         ${canArt({ x: 218, y: 158, scale: 1.42 })}
         <text x="320" y="706" text-anchor="middle" font-family="${FONT}" font-size="18" font-weight="700" fill="#5d6858">示例输出 · 白底主图</text>`,
        '#fafaf6',
        '白底主图 · 示例输出',
        '输出示例 · 非真实生成结果',
        '#3f4c3c',
      )
    case 'output-scene':
      return photoFrame(
        `<circle cx="490" cy="170" r="66" fill="#f3d67f" opacity=".65"/>
         <rect x="0" y="588" width="640" height="212" fill="#d6b790"/>
         ${canArt({ x: 300, y: 256, scale: 1.02 })}
         <rect x="130" y="388" width="140" height="224" rx="24" fill="#eef8f5" opacity=".72" stroke="#ffffff" stroke-width="4"/>
         <rect x="154" y="430" width="52" height="52" rx="10" fill="#ffffff" opacity=".7" transform="rotate(-12 180 456)"/>
         <rect x="198" y="494" width="46" height="46" rx="10" fill="#ffffff" opacity=".55" transform="rotate(16 221 517)"/>
         ${citrusSlice(476, 620, 54)}
         <text x="320" y="706" text-anchor="middle" font-family="${FONT}" font-size="18" font-weight="700" fill="#6b563c">示例输出 · 场景图</text>`,
        '#e2efe4',
        '场景图 · 示例输出',
        '输出示例 · 非真实生成结果',
      )
    case 'output-annotation':
      return photoFrame(
        `${canArt({ x: 130, y: 196, scale: 1.14 })}
         <g stroke="#3f7a4e" stroke-width="3" fill="none">
           <path d="M340 300 L420 252 L520 252"/>
           <path d="M342 420 L420 404 L520 404"/>
           <path d="M336 540 L420 558 L520 558"/>
         </g>
         ${[
           { y: 232, text: '本地部署' },
           { y: 386, text: '一台电脑一套' },
           { y: 540, text: '按改稿更新要求' },
         ]
           .map(
             (item) =>
               `<rect x="420" y="${item.y}" width="${item.text.length * 19 + 36}" height="42" rx="21" fill="#3f7a4e"/><text x="${438}" y="${item.y + 28}" font-family="${FONT}" font-size="19" font-weight="700" fill="#f7f6e7">${esc(item.text)}</text>`,
           )
           .join('')}
         <text x="320" y="696" text-anchor="middle" font-family="${FONT}" font-size="18" font-weight="700" fill="#4b5d4a">示例输出 · 卖点标注图</text>`,
        '#edf1e2',
        '卖点标注图 · 示例输出',
        '输出示例 · 非真实生成结果',
      )
    default:
      return photoFrame('', '#eef2e6', '示例图', '示例素材')
  }
}

function photo(
  id: string,
  angle: ReferencePhotoAngleId,
  label: string,
  alt: string,
  palette: string[],
  extra: Partial<ReferencePhotoAsset> = {},
): ReferencePhotoAsset {
  const view = id === 'photo-front' || id === 'photo-angle-45' || id === 'photo-side' || id === 'photo-back'
    ? id.replace('photo-', '')
    : id === 'photo-top'
      ? 'top'
      : id === 'photo-detail'
        ? 'detail'
        : id === 'photo-package'
          ? 'package'
          : id === 'scene-ice'
            ? 'scene-ice'
            : id === 'scene-commute'
              ? 'scene-commute'
              : id === 'scene-party'
                ? 'scene-party'
                : id === 'output-white'
                  ? 'output-white'
                  : id === 'output-scene'
                    ? 'output-scene'
                    : 'output-annotation'
  return {
    id,
    label,
    alt,
    width: 640,
    height: 800,
    src: dataUrl(photoSvg(view)),
    palette,
    productId: DEMO_PRODUCT_ID,
    angle,
    role: 'source',
    ...extra,
  }
}

export const demoSourcePhotos: readonly ReferencePhotoAsset[] = [
  photo('photo-front', 'front', '正面', 'AI超级助理正面白底示例图', ['#edf1df', '#c3d2ab', '#3f7a4e'], { isMain: true }),
  photo('photo-angle-45', 'angle-45', '45°', 'AI超级助理 45° 侧转示例图', ['#e4eedc', '#b7c9a5', '#3f7a4e']),
  photo('photo-side', 'side', '侧面', 'AI超级助理侧面示例图', ['#edf1e4', '#c9d8b4', '#3f7a4e']),
  photo('photo-back', 'back', '背面', 'AI超级助理背面规格示例图', ['#eef0e6', '#c3d2ab', '#3f7a4e']),
  photo('photo-top', 'top', '俯视', 'AI超级助理包装俯视示例图', ['#e8f0df', '#c7cdb4', '#3f7a4e']),
  photo('photo-detail', 'detail', '细节', '资料库与界面细节示例图', ['#2f6653', '#d8e27e', '#f7f4df']),
  photo('photo-package', 'package', '包装', 'AI超级助理整套交付物示例图', ['#f1e8d5', '#e7d8b9', '#3f7a4e']),
  photo('scene-ice', 'scene', '场景', '朋友圈内容创作的 AI超级助理场景示例图', ['#dcebe1', '#d6b790', '#3f7a4e'], { sceneLabel: '内容创作' }),
]

const sceneIce = demoSourcePhotos.find((item) => item.id === 'scene-ice')!

export const demoSceneImages: readonly ReferencePhotoAsset[] = [
  sceneIce,
  photo('scene-commute', 'scene', '场景', '移动办公的 AI超级助理场景示例图', ['#e4ece6', '#eadfc7', '#8d785c'], { sceneLabel: '移动办公' }),
  photo('scene-party', 'scene', '场景', '团队协作的 AI超级助理场景示例图', ['#f4ecdd', '#d7b48d', '#f4c9a4'], { sceneLabel: '团队协作' }),
]

export const demoOutputPreviews: readonly ReferencePhotoAsset[] = [
  photo('output-white', 'front', '白底主图', 'AI超级助理白底主图示例输出', ['#fafaf6', '#e8e6da', '#3f7a4e'], {
    role: 'output',
    outputKind: 'white-background',
    isMain: true,
  }),
  photo('output-scene', 'scene', '场景图', 'AI超级助理内容创作场景图示例输出', ['#e2efe4', '#d6b790', '#3f7a4e'], {
    role: 'output',
    outputKind: 'scene',
    sceneLabel: '内容创作',
  }),
  photo('output-annotation', 'detail', '卖点标注图', 'AI超级助理卖点标注图示例输出', ['#edf1e2', '#3f7a4e', '#f7f6e7'], {
    role: 'output',
    outputKind: 'selling-point-annotation',
  }),
]

/* ------------------------------------------------------------------ */
/* 模板海报 / 参考海报样张                                             */
/* ------------------------------------------------------------------ */

const POSTER_DIMENSIONS: Record<ReferencePosterSizeId, { width: number; height: number }> = {
  '3:4': { width: 720, height: 960 },
  '9:16': { width: 720, height: 1280 },
  '1:1': { width: 720, height: 720 },
}

function posterLayout(size: ReferencePosterSizeId) {
  if (size === '9:16') {
    return { titleSize: 68, titleStart: 170, titleLine: 84, subtitleY: 370, cardTop: 420, cardHeight: 480, bulletStart: 978, bulletLine: 44, ctaHeight: 64, ctaBottom: 28 }
  }
  if (size === '1:1') {
    return { titleSize: 44, titleStart: 128, titleLine: 54, subtitleY: 252, cardTop: 280, cardHeight: 190, bulletStart: 504, bulletLine: 31, ctaHeight: 56, ctaBottom: 20 }
  }
  return { titleSize: 60, titleStart: 164, titleLine: 74, subtitleY: 346, cardTop: 392, cardHeight: 292, bulletStart: 748, bulletLine: 40, ctaHeight: 62, ctaBottom: 26 }
}

function posterSvg(
  palette: ReferencePosterPalette,
  size: ReferencePosterSizeId,
  copy: ReferencePosterCopy,
  posterTitle: string,
): string {
  const { width: W, height: H } = POSTER_DIMENSIONS[size]
  const L = posterLayout(size)
  const titleLines = copy.title.split('\n')
  const cardX = 44
  const cardW = W - 88
  const cardY = L.cardTop
  const cardH = L.cardHeight
  const canScale = Math.min(1.05, (cardH - 28) / 380)
  const canX = cardX + cardW / 2 - 100 * canScale
  const canY = cardY + 22

  const titleMarkup = svgTextLines(titleLines, 44, L.titleStart, {
    size: L.titleSize,
    lineHeight: L.titleLine,
    fill: palette.foreground,
    weight: 800,
  })
  const subtitle = svgTextLines(linesOf(copy.subtitle, 20, 1), 46, L.subtitleY, {
    size: size === '1:1' ? 19 : 23,
    lineHeight: 30,
    fill: palette.muted,
    weight: 500,
  })
  const bullets = copy.bullets
    .slice(0, 3)
    .map((bullet, i) => {
      const y = L.bulletStart + i * L.bulletLine
      const bulletSize = size === '1:1' ? 17 : 21
      return `<circle cx="56" cy="${y - 7}" r="7" fill="${palette.accent}"/>
        <text x="76" y="${y}" font-family="${FONT}" font-size="${bulletSize}" font-weight="600" fill="${palette.foreground}">${esc(bullet)}</text>`
    })
    .join('')

  const ctaY = H - L.ctaBottom - L.ctaHeight
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" fill="${palette.background}"/>
    <circle cx="${W - 30}" cy="70" r="150" fill="${palette.accent}" opacity=".14"/>
    <circle cx="20" cy="${H - 40}" r="130" fill="${palette.accent}" opacity=".12"/>
    <rect x="44" y="46" width="${Math.min(cardW, 40 + copy.badge.length * 20)}" height="42" rx="21" fill="${palette.accent}"/>
    <text x="64" y="74" font-family="${FONT}" font-size="18" font-weight="700" fill="${palette.accentForeground}">${esc(copy.badge)}</text>
    ${titleMarkup}
    ${subtitle}
    <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="30" fill="${palette.surface}" stroke="${palette.border}" stroke-width="2"/>
    <circle cx="${cardX + 96}" cy="${cardY + cardH * 0.42}" r="${Math.min(64, cardH * 0.24)}" fill="${palette.accent}" opacity=".28"/>
    <circle cx="${cardX + cardW - 92}" cy="${cardY + cardH * 0.68}" r="${Math.min(50, cardH * 0.19)}" fill="${palette.accent}" opacity=".2"/>
    ${canArt({ x: canX, y: canY, scale: canScale })}
    ${bullets}
    <rect x="44" y="${ctaY}" width="${cardW}" height="${L.ctaHeight}" rx="${L.ctaHeight / 2}" fill="${palette.accent}"/>
    <text x="${W / 2}" y="${ctaY + L.ctaHeight / 2 + (size === '1:1' ? 7 : 8)}" text-anchor="middle" font-family="${FONT}" font-size="${size === '1:1' ? 20 : 23}" font-weight="800" fill="${palette.accentForeground}">${esc(copy.callToAction)}</text>
    <text x="${W / 2}" y="${H - 8}" text-anchor="middle" font-family="${FONT}" font-size="10" fill="${palette.muted}" opacity=".7">${esc(posterTitle)}</text>
  </svg>`
}

function posterImage(poster: ReferencePoster): ReferenceImage {
  const palette = POSTER_THEME_BY_ID[poster.theme]
  const copy = posterCopyById[poster.copyId] ?? posterCopyById['copy-reference']!
  const { width, height } = POSTER_DIMENSIONS[poster.size]
  return {
    id: poster.previewImageId,
    label: poster.title,
    alt: `${poster.title}（${palette.label} · ${poster.kind} · ${poster.size}）UI 预览样张`,
    width,
    height,
    src: dataUrl(posterSvg(palette, poster.size, copy, poster.title)),
    palette: [palette.background, palette.surface, palette.accent],
  }
}

export const demoPosterImages: readonly ReferenceImage[] = [
  posterImage(referencePoster),
  ...samplePosters.map((poster) => posterImage(poster)),
]

/* ------------------------------------------------------------------ */
/* 电商详情页长图样张                                                   */
/* ------------------------------------------------------------------ */

function detailPreviewSvg(theme: ReferenceDetailTheme): { src: string; width: number; height: number } {
  const W = 720
  const screenOuter = 500
  const H = detailScreens.length * screenOuter + 16
  const cards = detailScreens
    .map((screen, i) => {
      const x = 28
      const y = 16 + i * screenOuter
      const w = W - 56
      const h = screenOuter - 28
      const titleLines = linesOf(screen.title, 15, 2)
      const bodyLines = linesOf(screen.body, 22, 2)
      return `<g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="26" fill="${theme.surface}" stroke="${theme.border}" stroke-width="2"/>
        <rect x="${x + 24}" y="${y + 24}" width="${screen.role.length * 18 + 32}" height="32" rx="16" fill="${theme.accent}"/>
        <text x="${x + 40}" y="${y + 46}" font-family="${FONT}" font-size="16" font-weight="700" fill="${theme.accentForeground}">${esc(screen.role)}</text>
        ${svgTextLines(titleLines, x + 26, y + 104, { size: 31, lineHeight: 40, fill: theme.foreground, weight: 800 })}
        ${svgTextLines(bodyLines, x + 26, y + 188, { size: 18, lineHeight: 27, fill: theme.muted })}
        ${screen.bullets
          .slice(0, 2)
          .map(
            (bullet, j) =>
              `<circle cx="${x + 34}" cy="${y + 264 + j * 30}" r="5" fill="${theme.accent}"/><text x="${x + 48}" y="${y + 270 + j * 30}" font-family="${FONT}" font-size="16" font-weight="600" fill="${theme.foreground}">${esc(linesOf(bullet, 16, 1)[0] ?? '')}</text>`,
          )
          .join('')}
        <rect x="${x + w - 250}" y="${y + 68}" width="224" height="${h - 68 - 26}" rx="20" fill="${theme.background}" stroke="${theme.border}" stroke-width="2"/>
        <circle cx="${x + w - 138}" cy="${y + 190}" r="66" fill="${theme.accent}" opacity=".24"/>
        <rect x="${x + w - 180}" y="${y + 128}" width="84" height="170" rx="18" fill="#f8f1dd" stroke="#2f3b33" stroke-width="2"/>
        <rect x="${x + w - 180}" y="${y + 178}" width="84" height="70" fill="#3f7a4e"/>
        <text x="${x + w - 138}" y="${y + 222}" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="800" fill="#e4f19a">AI助理</text>
        <text x="${x + w - 138}" y="${y + 326}" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${theme.muted}">示例图 · ${esc(screen.imageId)}</text>
        <text x="${x + 26}" y="${y + h - 24}" font-family="${FONT}" font-size="13" fill="${theme.muted}">分屏 ${i + 1} · ${esc(screen.layout)} · UI 预览</text>
      </g>`
    })
    .join('')

  return {
    src: dataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <rect width="${W}" height="${H}" fill="${theme.background}"/>
      ${cards}
    </svg>`),
    width: W,
    height: H,
  }
}

export const demoDetailImages: readonly ReferenceImage[] = detailHistoryItems.map((item) => {
  const theme = DETAIL_THEME_BY_ID[item.theme]
  const preview = detailPreviewSvg(theme)
  return {
    id: item.previewImageId,
    label: item.title,
    alt: `${item.title}（${theme.label}主题 · 五屏长图）UI 预览样张`,
    width: preview.width,
    height: preview.height,
    src: preview.src,
    palette: [theme.background, theme.surface, theme.accent],
  }
})

/* ------------------------------------------------------------------ */
/* 统一索引                                                             */
/* ------------------------------------------------------------------ */

const uniqueImages = new Map<string, ReferenceImage>()
for (const image of [...demoSourcePhotos, ...demoSceneImages, ...demoOutputPreviews, ...demoPosterImages, ...demoDetailImages]) {
  uniqueImages.set(image.id, image)
}

/** 所有本地示例图的只读索引，按图片 id 取用（如 `demoImages['photo-front']`）。 */
export const demoImages: Readonly<Record<string, ReferenceImage>> = Object.fromEntries(uniqueImages)

export function getDemoImage(id: string): ReferenceImage | undefined {
  return demoImages[id]
}

export const demoImageCount = uniqueImages.size
