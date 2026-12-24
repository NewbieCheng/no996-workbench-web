/**
 * media-studios 页面注册：由外壳 page-registry 的 import.meta.glob 自动发现。
 */
import { defineSuperPages } from '../../super-workbench/page-contract.ts'
import { PanelsPage } from './PanelsPage.tsx'
import { ProductImagesPage } from './ProductImagesPage.tsx'
import { PostersPage } from './PostersPage.tsx'
import { PosterRemakePage } from './PosterRemakePage.tsx'
import { DetailPage } from './DetailPage.tsx'
import { MomentsPage } from './MomentsPage.tsx'
import { VoicePage } from './VoicePage.tsx'
import { DigitalHumanPage } from './DigitalHumanPage.tsx'
import { ExtensionPage } from './ExtensionPage.tsx'
import './media-studios.css'

export default defineSuperPages(
  { pageId: 'panels', component: PanelsPage },
  { pageId: 'product-images', component: ProductImagesPage },
  { pageId: 'posters', component: PostersPage },
  { pageId: 'poster-remake', component: PosterRemakePage },
  { pageId: 'detail-page', component: DetailPage },
  { pageId: 'moments', component: MomentsPage },
  { pageId: 'voice', component: VoicePage },
  { pageId: 'digital-human', component: DigitalHumanPage },
  { pageId: 'extension', component: ExtensionPage },
)
