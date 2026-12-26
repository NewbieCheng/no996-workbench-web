/**
 * Project-scoped, point-in-time backup and blank-root restore for workbench V2.
 *
 * This is the public facade. Implementations live in backup-model, backup-io,
 * backup-export, backup-verify, backup-restore-data and backup-restore.
 */
export {
  PROJECT_BACKUP_FORMAT, PROJECT_BACKUP_FORMAT_VERSION, PROJECT_BACKUP_MANIFEST,
  PROJECT_RESTORE_PROVENANCE_TABLE, DEFAULT_BACKUP_MAX_FILE_BYTES, DEFAULT_BACKUP_MAX_TOTAL_BYTES, ProjectBackupError,
} from './backup-model.ts'
export type {
  BackupPhase, RestorePhase, BackupFileRecord, BackupProjectRecord, BackupGrantRecord, BackupObjectRecord,
  BackupMissingRecord, BackupManifest, ProjectBackupOptions, ProjectBackupResult, BackupVerification, RestoreTarget,
  RestorePreview, ProjectRestoreOptions, ProjectRestoreResult,
} from './backup-model.ts'
export { createProjectBackup } from './backup-export.ts'
export { verifyProjectBackup } from './backup-verify.ts'
export { previewProjectRestore, restoreProjectBackup } from './backup-restore.ts'
export { createProjectBackup as createProjectBackupPoint } from './backup-export.ts'
export { verifyProjectBackup as verifyProjectBackupPackage } from './backup-verify.ts'
export { previewProjectRestore as previewProjectRestorePoint } from './backup-restore.ts'
