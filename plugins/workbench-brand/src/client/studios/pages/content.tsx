/**
 * 文案内容创作页（视频脚本 / 直播脚本 / 小红书工坊 / 公众号工坊 / 爆款文案）.
 *
 * Public entry for host integration: every component accepts StudioPageProps
 * (context + actions + injectStyle) and renders inside the shared StudioFrame.
 * Sessions are keyed by space + project + page so switching project/space
 * remounts, aborts in-flight work and keeps in-memory drafts isolated.
 */
import type { StudioPageProps } from '../types.ts'
import { contentDraftKey } from './content-model.ts'
import { VideoScriptStudioInner, LiveScriptStudioInner } from './content-video.tsx'
import {
  XiaohongshuStudioInner,
  WechatStudioInner,
  CopyStudioInner,
} from './content-social.tsx'

export function VideoScriptStudio(props: StudioPageProps) {
  const scopeKey = contentDraftKey('video-script', props.context)
  return <VideoScriptStudioInner key={scopeKey} {...props} />
}

export function LiveScriptStudio(props: StudioPageProps) {
  const scopeKey = contentDraftKey('live-script', props.context)
  return <LiveScriptStudioInner key={scopeKey} {...props} />
}

export function XiaohongshuStudio(props: StudioPageProps) {
  const scopeKey = contentDraftKey('xiaohongshu', props.context)
  return <XiaohongshuStudioInner key={scopeKey} {...props} />
}

export function WechatStudio(props: StudioPageProps) {
  const scopeKey = contentDraftKey('wechat-article', props.context)
  return <WechatStudioInner key={scopeKey} {...props} />
}

export function CopyStudio(props: StudioPageProps) {
  const scopeKey = contentDraftKey('copy', props.context)
  return <CopyStudioInner key={scopeKey} {...props} />
}

export { CONTENT_PAGE_IDS, CONTENT_PAGE_META, contentDraftKey } from './content-model.ts'
export { CONTENT_STYLES_CSS } from './content-styles.ts'
export type {
  ContentForm,
  ContentPageId,
  ContentPageMeta,
  ContentState,
  ContentVersion,
} from './content-model.ts'
