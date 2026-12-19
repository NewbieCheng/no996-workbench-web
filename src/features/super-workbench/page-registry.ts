/**
 * 页面 owner 自动发现：新增 `src/features/super-workbench-pages/uiXX/register.{ts,tsx}`
 * 即被外壳收录，无需修改本文件或 model.ts。
 * 这里使用 Vite 的 import.meta.glob，只有浏览器构建会执行；纯逻辑在 page-contract.ts。
 */
import { collectSuperPageRegistrations } from './page-contract.ts'

const ownerModules = import.meta.glob('../super-workbench-pages/*/register.{ts,tsx}', { eager: true }) as Record<string, unknown>

export const SUPER_PAGE_MODULES: Record<string, unknown> = ownerModules
export const SUPER_PAGE_REGISTRY = collectSuperPageRegistrations(ownerModules)
