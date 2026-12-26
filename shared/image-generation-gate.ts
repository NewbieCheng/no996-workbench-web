/**
 * P4-19 插件准入与图片专业单点（facade）。
 * 实现按职责拆分在同目录子模块；本文件保持对外导出不变。
 */

export {
  IMAGE_GATE_VERSION, IMAGE_PRO_PAGES, IMAGE_PLUGIN_PACKAGE, IMAGE_PLUGIN_VERSION_RANGE,
  IMAGE_ADAPTER_CONTRACT_VERSION, IMAGE_RECEIPT_CONTRACT_VERSION, DEFAULT_IMAGE_COST_NOTICE,
} from './image-generation-contract.ts'
export type { ImageProPageId, ImageGateResult } from './image-generation-contract.ts'
export * from './image-generation-plugin.ts'
export * from './image-generation-plan.ts'
export * from './image-generation-verification.ts'
export * from './image-generation-session.ts'
