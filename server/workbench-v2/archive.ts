/**
 * P5-22/23 archive facade. The implementation is split by responsibility:
 * archive-model (contracts), archive-time (space-timezone math), archive-store
 * (module-owned tables and refs), archive-policy, archive-preview and
 * archive-run. Preview/read paths never create tables; only an explicitly
 * confirmed policy may submit through the injected archiveNative callback.
 */

export {
  ARCHIVE_ACTIONS,
  ARCHIVE_DEFAULT_CADENCE,
  ARCHIVE_DEFAULT_LOCAL_TIME,
  ARCHIVE_DEFAULT_RETENTION_DAYS,
  ARCHIVE_POLICY_SCOPE,
  ARCHIVE_SCHEMA_VERSION,
  ArchiveError,
  archiveIdempotencyKey,
} from './archive-model.ts'
export type {
  ArchiveAction,
  ArchiveCapabilities,
  ArchiveEvidenceQuery,
  ArchiveNative,
  ArchiveNativeRequest,
  ArchiveNativeResult,
  ArchivePolicy,
  ArchivePolicyConfirmation,
  ArchivePolicyResult,
  ArchivePreviewEntry,
  ArchivePreviewInput,
  ArchivePreviewResult,
  ArchiveProjectState,
  ArchiveReason,
  ArchiveReconcileItem,
  ArchiveRunItemResult,
  ArchiveRunResult,
  ArchiveSessionEvidence,
  ArchiveSessionSnapshot,
  EnableArchivePolicyInput,
  NativeArchiveReadback,
  NativeArchiveStateRequest,
  ReadArchiveEvidence,
  ReadNativeArchiveState,
  ReconcileArchiveInput,
  ReconcileArchiveResult,
  RunArchiveInput,
} from './archive-model.ts'

export { archiveThreshold, assertArchiveTimeZone, resolveArchiveBusinessDate } from './archive-time.ts'
export { ensureArchiveSchema } from './archive-store.ts'
export { disableArchivePolicy, enableArchivePolicy, readArchivePolicy } from './archive-policy.ts'
export { previewArchive } from './archive-preview.ts'
export { reconcileArchive, runArchive } from './archive-run.ts'
