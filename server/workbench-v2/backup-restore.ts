/** Blank-root preflight, staged restore publication and rollback. */
import { randomUUID } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, parse as parsePath, relative, resolve, sep } from 'node:path'
import { V2_ROOT_MARKER, initializeV2Root, inspectV2Root } from './paths.ts'
import {
  ProjectBackupError, type BackupManifest, type ProjectRestoreOptions, type ProjectRestoreResult,
  type RestorePreview, type RestoreTarget,
} from './backup-model.ts'
import {
  assertAbsoluteDirectoryTarget, canonicalizePath, inspectBlankTargetRoot, isInsidePath, makeDerivedId,
  overlapsPath, removeTree, syncFile,
} from './backup-io.ts'
import { verifyProjectBackup } from './backup-verify.ts'
import {
  createRestoredDatabase, readRestoredStudioFiles, verifyRestoredLayout, writeRestoredStudio,
} from './backup-restore-data.ts'

export function targetPaths(dataRoot: string, spaceId: string): RestoreTarget {
  const root = canonicalizePath(dataRoot)
  const spaceRoot = join(root, 'spaces', spaceId)
  return {
    dataRoot: root,
    spaceId,
    businessRoot: join(spaceRoot, 'workbench'),
    workspaceRoot: join(spaceRoot, 'workspace'),
  }
}

export function newSpaceIdValid(spaceId: string): boolean {
  return spaceId !== '.' && spaceId !== '..' && /^[A-Za-z0-9._-]{1,160}$/.test(spaceId)
}

export async function previewProjectRestore(options: {
  readonly backupDir: string
  readonly targetDataRoot: string
  readonly newSpaceId?: string
  readonly expectedManifestSha256?: string
}): Promise<RestorePreview> {
  const verification = await verifyProjectBackup(options.backupDir, { expectedManifestSha256: options.expectedManifestSha256 })
  if (!verification.ok || verification.manifest === null) {
    return { ok: false, canRestore: false, errors: verification.errors, manifest: verification.manifest, manifestSha256: verification.manifestSha256, target: null }
  }
  const errors: string[] = []
  let root: string
  try { root = canonicalizePath(assertAbsoluteDirectoryTarget(options.targetDataRoot, '恢复目标数据根')) } catch (error) {
    return { ok: false, canRestore: false, errors: [(error as ProjectBackupError).code ?? 'ROOT_INVALID'], manifest: verification.manifest, manifestSha256: verification.manifestSha256, target: null }
  }
  const backupRoot = resolve(options.backupDir)
  if (overlapsPath(root, backupRoot)) errors.push('TARGET_OVERLAPS_BACKUP')
  const blank = inspectBlankTargetRoot(root)
  errors.push(...blank.errors)
  const spaceId = options.newSpaceId ?? `restore-${randomUUID()}`
  if (!newSpaceIdValid(spaceId)) errors.push('SPACE_ID_INVALID')
  const target = targetPaths(root, spaceId)
  if (existsSync(target.businessRoot) || existsSync(target.workspaceRoot)) errors.push('TARGET_SPACE_EXISTS')
  if (errors.length > 0) return { ok: false, canRestore: false, errors, manifest: verification.manifest, manifestSha256: verification.manifestSha256, target: null }
  return { ok: true, canRestore: true, errors: [], manifest: verification.manifest, manifestSha256: verification.manifestSha256, target }
}

export async function restoreProjectBackup(options: ProjectRestoreOptions): Promise<ProjectRestoreResult> {
  if (!options || typeof options !== 'object') throw new ProjectBackupError('RESTORE_OPTIONS_INVALID', '缺少恢复参数')
  const preview = await previewProjectRestore({
    backupDir: options.backupDir,
    targetDataRoot: options.targetDataRoot,
    newSpaceId: options.newSpaceId,
    expectedManifestSha256: options.expectedManifestSha256,
  })
  if (!preview.ok || !preview.canRestore || preview.manifest === null || preview.manifestSha256 === null || preview.target === null) {
    throw new ProjectBackupError('RESTORE_PREFLIGHT_FAILED', '恢复预检失败，未改动目标根', { errors: preview.errors })
  }
  const manifest = preview.manifest
  const manifestSha256 = preview.manifestSha256
  const target = preview.target
  const backupRoot = resolve(options.backupDir)
  const now = options.now ?? (() => new Date())
  const nowIso = now().toISOString()
  const parent = dirname(target.dataRoot)
  mkdirSync(parent, { recursive: true, mode: 0o700 })
  let stagingRoot: string | null = mkdtempSync(join(parent, '.no996-restore-'))
  const targetExistedBefore = existsSync(target.dataRoot)
  let markerCreated = false
  let published = false
  try {
    const initialized = initializeV2Root(stagingRoot, now)
    if (!initialized.ok) throw new ProjectBackupError('RESTORE_STAGING_ROOT_FAILED', '无法初始化恢复暂存根', { errors: [initialized.code] })
    const stageBusiness = join(stagingRoot, 'spaces', target.spaceId, 'workbench')
    const stageWorkspace = join(stagingRoot, 'spaces', target.spaceId, 'workspace')
    mkdirSync(join(stageBusiness, 'projects'), { recursive: true, mode: 0o700 })
    mkdirSync(stageWorkspace, { recursive: true, mode: 0o700 })
    const studio = readRestoredStudioFiles(backupRoot, manifest, new Map(manifest.projects.map((project) => [project.originalProjectId, makeDerivedId('prj-r', manifest.snapshotId, 'project', project.originalProjectId)])))
    const restored = createRestoredDatabase(
      join(stageBusiness, 'projects', 'catalog.sqlite'), backupRoot, manifest,
      target, stageWorkspace, nowIso, studio,
    )
    writeRestoredStudio(stageBusiness, studio.scopes)
    writeFileSync(join(stageBusiness, '.workbench-v2-space.json'), `${JSON.stringify({
      format: 'no996-workbench-space', version: 2, spaceId: target.spaceId, createdAt: nowIso,
    }, null, 2)}\n`, 'utf8')
    syncFile(join(stageBusiness, '.workbench-v2-space.json'))
    const mappings = {
      projects: Object.fromEntries(restored.projectMap),
      grants: Object.fromEntries(restored.grantMap),
      sources: Object.fromEntries(restored.sourceMap),
      sessions: Object.fromEntries(restored.sessionMap),
      attempts: Object.fromEntries(restored.attemptMap),
      events: Object.fromEntries(restored.eventMap),
      studioDrafts: Object.fromEntries(studio.draftMap),
      studioVersions: Object.fromEntries(studio.versionMap),
    }
    const stageTarget = { ...target, businessRoot: stageBusiness, workspaceRoot: stageWorkspace }
    const stagedErrors = verifyRestoredLayout(stageTarget, manifest, mappings, target.workspaceRoot)
    if (stagedErrors.length > 0) throw new ProjectBackupError('RESTORE_VERIFY_FAILED', '隔离暂存恢复复核失败，未发布', { errors: stagedErrors })
    const backupRecheck = await verifyProjectBackup(backupRoot, { expectedManifestSha256: manifestSha256 })
    if (!backupRecheck.ok) throw new ProjectBackupError('BACKUP_CHANGED', '恢复期间备份发生变化，未发布', { errors: backupRecheck.errors })
    await options.onPhase?.('staged', stagingRoot)
    // Publish only the brand-new space directory into the blank root.
    if (!targetExistedBefore) {
      renameSync(stagingRoot, target.dataRoot)
      stagingRoot = null
    } else {
      if (!existsSync(join(target.dataRoot, V2_ROOT_MARKER))) {
        const init = initializeV2Root(target.dataRoot, now)
        if (!init.ok) throw new ProjectBackupError('RESTORE_ROOT_INIT_FAILED', '无法初始化目标 V2 根', { errors: [init.code] })
        markerCreated = true
      }
      renameSync(join(stagingRoot, 'spaces'), join(target.dataRoot, 'spaces'))
      removeTree(stagingRoot)
      stagingRoot = null
    }
    published = true
    await options.onPhase?.('published', target.dataRoot)
    const readbackErrors = verifyRestoredLayout(target, manifest, mappings)
    if (readbackErrors.length > 0) throw new ProjectBackupError('RESTORE_READBACK_FAILED', '恢复后回读失败，已回滚', { errors: readbackErrors })
    const firstProject = manifest.projects[0]
    return {
      ok: true,
      snapshotId: manifest.snapshotId,
      manifestSha256,
      manifest,
      target,
      projectId: mappings.projects[firstProject.originalProjectId],
      mappings,
      restored: {
        projects: manifest.projects.length,
        originalFiles: restored.originalCount,
        studioScopes: studio.scopeCount,
        studioVersions: studio.versionCount,
        missingExternal: manifest.missing.filter((item) => item.kind === 'external'),
      },
      activeGrants: 0,
      activeBindings: 0,
    }
  } catch (error) {
    let rollbackError: unknown = null
    try {
      if (stagingRoot !== null) removeTree(stagingRoot)
      if (published) {
        const newSpaceRoot = join(target.dataRoot, 'spaces', target.spaceId)
        removeTree(newSpaceRoot)
        if (!targetExistedBefore) {
          try { rmSync(join(target.dataRoot, V2_ROOT_MARKER), { force: true }) } catch { /* best effort */ }
          try { rmdirSync(join(target.dataRoot, 'spaces')) } catch { /* not empty or missing */ }
          try { rmdirSync(target.dataRoot) } catch { /* leave any unrelated entries */ }
        } else {
          if (markerCreated) {
            try { rmSync(join(target.dataRoot, V2_ROOT_MARKER), { force: true }) } catch { /* best effort */ }
          }
          try { rmdirSync(join(target.dataRoot, 'spaces')) } catch { /* pre-existing or non-empty */ }
        }
      }
    } catch (rollbackFailure) {
      rollbackError = rollbackFailure
    }
    if (rollbackError !== null) {
      throw new ProjectBackupError('RESTORE_ROLLBACK_FAILED', '恢复失败且回滚未完成，请先核对目标根', { cause: String(error), rollback: String(rollbackError) })
    }
    throw error
  }
}
