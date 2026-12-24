/**
 * content-studios 页面 owner 注册入口：由外壳通过 import.meta.glob 自动发现。
 * 九个视图均为离线参考 UI，不创建会话、不请求接口、不写入真实数据。
 */
import { defineSuperPages, type SuperPageProps } from '../../super-workbench/page-contract.ts'
import { PersonaStudio } from './PersonaStudio.tsx'
import { ProductHubStudio, PositionStudio } from './ProductStudio.tsx'
import { TitlesView } from './TitlesView.tsx'
import { LiveScriptStudio, VideoScriptStudio } from './ScriptStudio.tsx'
import { WechatStudio, XiaohongshuStudio } from './SocialStudio.tsx'
import './content-studios.css'

function PersonaPage(props: SuperPageProps) {
  return <PersonaStudio {...props} variant="persona" />
}

function ArchivePage(props: SuperPageProps) {
  return <PersonaStudio {...props} variant="archive" />
}

export const CONTENT_STUDIOS_PAGES = [
  { pageId: 'persona', component: PersonaPage },
  { pageId: 'archive', component: ArchivePage },
  { pageId: 'product-hub', component: ProductHubStudio },
  { pageId: 'position', component: PositionStudio },
  { pageId: 'titles', component: TitlesView },
  { pageId: 'video-script', component: VideoScriptStudio },
  { pageId: 'live-script', component: LiveScriptStudio },
  { pageId: 'xiaohongshu', component: XiaohongshuStudio },
  { pageId: 'wechat-article', component: WechatStudio },
] as const

export default defineSuperPages(
  { pageId: 'persona', component: PersonaPage },
  { pageId: 'archive', component: ArchivePage },
  { pageId: 'product-hub', component: ProductHubStudio },
  { pageId: 'position', component: PositionStudio },
  { pageId: 'titles', component: TitlesView },
  { pageId: 'video-script', component: VideoScriptStudio },
  { pageId: 'live-script', component: LiveScriptStudio },
  { pageId: 'xiaohongshu', component: XiaohongshuStudio },
  { pageId: 'wechat-article', component: WechatStudio },
)
