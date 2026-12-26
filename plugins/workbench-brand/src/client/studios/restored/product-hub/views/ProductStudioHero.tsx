/**
 * 产品中心编辑工作台主视觉：只展示真实产品数量、当前档案状态与入口。
 * 纯展示组件，不读写草稿或触发执行；新建入口仅转发页面回调。
 */
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { ProfileState } from '../view-model.ts'

export function ProductStudioHero(props: {
  readonly libraryEmpty: boolean
  readonly productCount: number
  readonly hostProductCount?: number
  readonly currentName: string
  readonly profileLabel: string
  readonly profileTone: ProfileState['tone']
  readonly confirmedStages: number
  readonly supplementSummary: string
  readonly connected: boolean
  readonly aiReason: string
  readonly onNewProduct: () => void
}) {
  const {
    libraryEmpty, productCount, hostProductCount = 0, currentName, profileLabel, profileTone, confirmedStages,
    supplementSummary, connected, aiReason, onNewProduct,
  } = props
  return (
    <section className="ph-hero" aria-label="产品工作室概览">
      <div className="ph-hero__top">
        <span className="ph-hero__mark">
          <span className="ph-hero__markSquare" aria-hidden="true" />
          产品工作室
          <em>PRODUCT STUDIO</em>
        </span>
        <span className="ph-hero__counts">
          已载入知识库产品引用 {hostProductCount} 条 · 本地单稿 1 份 · 已确认阶段 {confirmedStages}/3
        </span>
      </div>
      <div className="ph-hero__main">
        <div className="ph-hero__titleCol">
          <p className="ph-hero__title" aria-hidden="true">
            产品中心<span className="ph-hero__period">。</span>
          </p>
          <p className="ph-hero__legend">
            KNOWLEDGE<em>·</em>INSIGHT<em>·</em>SELLING POINTS
          </p>
        </div>
        <div className="ph-hero__side">
          <p className="ph-hero__desc">
            把产品介绍、原始资料和真实判断沉淀为三份可确认的档案：知识母文档、用户画像与消费场景、核心卖点。每一步由你核对后，才进入下一步。
          </p>
          <div className="ph-hero__entries">
            {libraryEmpty ? (
              <a className="ph-hero__anchor" href="#ph-start">
                从第一份产品资料开始 <span aria-hidden="true">↓</span>
              </a>
            ) : (
              <>
                <Button variant="primary" onClick={onNewProduct}>
                  新建产品
                </Button>
                <a className="ph-hero__anchor" href="#ph-dossier">
                  查看当前档案 <span aria-hidden="true">↓</span>
                </a>
              </>
            )}
          </div>
        </div>
      </div>
      <dl className="ph-hero__meta">
        <div>
          <dt>当前产品</dt>
          <dd title={libraryEmpty ? undefined : currentName}>{libraryEmpty ? '尚未创建' : currentName}</dd>
        </div>
        <div>
          <dt>档案状态</dt>
          <dd>
            <span className={`ph-state is-${profileTone}`}>{profileLabel}</span>
          </dd>
        </div>
        <div>
          <dt>资料补充</dt>
          <dd>{supplementSummary}</dd>
        </div>
        <div>
          <dt>AI 执行</dt>
          <dd title={connected ? '已连接当前空间官方会话' : aiReason}>
            {connected ? '已连接官方会话' : aiReason}
          </dd>
        </div>
      </dl>
    </section>
  )
}
