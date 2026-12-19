/**
 * UI-03 页面注册：由外壳 page-registry 的 import.meta.glob 自动发现。
 */
import { defineSuperPages } from '../../super-workbench/page-contract.ts'
import { ChatPage } from './ChatPage.tsx'

export default defineSuperPages({ pageId: 'chat', component: ChatPage })
