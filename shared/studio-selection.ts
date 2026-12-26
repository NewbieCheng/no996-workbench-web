/**
 * 不加班工作台 V2｜创作页「指哪改」选区纯逻辑（公共入口）。
 *
 * 覆盖：元素点选、文字范围、框选矩形、画笔路径的归一化；由客户端指针 +
 * 可见容器框 + 滚动 + 缩放/平移/旋转换算作品坐标；安全裁片边界与质量/尺寸
 * 上限；可序列化选择引用（元素/画面、版本绑定、原文摘要校验、蒙版标记区分）
 * 及其解析与复核（过期版本、换图、空选、越界、取消）。
 *
 * 实现按职责拆分在同前缀子模块，本文件只保持稳定的公开导出与原有行为：
 * - studio-selection-types.ts    契约类型与限制常量
 * - studio-selection-core.ts     基础校验、身份/资产校验与确定性摘要
 * - studio-selection-geometry.ts 指针 → 作品坐标换算
 * - studio-selection-refs.ts     元素/文字/矩形/画笔选区创建与蒙版语义
 * - studio-selection-crop.ts     安全裁片边界、质量与尺寸上限
 * - studio-selection-parse.ts    反序列化与当前状态复核
 *
 * 约束：全部子模块不读取 DOM / 网络 / Node 专属模块，不保存 data:/blob:
 * 内嵌数据或截屏字节；只产出可 JSON 序列化的业务引用。原文只保存变更校验
 * 摘要，不保存原文全文。摘要为纯 JS FNV-1a 64 位，仅用于一致性校验，不是
 * 安全签名。所有坐标与判定均在纯函数内完成，不修改入参。
 */

export type {
  StudioSelectionErrorCode,
  StudioSelectionIssue,
  StudioSelectionResult,
  StudioPoint,
  StudioPointer,
  StudioRect,
  StudioSize,
  StudioSurfaceGeometry,
  StudioSelectionIdentity,
  StudioAssetIdentity,
  StudioTextRange,
  StudioElementSelectionMode,
  StudioElementSelectionRef,
  StudioNormalizedPoint,
  StudioNormalizedPath,
  StudioNormalizedRect,
  StudioFrameMarkKind,
  StudioFrameSelectionRef,
  StudioSelectionRef,
} from './studio-selection-types.ts'
export { STUDIO_SELECTION_SCHEMA, SELECTION_LIMITS } from './studio-selection-types.ts'

export { digestText } from './studio-selection-core.ts'
export { clientPointToWork, clientPointToNormalized } from './studio-selection-geometry.ts'

export type {
  CreateElementSelectionInput,
  CreateTextRangeSelectionInput,
  CreateRegionSelectionInput,
  StudioPenStroke,
  CreatePenSelectionInput,
  StudioFrameEditMode,
  StudioFrameMarkPolicy,
} from './studio-selection-refs.ts'
export {
  createElementSelection,
  createTextRangeSelection,
  createRegionSelection,
  createPenSelection,
  frameMarkPolicy,
} from './studio-selection-refs.ts'

export type {
  StudioCropOptions,
  StudioCropEdge,
  StudioCropBounds,
  StudioCropQualityOptions,
  StudioCropArtifact,
  StudioCropArtifactLimits,
} from './studio-selection-crop.ts'
export {
  computeSafeCropBounds,
  resolveCropBounds,
  normalizeCropQuality,
  validateCropArtifact,
} from './studio-selection-crop.ts'

export type { StudioSelectionCurrentState } from './studio-selection-parse.ts'
export { parseSelectionRef, revalidateSelection } from './studio-selection-parse.ts'
