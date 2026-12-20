/**
 * Embeddable host for the studio module.
 *
 * - `pageId` picks a registered page; `null` renders the 17-page directory.
 * - All 17 business pages render their own local-draft workspace; unknown ids
 *   render an honest error panel. `StudioPlaceholder` remains for future
 *   planned pages added to the registry.
 * - The stylesheet is injected once per mounted host tree and removed on
 *   unmount (or pass `injectStyle={false}` when the shell owns `STUDIOS_CSS`).
 */
import { useId } from 'react'
import { STUDIO_GROUPS, STUDIO_PAGES, findStudioPage } from './pages.ts'
import { StudioFrame } from './StudioFrame.tsx'
import { StudioPlaceholder } from './StudioPlaceholder.tsx'
import { TitlesStudio } from './TitlesStudio.tsx'
import { MomentsStudio } from './MomentsStudio.tsx'
import { DigitalHumanStudio, MaterialsStudio, VoiceStudio } from './pages/media.tsx'
import { PersonaStudio, PositionStudio, ProductHubStudio } from './pages/foundation.tsx'
import { DetailPageStudio, PosterRemakeStudio, PostersStudio, ProductImagesStudio } from './pages/visual.tsx'
import { CopyStudio, LiveScriptStudio, VideoScriptStudio, WechatStudio, XiaohongshuStudio } from './pages/content.tsx'
import { RestoredTitlesStudio } from './restored/titles.tsx'
import { RestoredMomentsStudio } from './restored/moments.tsx'
import { RestoredVideoScriptStudio, RestoredLiveScriptStudio } from './restored/script-lab.tsx'
import { RestoredPersonaStudio } from './restored/persona.tsx'
import { RestoredPositionStudio } from './restored/position.tsx'
import { RestoredXiaohongshuStudio } from './restored/xiaohongshu.tsx'
import { RestoredWechatStudio } from './restored/wechat-article.tsx'
import { RestoredVoiceStudio } from './restored/voice.tsx'
import { RestoredDigitalHumanStudio } from './restored/digital-human.tsx'
import { RestoredExtensionStudio } from './restored/extension.tsx'
import {
  RestoredDetailPageStudio,
  RestoredPosterRemakeStudio,
  RestoredPostersStudio,
  RestoredProductImagesStudio,
} from './restored/visual-studios.tsx'
import { RestoredProductHubStudio } from './restored/product-hub.tsx'
import { RestoredCopyStudio } from './restored/copy-studio.tsx'
import { StudioIcon } from './icons.tsx'
import { useStudioStyle } from './useStudioStyle.ts'
import type { StudioActions, StudioHostProps, StudioPageProps } from './types.ts'

function StudioDirectory({ actions, injectStyle = true }: StudioPageProps) {
  useStudioStyle(injectStyle)
  const titleId = useId()
  const ready = STUDIO_PAGES.filter((page) => page.status === 'ready')
  const planned = STUDIO_PAGES.filter((page) => page.status === 'planned')
  const groups = [...STUDIO_GROUPS].sort((a, b) => a.order - b.order)

  return (
    <section
      className="no996-studio no996-studio__directory"
      data-no996-studio-root=""
      data-studio-directory=""
      data-studio-ready-count={String(ready.length)}
      data-studio-planned-count={String(planned.length)}
      aria-labelledby={titleId}
    >
      <header className="no996-studio__head">
        <div className="no996-studio__headMain">
          <span className="no996-studio__icon" aria-hidden="true">
            <StudioIcon name="titles" size={22} />
          </span>
          <div className="no996-studio__headText">
            <span className="no996-studio__eyebrow">创作工具</span>
            <h1 className="no996-studio__title" id={titleId}>
              创作页
            </h1>
            <p className="no996-studio__sub">
              {planned.length === 0
                ? `共 ${STUDIO_PAGES.length} 个创作页，均已装配本地草稿；未连接真实执行时只做本地输入与官方对话交接，不会伪造结果、登录、保存正式数据或发布内容。`
                : `共 ${STUDIO_PAGES.length} 个创作页：${ready.length} 个已可用，${planned.length} 个为占位。所有页面都不会直接调用模型、登录、保存正式数据或发布内容。`}
            </p>
          </div>
        </div>
        {actions?.onBack ? (
          <div className="no996-studio__headSide">
            <button type="button" className="no996-studio__back" data-studio-back="" onClick={actions.onBack}>
              返回
            </button>
          </div>
        ) : null}
      </header>

      {groups.map((group) => {
        const entries = STUDIO_PAGES.filter((page) => page.group === group.id)
        if (entries.length === 0) return null
        return (
          <section
            key={group.id}
            className="no996-studio__group"
            data-studio-group={group.id}
            aria-label={group.label}
          >
            <h2 className="no996-studio__groupTitle">{group.label}</h2>
            <ul className="no996-studio__pageList">
              {entries.map((page) => {
                const content = (
                  <>
                    <span className="no996-studio__pageEntryIcon" aria-hidden="true">
                      <StudioIcon name={page.icon} size={18} />
                    </span>
                    <span className="no996-studio__pageEntryText">
                      <span className="no996-studio__pageEntryTitle">{page.label}</span>
                      <span className="no996-studio__pageEntrySummary">{page.summary}</span>
                    </span>
                    <span className={`no996-studio__entryBadge is-${page.status}`}>
                      {page.status === 'ready' ? '已可用' : '占位'}
                    </span>
                  </>
                )
                return (
                  <li key={page.pageId}>
                    {actions?.onSelectPage ? (
                      <button
                        type="button"
                        className="no996-studio__pageEntry"
                        data-studio-page-entry={page.pageId}
                        data-studio-page-status={page.status}
                        onClick={() => actions.onSelectPage?.(page.pageId)}
                      >
                        {content}
                      </button>
                    ) : (
                      <div
                        className="no996-studio__pageEntry"
                        data-studio-page-entry={page.pageId}
                        data-studio-page-status={page.status}
                      >
                        {content}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      <p className="no996-studio__directoryFoot" data-studio-directory-foot="">
        {planned.length === 0
          ? `全部 ${STUDIO_PAGES.length} 个创作页已装配：${ready.map((page) => page.label).join('、')}。所有页面只保存本地内存草稿，不自动生成、提交或发布。`
          : `已可用：${ready.map((page) => page.label).join('、')}。其余 ${planned.length} 页只保留入口与占位说明，尚未实现业务交互。`}
      </p>
    </section>
  )
}

export function StudioMissing({
  rawId,
  actions,
  injectStyle = true,
}: {
  readonly rawId: string
  readonly actions?: StudioActions
  readonly injectStyle?: boolean
}) {
  useStudioStyle(injectStyle)
  const titleId = useId()
  return (
    <section
      className="no996-studio"
      data-no996-studio-root=""
      data-studio-missing=""
      aria-labelledby={titleId}
    >
      <div className="no996-studio__missing">
        <span className="no996-studio__placeholderBadge">未找到创作页</span>
        <h1 className="no996-studio__title" id={titleId}>
          没有名为「{rawId}」的创作页
        </h1>
        <p>请从创作页清单选择已登记的页面；本页不会加载或伪造任何内容。</p>
        {actions?.onBack ? (
          <button type="button" className="no996-studio__btn no996-studio__btn--small" data-studio-back="" onClick={actions.onBack}>
            返回
          </button>
        ) : null}
      </div>
    </section>
  )
}

export function StudioHost({ pageId, context, actions, injectStyle = true }: StudioHostProps) {
  if (pageId === null) {
    return <StudioDirectory actions={actions} injectStyle={injectStyle} />
  }
  const page = findStudioPage(String(pageId))
  if (!page) {
    return <StudioMissing rawId={String(pageId)} actions={actions} injectStyle={injectStyle} />
  }
  // Local drafts are scoped by space + project (and page). Remounting the
  // restored page on scope change prevents drafts from leaking across spaces.
  const restoredScopeKey = `${page.pageId}:${context?.spaceId ?? ''}:${context?.projectId ?? ''}`
  if (page.pageId === 'titles') {
    return <RestoredTitlesStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'moments') {
    return <RestoredMomentsStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'voice') {
    return <RestoredVoiceStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'digital-human') {
    return <RestoredDigitalHumanStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'extension') {
    return <RestoredExtensionStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'persona') {
    return <RestoredPersonaStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'product-hub') {
    return <RestoredProductHubStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'position') {
    return <RestoredPositionStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'product-images') {
    return <RestoredProductImagesStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'posters') {
    return <RestoredPostersStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'poster-remake') {
    return <RestoredPosterRemakeStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'detail-page') {
    return <RestoredDetailPageStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'video-script') {
    return <RestoredVideoScriptStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'live-script') {
    return <RestoredLiveScriptStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'xiaohongshu') {
    return <RestoredXiaohongshuStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'wechat-article') {
    return <RestoredWechatStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  if (page.pageId === 'copy') {
    return <RestoredCopyStudio key={restoredScopeKey} context={context} actions={actions} injectStyle={injectStyle} />
  }
  return <StudioPlaceholder page={page} actions={actions} injectStyle={injectStyle} />
}

export { StudioDirectory, StudioFrame, StudioPlaceholder, TitlesStudio, MomentsStudio }
