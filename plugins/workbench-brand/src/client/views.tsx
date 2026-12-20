import { useEffect } from 'react'
import {
  ArrowIcon, BrandMark, ChatIcon, PanelIcon, PlusIcon, PuzzleIcon, SlidersIcon, SparkIcon,
} from './brand-mark'
import { BRAND_TITLE } from './tokens'
import { Stage3Home } from './stage3/Stage3Home.tsx'

type Navigate = () => void

/** Keep the product title while this panel is mounted; restore on unmount. */
function useBrandTitle(): void {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const previous = document.title
    const apply = () => {
      if (document.title !== BRAND_TITLE) document.title = BRAND_TITLE
    }
    apply()
    const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(apply)
    if (observer !== undefined) {
      observer.observe(document.head ?? document.documentElement, { childList: true, subtree: true, characterData: true })
    }
    return () => {
      observer?.disconnect()
      if (document.title === BRAND_TITLE) document.title = previous
    }
  }, [])
}

/** Sidebar brand name occupied through `sidebar.brand.name` (paid for as a pair with the mark). */
export function BrandName() {
  return (
    <span className="no996-brand-name" data-no996-brand-name="">
      <span className="no996-brand-name__word">不加班</span>
      <span className="no996-brand-name__tag">AI 工作台</span>
    </span>
  )
}

/** Compact composer shortcut to the workbench panel; leaves native composer intact. */
export function ComposerBrandButton({ openWorkbench }: { openWorkbench: Navigate }) {
  return (
    <button
      type="button"
      className="no996-wb__composerBtn"
      data-no996-brand-entry="composer"
      aria-label="打开不加班 · 平面指挥"
      title="打开不加班 · 平面指挥"
      onClick={openWorkbench}
    >
      <BrandMark size={16} />
    </button>
  )
}

/** Additive settings page: documents the brand layer and links back to the workbench. */
export function BrandSettingsSection({
  close,
  openWorkbench,
}: {
  close: () => void
  openWorkbench: Navigate
}) {
  return (
    <section className="no996-brand-settings" data-no996-brand-settings="" aria-labelledby="no996-settings-title">
      <h2 id="no996-settings-title" className="no996-brand-settings__title">不加班品牌</h2>
      <div className="no996-brand-settings__card">
        <BrandMark size={44} />
        <div className="no996-brand-settings__copy">
          <strong>不加班 AI 工作台</strong>
          <p>品牌由客户端插件 <code>@no996/workbench-brand</code> 提供。停用插件后，侧栏品牌、平面指挥入口、输入区快捷入口与本页会一并释放，官方外观随即恢复。</p>
        </div>
      </div>
      <div className="no996-brand-settings__grid">
        <div className="no996-brand-settings__token">
          <span className="no996-brand-settings__swatch no996-brand-settings__swatch--orange" aria-hidden="true" />
          <div>
            <strong>暖橙主色</strong>
            <span>通过官方 <code>ctx.theme.overrideTokens</code> 调整 <code>--dsw-alias-brand-primary</code>，亮/暗色分别取值。</span>
          </div>
        </div>
        <div className="no996-brand-settings__token">
          <span className="no996-brand-settings__swatch no996-brand-settings__swatch--radius" aria-hidden="true" />
          <div>
            <strong>圆角与表面</strong>
            <span>自有界面复用 <code>--dsw-radius-*</code>、<code>--dsw-alias-bg-*</code> 与 <code>--dsw-alias-label-*</code> 语义令牌，跟随宿主亮暗主题。</span>
          </div>
        </div>
      </div>
      <div className="no996-brand-settings__actions">
        <button
          type="button"
          className="no996-wb__btn no996-wb__btn--primary no996-brand-settings__back"
          onClick={() => { close(); openWorkbench() }}
        >
          回到首页
          <ArrowIcon />
        </button>
      </div>
    </section>
  )
}

/**
 * The workbench home: a real, honest 平面指挥 empty state plus cards that
 * navigate to native DSH capabilities. No task, member, or model result is
 * fabricated here; business modules arrive as later plugins.
 */
function LegacyWorkbenchHome({
  openConversation,
  openPlugins,
}: {
  openConversation: Navigate
  openPlugins: Navigate
}) {
  useBrandTitle()
  return (
    <section className="no996-wb" data-no996-brand-root="" aria-label="不加班 · 工作台首页">
      <div className="no996-wb__inner">
        <header className="no996-wb__header">
          <div className="no996-wb__identity">
            <BrandMark size={40} />
            <div className="no996-wb__identityText">
              <span className="no996-wb__eyebrow">不加班 AI 工作台</span>
              <h1 className="no996-wb__title">平面指挥</h1>
            </div>
          </div>
          <span className="no996-wb__hostBadge">
            <span className="no996-wb__hostDot" aria-hidden="true" />
            官方 DSH Web · 原生工作区
          </span>
        </header>

        <section className="no996-wb__hero" aria-labelledby="no996-hero-title">
          <div className="no996-wb__heroCopy">
            <span className="no996-wb__kicker">V3.0 · 工作台首页</span>
            <h2 id="no996-hero-title" className="no996-wb__heroTitle">
              把今天的工作，
              <br />
              交给一条清晰的主线。
            </h2>
            <p className="no996-wb__lead">
              这里是不加班工作台的平面指挥页。团队、任务与业务待办接入后会在下方如实呈现；当前还没有可展示的业务数据，也不替你预填任何结果。
            </p>
            <div className="no996-wb__actions">
              <button
                type="button"
                className="no996-wb__btn no996-wb__btn--primary"
                onClick={openConversation}
                data-no996-action="open-conversation"
              >
                进入原生对话
                <ArrowIcon />
              </button>
              <button
                type="button"
                className="no996-wb__btn no996-wb__btn--ghost"
                onClick={openPlugins}
                data-no996-action="open-plugins"
              >
                管理插件
              </button>
            </div>
            <p className="no996-wb__hint">对话、工具审批与任务执行都留在官方 DSH 原生界面中，不在这里伪造任务或模型输出。</p>
          </div>

          <div className="no996-wb__board" role="group" aria-label="平面指挥空态">
            <div className="no996-wb__boardTop">
              <span className="no996-wb__boardLabel">平面指挥 · 空态</span>
              <span className="no996-wb__boardChip">尚未接入团队</span>
            </div>
            <div className="no996-wb__node no996-wb__node--root">
              <span className="no996-wb__nodeBadge" aria-hidden="true"><SparkIcon size={17} /></span>
              <div className="no996-wb__nodeText">
                <strong>总大脑 · 总指挥</strong>
                <span>交办与调度从这里发起</span>
              </div>
              <span className="no996-wb__nodeKey">入口</span>
            </div>
            <div className="no996-wb__connector" aria-hidden="true"><span /></div>
            <div className="no996-wb__emptyLane">
              <span className="no996-wb__emptyIcon" aria-hidden="true"><PlusIcon size={18} /></span>
              <div className="no996-wb__emptyText">
                <strong>等待接入团队与任务</strong>
                <span>岗位、职责与运行记录接入后，会在这里如实展开。</span>
              </div>
            </div>
            <div className="no996-wb__chips" aria-label="当前可复用的官方原生能力">
              <span>原生会话</span>
              <span>工具与审批</span>
              <span>模型设置</span>
              <span>插件管理</span>
            </div>
          </div>
        </section>

        <section className="no996-wb__section" aria-labelledby="no996-entry-title">
          <div className="no996-wb__sectionHead">
            <div>
              <h2 id="no996-entry-title" className="no996-wb__sectionTitle">工作台入口</h2>
              <p className="no996-wb__sectionLead">直接进入官方 DSH 的原生能力，不复制第二套聊天或设置。</p>
            </div>
            <span className="no996-wb__tag">原生复用</span>
          </div>
          <div className="no996-wb__cards">
            <button
              type="button"
              className="no996-wb__card no996-wb__card--action"
              onClick={openConversation}
              data-no996-card="conversation"
            >
              <div className="no996-wb__cardTop">
                <span className="no996-wb__cardIcon" aria-hidden="true"><ChatIcon /></span>
                <span className="no996-wb__pill">官方能力</span>
              </div>
              <h3 className="no996-wb__cardTitle">原生对话</h3>
              <p className="no996-wb__cardText">新建或继续会话，使用官方流式消息、工具调用、权限审批与停止。</p>
              <span className="no996-wb__cardLink">打开对话 <ArrowIcon size={14} /></span>
            </button>
            <button
              type="button"
              className="no996-wb__card no996-wb__card--action"
              onClick={openPlugins}
              data-no996-card="plugins"
            >
              <div className="no996-wb__cardTop">
                <span className="no996-wb__cardIcon" aria-hidden="true"><PuzzleIcon /></span>
                <span className="no996-wb__pill">官方能力</span>
              </div>
              <h3 className="no996-wb__cardTitle">插件管理</h3>
              <p className="no996-wb__cardText">查看已安装插件、启用或停用。不加班品牌插件也可以在这里随时停用，恢复官方外观。</p>
              <span className="no996-wb__cardLink">打开插件管理 <ArrowIcon size={14} /></span>
            </button>
            <div className="no996-wb__card no996-wb__card--info" data-no996-card="settings">
              <div className="no996-wb__cardTop">
                <span className="no996-wb__cardIcon" aria-hidden="true"><SlidersIcon /></span>
                <span className="no996-wb__pill no996-wb__pill--quiet">官方能力</span>
              </div>
              <h3 className="no996-wb__cardTitle">模型与设置</h3>
              <p className="no996-wb__cardText">模型、账号连接、外观、字体与开发者工具由官方设置页统一管理，不在这里复制入口。</p>
              <span className="no996-wb__kbdHint">侧栏左下角 <kbd>更多</kbd> → <kbd>设置</kbd></span>
            </div>
          </div>
        </section>

        <footer className="no996-wb__foot">
          <span>不加班 AI 工作台</span>
          <span className="no996-wb__footDot" aria-hidden="true">·</span>
          <span>品牌插件 @no996/workbench-brand</span>
          <span className="no996-wb__footDot" aria-hidden="true">·</span>
          <span>在插件管理停用即恢复官方外观</span>
        </footer>
      </div>
    </section>
  )
}

/** The stage-3 native homepage: five organization templates, three shared views, and real Agent Teams projections. */
export function WorkbenchHome({
  openConversation,
  openPlugins,
  sessions,
  uiWorkspace,
}: {
  openConversation: Navigate
  openPlugins: Navigate
  sessions?: any
  uiWorkspace?: { openSession?: (sessionId: string) => void } | null
}) {
  useBrandTitle()
  return (
    <Stage3Home
      openConversation={openConversation}
      openPlugins={openPlugins}
      sessions={sessions}
      uiWorkspace={uiWorkspace}
    />
  )
}

export { PanelIcon }
