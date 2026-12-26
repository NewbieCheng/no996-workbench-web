/**
 * P4-20 视频分镜确认、手动交接与视频工程核验 —— 稳定对外入口（facade）。
 *
 * 实现按职责拆在同目录子模块，本文件只做显式导出，保持原公开 API 不变：
 * - video-storyboard-model.ts：分镜模型、校验与内容摘要；
 * - video-storyboard-confirm.ts：分镜版本确认与逐镜变更检测；
 * - video-handoff-manual.ts：默认手动交接清单（复制/带入，不自动发送）；
 * - video-handoff-adapter.ts：插件准入核验与成片文件回读；
 * - video-handoff-receipt.ts：工程绑定、导出任务阶段与成片登记。
 *
 * 边界：不调用真实插件/模型/渲染/导出服务，不读真实业务数据；分镜确认不等于批准剪辑或导出。
 */

export type {
  AdoptedShotImage,
  AuthorizedMaterial,
  StoryboardShot,
  StoryboardDraft,
  Storyboard,
  StoryboardIssueCode,
  StoryboardIssue,
} from './video-storyboard-model.ts'
export {
  shotDigest,
  storyboardVersionOf,
  totalDurationOf,
  createStoryboard,
  validateStoryboard,
} from './video-storyboard-model.ts'

export type { StoryboardConfirmation, ConfirmStoryboardResult, ConfirmationStatus } from './video-storyboard-confirm.ts'
export { STORYBOARD_CONFIRMATION_SCOPE, confirmStoryboard, confirmationStatus } from './video-storyboard-confirm.ts'

export type {
  ManualHandoffStep,
  ManualHandoffChecklist,
  HandoffIssue,
  DraftOnlyHandoff,
  ManualHandoffResult,
} from './video-handoff-manual.ts'
export { MANUAL_VIDEO_ENTRY, HANDOFF_EFFECTS, buildStoryboardCopyText, buildManualHandoff } from './video-handoff-manual.ts'

export type {
  VideoPluginCapability,
  VideoPluginState,
  VideoAdapterContract,
  VideoPluginInstallation,
  PluginVerification,
  VideoTargetFormat,
  VideoFileProbe,
  VideoFileCheckRequest,
  VideoFileFailureCode,
  VideoFileCheck,
} from './video-handoff-adapter.ts'
export {
  VIDEO_PLUGIN_CAPABILITIES,
  videoPluginFingerprint,
  verifyVideoPlugin,
  sniffVideoFormat,
  inspectVideoFile,
} from './video-handoff-adapter.ts'

export type {
  ExportAuthorization,
  DraftReadbackRecord,
  ProjectBinding,
  BindProjectInput,
  BindProjectFailureCode,
  BindProjectResult,
  ExportTaskStatus,
  ExportStage,
  StageRecord,
  TaskHistoryEntry,
  VideoDeliverable,
  ExportTask,
  DraftReadbackReceipt,
  ExportStatusReceipt,
  PluginReceipt,
  SimulatedEvidence,
  RejectedReceipt,
  ReceiptFailureCode,
  ReceiptResult,
  ApproveExportFailureCode,
  ApproveExportResult,
  RequestExportFailureCode,
  RequestExportResult,
  RelocateResult,
  VideoHandoffRegistryOptions,
} from './video-handoff-receipt.ts'
export { VIDEO_EXPORT_SCOPE, VideoHandoffRegistry } from './video-handoff-receipt.ts'
