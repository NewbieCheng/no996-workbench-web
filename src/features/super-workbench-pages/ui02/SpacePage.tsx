import { useState } from 'react'
import { AtSign, Box, CloudOff } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { insertMention } from './logic.ts'
import { MissionTabs, PixelAvatar } from './shared.tsx'

export interface SpaceSeat {
  readonly id: string
  readonly person: string
  readonly label: string
  readonly sub: string
  readonly mention: string
  readonly x: number
  readonly y: number
}

/** 八个示例工位：AI总管、六个业务岗位与「我的工位」，对应静态等距场景中的占位。 */
export const SPACE_SEATS: readonly SpaceSeat[] = [
  { id: 'lead', person: 'lead', label: 'AI总管', sub: '乔木 · 总指挥台', mention: 'AI总管', x: 50, y: 30 },
  { id: 'product', person: 'product', label: '产品营销策划专家', sub: '林夏 · 卖点与场景', mention: '产品营销策划专家', x: 26, y: 44 },
  { id: 'designer', person: 'designer', label: '视觉设计', sub: '小满 · 主视觉', mention: '视觉设计', x: 62, y: 43 },
  { id: 'writer', person: 'writer', label: '内容创作', sub: '阿言 · 文案与脚本', mention: '内容创作', x: 41, y: 50 },
  { id: 'commerce', person: 'commerce', label: '电商转化', sub: '陆川 · 详情页', mention: '电商转化', x: 76, y: 52 },
  { id: 'sales', person: 'sales', label: '私域销售', sub: '苏禾 · 社群问答', mention: '私域销售', x: 26, y: 63 },
  { id: 'reviewer', person: 'reviewer', label: '内容合规审核', sub: '方舟 · 事实与用语', mention: '内容合规审核', x: 63, y: 64 },
  { id: 'me', person: 'me', label: '我的工位', sub: '汇总与确认', mention: '我', x: 47, y: 74 },
]

const GRID_LINES = [0.2, 0.4, 0.6, 0.8] as const
const TILE_POINTS = GRID_LINES.flatMap((t) => [
  `${iso(0, t).x.toFixed(1)},${iso(0, t).y.toFixed(1)} ${iso(1, t).x.toFixed(1)},${iso(1, t).y.toFixed(1)}`,
  `${iso(t, 0).x.toFixed(1)},${iso(t, 0).y.toFixed(1)} ${iso(t, 1).x.toFixed(1)},${iso(t, 1).y.toFixed(1)}`,
])
const RUG_A = [iso(0.2, 0.46), iso(0.58, 0.46), iso(0.58, 0.8), iso(0.2, 0.8)].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
const RUG_B = [iso(0.46, 0.2), iso(0.84, 0.2), iso(0.84, 0.54), iso(0.46, 0.54)].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')

function iso(u: number, v: number): { x: number; y: number } {
  return { x: 480 + (u - v) * 380, y: 300 + (u + v - 1) * 186 }
}

function IsoDesk({ x, y, tone }: { readonly x: number; readonly y: number; readonly tone: 'teal' | 'warm' | 'cool' }) {
  return (
    <g className={`ui02-iso-desk is-${tone}`} transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="34" rx="64" ry="18" className="ui02-iso-desk-shadow" />
      <polygon points="-60,0 0,30 0,41 -60,11" className="ui02-iso-desk-side" />
      <polygon points="0,30 60,0 60,11 0,41" className="ui02-iso-desk-side is-dark" />
      <polygon points="0,-30 60,0 0,30 -60,0" className="ui02-iso-desk-top" />
      <polygon points="-22,-18 2,-6 26,-18 2,-30" className="ui02-iso-screen" />
      <polygon points="-12,-15 2,-8 16,-15 2,-22" className="ui02-iso-key" />
      <ellipse cx="38" cy="6" rx="7" ry="4" className="ui02-iso-mug" />
    </g>
  )
}

function IsoPlant({ x, y, scale = 1 }: { readonly x: number; readonly y: number; readonly scale?: number }) {
  return (
    <g className="ui02-iso-plant" transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="22" rx="26" ry="9" className="ui02-iso-plant-shadow" />
      <polygon points="-14,-4 14,-4 10,24 -10,24" className="ui02-iso-pot" />
      <ellipse cx="0" cy="-4" rx="15" ry="5" className="ui02-iso-pot-rim" />
      <path d="M0 -8 C-6 -28 -24 -30 -28 -18 C-18 -12 -8 -6 0 -8 Z" className="ui02-iso-leaf" />
      <path d="M0 -8 C6 -34 26 -36 30 -20 C20 -12 8 -6 0 -8 Z" className="ui02-iso-leaf" />
      <path d="M0 -8 C-2 -32 4 -52 12 -48 C16 -34 10 -16 0 -8 Z" className="ui02-iso-leaf is-deep" />
    </g>
  )
}

/**
 * UI-02 · 3D 空间。使用纯 CSS + SVG 绘制等距“内容工作室”示例场景，不搬旧截图、
 * 不加载 3D 引擎；八个工位是静态离线占位，可点选查看说明并把 @岗位 填入共享草稿。
 */
export function SpacePage({ appearance, draft, setDraft, notify }: SuperPageProps) {
  const [mode, setMode] = useState<'scene' | 'list'>('scene')
  const [selectedId, setSelectedId] = useState('lead')
  const seat = SPACE_SEATS.find((item) => item.id === selectedId) ?? SPACE_SEATS[0]!

  function fillMention() {
    const result = insertMention(draft, seat.mention)
    if (result.value === draft) return
    setDraft(result.value)
    notify(`仅预览：已把 @${seat.mention} 填入共享草稿（未发送，也不会启动 3D 工位、成员或会话）。`)
  }

  return (
    <div
      className="ui02 ui02-space"
      data-ui02-page="space"
      data-ui02-dark={String(appearance.dark)}
      data-ui02-glow={appearance.glow ? 'on' : 'off'}
    >
      <MissionTabs active="space">
        <div className="ui02-segment" role="group" aria-label="空间展示方式">
          <button type="button" className={mode === 'scene' ? 'is-active' : ''} aria-pressed={mode === 'scene'} onClick={() => setMode('scene')}>示例场景</button>
          <button type="button" className={mode === 'list' ? 'is-active' : ''} aria-pressed={mode === 'list'} onClick={() => setMode('list')}>工位列表</button>
        </div>
        <span className="ui02-offline-tag"><CloudOff size={13} aria-hidden="true" />离线占位</span>
      </MissionTabs>

      {mode === 'scene' ? (
        <section className="ui02-diorama-card" aria-label="3D 空间示例场景（离线占位）">
          <div className="ui02-diorama-wrap">
            <div
              className="ui02-diorama"
              data-ui02-scene="sample"
              role="group"
              aria-label="内容工作室 3D 空间示例场景：等距平台、工位、绿植与八个岗位占位（离线示例）"
            >
              <span className="ui02-scene-sun" aria-hidden="true" />
              <span className="ui02-cloud is-one" aria-hidden="true" />
              <span className="ui02-cloud is-two" aria-hidden="true" />
              <div className="ui02-scene-head">
                <span className="ui02-scene-chip"><Box size={14} aria-hidden="true" />3D 空间 · 工位示意</span>
                <span className="ui02-offline-tag"><CloudOff size={13} aria-hidden="true" />示例场景 · 无真实 3D 引擎</span>
              </div>

              <svg className="ui02-iso" viewBox="0 0 960 560" aria-hidden="true" focusable="false">
                <ellipse cx="480" cy="524" rx="350" ry="20" className="ui02-iso-shadow" />
                <polygon points="100,300 480,486 480,508 100,322" className="ui02-iso-side-left" />
                <polygon points="860,300 480,486 480,508 860,322" className="ui02-iso-side-right" />
                <polygon points="480,114 860,300 480,486 100,300" className="ui02-iso-top" />
                {TILE_POINTS.map((points, index) => (
                  <polyline key={index} points={points} className="ui02-iso-tile" />
                ))}
                <polygon points="480,132 830,300 480,469 130,300" className="ui02-iso-border" />
                <polygon points={RUG_A} className="ui02-iso-rug is-a" />
                <polygon points={RUG_B} className="ui02-iso-rug is-b" />
                <ellipse cx="470" cy="390" rx="134" ry="44" className="ui02-iso-rug is-c" />
                <ellipse cx="480" cy="188" rx="112" ry="46" className="ui02-iso-dais-ring" />
                <ellipse cx="480" cy="182" rx="88" ry="35" className="ui02-iso-dais" />
                <ellipse cx="480" cy="178" rx="60" ry="23" className="ui02-iso-dais-inner" />

                <IsoDesk x={250} y={228} tone="teal" />
                <IsoDesk x={445} y={300} tone="cool" />
                <IsoDesk x={595} y={224} tone="warm" />
                <IsoDesk x={730} y={272} tone="warm" />
                <IsoDesk x={250} y={334} tone="teal" />
                <IsoDesk x={604} y={342} tone="cool" />
                <IsoDesk x={452} y={402} tone="warm" />

                <IsoPlant x={156} y={326} />
                <IsoPlant x={814} y={336} scale={0.86} />
                <IsoPlant x={702} y={430} scale={0.72} />

                <g className="ui02-iso-sign" transform="translate(182 242)">
                  <ellipse cx="0" cy="40" rx="34" ry="10" className="ui02-iso-plant-shadow" />
                  <polygon points="-30,0 0,15 0,36 -30,21" className="ui02-iso-board-side" />
                  <polygon points="0,15 30,0 30,21 0,36" className="ui02-iso-board-side is-dark" />
                  <polygon points="0,-15 30,0 0,15 -30,0" className="ui02-iso-board-top" />
                </g>
                <g className="ui02-iso-sign" transform="translate(776 408)">
                  <ellipse cx="0" cy="40" rx="34" ry="10" className="ui02-iso-plant-shadow" />
                  <polygon points="-30,0 0,15 0,36 -30,21" className="ui02-iso-board-side" />
                  <polygon points="0,15 30,0 30,21 0,36" className="ui02-iso-board-side is-dark" />
                  <polygon points="0,-15 30,0 0,15 -30,0" className="ui02-iso-board-top" />
                </g>
              </svg>

              {SPACE_SEATS.map((item) => {
                const selected = item.id === seat.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`ui02-seat${selected ? ' is-selected' : ''}`}
                    style={{ left: `${item.x}%`, top: `${item.y}%` }}
                    aria-label={`选择示例工位「${item.label}」（${item.sub}，离线占位）`}
                    aria-pressed={selected}
                    data-ui02-seat={item.id}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <PixelAvatar person={item.person} size={30} />
                    <span className="ui02-seat-copy">
                      <b>{item.label}</b>
                      <small>{item.sub}</small>
                    </span>
                  </button>
                )
              })}

              <span className="ui02-scene-foot">静态 SVG / CSS 等距示例场景 · 不加载真实 3D 引擎、模型或成员数据</span>
            </div>
          </div>
        </section>
      ) : (
        <section className="ui02-space-list-card" aria-label="示例工位列表">
          <div className="ui02-list-head">
            <div>
              <span className="ui02-eyebrow">工位列表 · 离线示例</span>
              <h2>内容工作室 · 8 个示例工位</h2>
              <p>与示例场景一一对应；所有工位均为占位状态，不代表真实成员在线或已分配。</p>
            </div>
          </div>
          <div className="ui02-seat-list">
            {SPACE_SEATS.map((item) => {
              const selected = item.id === seat.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`ui02-row${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  data-ui02-seat={item.id}
                  onClick={() => setSelectedId(item.id)}
                >
                  <PixelAvatar person={item.person} size={38} />
                  <span className="ui02-row-copy">
                    <b>{item.label}</b>
                    <small>{item.sub}</small>
                  </span>
                  <span className="ui02-pill ui02-tone-neutral">示例占位 · 未启动</span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <section className="ui02-seat-detail" aria-label="当前工位说明" data-ui02-seat-detail={seat.id}>
        <div className="ui02-seat-detail-main">
          <PixelAvatar person={seat.person} size={42} />
          <div>
            <span className="ui02-tag">示例工位 · 未启动</span>
            <b>{seat.label}</b>
            <p>{seat.sub}；此工位是静态示例占位，不代表真实成员在线、已分配或已就座。</p>
          </div>
        </div>
        <div className="ui02-seat-detail-actions">
          <button type="button" className="ui02-btn ui02-btn-primary" onClick={fillMention} aria-label={`把 @${seat.mention} 填入共享草稿（仅预览）`}>
            <AtSign size={15} aria-hidden="true" />填入 @岗位 到草稿
          </button>
          <button
            type="button"
            className="ui02-btn ui02-btn-ghost"
            onClick={() => notify('仅预览：3D 空间是静态 CSS/SVG 示例场景，不会移动真实视角、创建工位、启动成员或加载 3D 模型。')}
          >
            场景说明（预览）
          </button>
        </div>
      </section>
    </div>
  )
}
