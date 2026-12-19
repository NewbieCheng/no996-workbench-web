/**
 * UI-07 页面注册：settings / models / permissions / plugins / automations 五视图。
 * 由外壳 page-registry 的 import.meta.glob 自动发现，不需要改公共契约或壳。
 */
import { defineSuperPages } from '../../super-workbench/page-contract.ts'
import { AutomationsPage } from './AutomationsPage.tsx'
import { ModelsPage } from './ModelsPage.tsx'
import { PermissionsPage } from './PermissionsPage.tsx'
import { PluginsPage } from './PluginsPage.tsx'
import { SettingsPage } from './SettingsPage.tsx'

export default defineSuperPages(
  { pageId: 'settings', component: SettingsPage },
  { pageId: 'models', component: ModelsPage },
  { pageId: 'permissions', component: PermissionsPage },
  { pageId: 'plugins', component: PluginsPage },
  { pageId: 'automations', component: AutomationsPage },
)
