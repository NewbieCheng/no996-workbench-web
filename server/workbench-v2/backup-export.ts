/** Project-scoped consistent export and backup publication. */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { CATALOG_FORMAT, CATALOG_SCHEMA_VERSION, type WorkbenchCatalog } from './catalog.ts'
import { discoverGrantFiles, validateExistingGrant } from './grants-fs.ts'
import { versionForHash, type GrantRow } from './grants-model.ts'
import {
  PROJECT_BACKUP_FORMAT, PROJECT_BACKUP_FORMAT_VERSION, PROJECT_BACKUP_MANIFEST, ProjectBackupError,
  type BackupFileRecord, type BackupManifest, type BackupMissingRecord, type BackupObjectRecord,
  DEFAULT_BACKUP_MAX_FILE_BYTES, DEFAULT_BACKUP_MAX_TOTAL_BYTES, UNAVAILABLE_EXTERNAL_STATUSES,
  type ProjectBackupOptions, type ProjectBackupResult, type CatalogRows,
} from './backup-model.ts'
import {
  assertAbsoluteDirectoryTarget, canonicalizePath, copyStableContainedFile, createSnapshotDatabase, hashFileSync, isInsidePath, readCatalogPoint,
  readStudioAgain, readStudioSnapshot, removeTree, safeOpaque, safeText, sanitizeCatalogRows, sanitizeExternalRefs,
  sha256, studioDataHash, studioScopeParts, syncFile,
} from './backup-io.ts'
import { resolveBackupFile, verifyProjectBackup } from './backup-verify.ts'

export function buildVersionMap(rows: CatalogRows, objects: readonly BackupObjectRecord[], studioByProject: Map<string, Record<string, unknown>[]>): BackupManifest['versionMap'] {
  const projects: Record<string, any> = {}
  for (const project of rows.projects) {
    const projectId = String(project.project_id)
    projects[projectId] = {
      bindingVersion: Number(project.binding_version),
      files: objects.filter((object) => object.kind === 'grant-file' && object.projectId === projectId).map((object) => ({
        sourceId: object.source.sourceId, version: object.version, contentHash: object.contentHash, path: object.path,
      })),
      studio: studioByProject.get(projectId) ?? [],
    }
  }
  return { projects }
}

export function compactReceipts(rows: CatalogRows, studioRuns: readonly Record<string, unknown>[]): BackupManifest['receipts'] {
  return {
    attempts: rows.attempts.map((row) => ({
      attemptId: row.attempt_id, projectId: row.project_id, requestId: row.request_id, fingerprint: row.fingerprint,
      actionId: row.action_id, baseRevision: row.base_revision, status: row.status, nativeSessionId: row.native_session_id,
      failureStage: row.failure_stage, createdAt: row.created_at, updatedAt: row.updated_at,
    })),
    steps: rows.steps.map((row) => ({
      attemptId: row.attempt_id, step: row.step, status: row.status, artifactId: row.artifact_id,
      artifactVersion: row.artifact_version, receiptId: row.receipt_id, reason: row.reason, updatedAt: row.updated_at,
    })),
    activity: rows.events.map((row) => ({
      eventId: row.event_id, projectId: row.project_id, occurredAt: row.occurred_at, action: row.action,
      beforeVersion: row.before_version, afterVersion: row.after_version, taskId: row.task_id,
      attemptId: row.attempt_id, source: row.source, result: row.result, reason: row.reason,
    })),
    studioRuns,
  }
}

export function addMissing(
  missing: BackupMissingRecord[], projectId: string, objectId: string, kind: BackupMissingRecord['kind'],
  reference: string, reason: string,
): void {
  if (missing.some((item) => item.objectId === objectId)) return
  missing.push({ projectId, objectId, kind, reference, reason, required: false })
}

export async function createProjectBackup(options: ProjectBackupOptions): Promise<ProjectBackupResult> {
  if (!options || !options.catalog || typeof options.catalog.all !== 'function') {
    throw new ProjectBackupError('CATALOG_REQUIRED', '备份需要一个已打开的 V2 结构库')
  }
  const { catalog } = options
  const requestedIds = options.projectIds ?? (options.projectId ? [options.projectId] : [])
  const projectIds = [...new Set(requestedIds.map((id) => String(id)))]
  if (projectIds.length === 0 || projectIds.some((id) => !id || id.length > 160)) {
    throw new ProjectBackupError('PROJECT_SCOPE_INVALID', '至少选择一个项目，且项目编号必须有效')
  }
  const requestedTarget = assertAbsoluteDirectoryTarget(options.outputDir, '备份输出目录')
  if (existsSync(requestedTarget)) throw new ProjectBackupError('BACKUP_TARGET_EXISTS', '备份输出位置已存在，未覆盖')
  const canonicalParent = canonicalizePath(dirname(requestedTarget))
  const target = join(canonicalParent, basename(requestedTarget))
  const canonicalBusinessRoot = canonicalizePath(catalog.paths.root)
  if (target === canonicalBusinessRoot || isInsidePath(canonicalBusinessRoot, target) || isInsidePath(target, canonicalBusinessRoot)) {
    throw new ProjectBackupError('BACKUP_TARGET_INSIDE_SOURCE', '备份不能写入或覆盖源业务根')
  }
  const maxFileBytes = options.maxFileBytes ?? DEFAULT_BACKUP_MAX_FILE_BYTES
  const maxTotalBytes = options.maxTotalBytes ?? DEFAULT_BACKUP_MAX_TOTAL_BYTES
  if (!Number.isFinite(maxFileBytes) || maxFileBytes < 1 || !Number.isFinite(maxTotalBytes) || maxTotalBytes < 1) {
    throw new ProjectBackupError('BACKUP_LIMIT_INVALID', '备份大小限制无效')
  }
  const now = options.now ?? (() => new Date())
  const snapshotId = `snap-${randomUUID()}`
  const createdAt = now().toISOString()
  const parent = dirname(target)
  if (isInsidePath(canonicalBusinessRoot, parent)) {
    throw new ProjectBackupError('BACKUP_TARGET_INSIDE_SOURCE', '备份暂存目录不能位于源业务根内')
  }
  const stagingPreview = join(parent, `.${basename(target)}.tmp-preview`)
  const grantPaths = catalog.all<{ path_real: string; status: string }>(
    `SELECT path_real, status FROM project_grants WHERE space_id=? AND status='active' AND project_id IN (${projectIds.map(() => '?').join(',')})`,
    catalog.spaceId, ...projectIds,
  )
  if (grantPaths.some((grant) => isInsidePath(grant.path_real, target) || isInsidePath(grant.path_real, stagingPreview))) {
    throw new ProjectBackupError('BACKUP_TARGET_INSIDE_GRANT', '备份不能写入已授权原件目录')
  }
  mkdirSync(parent, { recursive: true, mode: 0o700 })
  const staging = join(parent, `.${basename(target)}.tmp-${randomUUID().slice(0, 8)}`)
  mkdirSync(staging, { mode: 0o700 })
  let published = false
  try {
    const operation = async (): Promise<ProjectBackupResult> => {
      const point = readCatalogPoint(catalog.paths.catalogFile, catalog.spaceId, projectIds)
      const foundIds = new Set(point.rows.projects.map((row) => String(row.project_id)))
      const missingProjects = projectIds.filter((id) => !foundIds.has(id))
      if (missingProjects.length > 0) throw new ProjectBackupError('PROJECT_NOT_FOUND', '目标项目不存在或不属于当前空间', { missingProjects })
      if (point.rows.projects.some((row) => row.space_id !== catalog.spaceId)) {
        throw new ProjectBackupError('PROJECT_SPACE_MISMATCH', '目标项目不属于当前空间')
      }
      const sanitized = sanitizeCatalogRows(point.rows, catalog.spaceId, projectIds)
      createSnapshotDatabase(join(staging, 'catalog.sqlite'), sanitized, catalog.spaceId)
      await options.onPhase?.('snapshot', staging)

      const objects: BackupObjectRecord[] = []
      const missing: BackupMissingRecord[] = []
      const externalRefs: Record<string, unknown>[] = []
      const studioByProject = new Map<string, Record<string, unknown>[]>()
      const discoveredByProject = new Map<string, Map<string, any>>()
      let totalOriginalBytes = 0

      for (const project of point.rows.projects) {
        const projectId = String(project.project_id)
        for (const ref of sanitizeExternalRefs(project.external_refs_json)) {
          const tagged = { projectId, ...ref }
          externalRefs.push(tagged)
          const status = typeof ref.status === 'string' ? ref.status.toLowerCase() : ''
          const unavailable = typeof ref.unavailableReason === 'string' && ref.unavailableReason.length > 0
            || ref.available === false || UNAVAILABLE_EXTERNAL_STATUSES.has(status)
          if (unavailable) {
            const reference = String(ref.ref ?? ref.locationRef ?? ref.locator ?? ref.projectRef ?? ref.kind ?? 'external')
            addMissing(missing, projectId, `external:${projectId}:${sha256(JSON.stringify(ref)).slice(0, 20)}`, 'external', reference,
              String(ref.unavailableReason ?? status ?? 'external-unavailable'))
          }
        }
      }

      for (const project of point.rows.projects) {
        const projectId = String(project.project_id)
        const projectKey = `p_${sha256(`${catalog.spaceId}\0${projectId}`).slice(0, 16)}`
        const projectGrants = point.rows.grants.filter((row) => row.project_id === projectId)
        const activeGrants = projectGrants.filter((row) => row.status === 'active')
        const discovered: any[] = []
        const seen = new Set<string>()
        for (const grant of projectGrants) {
          if (grant.status !== 'active') {
            addMissing(missing, projectId, `grant:${grant.grant_id}`, 'grant', `grant:${grant.grant_id}`, `grant-inactive:${grant.status}`)
            continue
          }
          const checked = validateExistingGrant(catalog, grant as GrantRow)
          if (!checked.ok) {
            addMissing(missing, projectId, `grant:${grant.grant_id}`, 'grant', `grant:${grant.grant_id}`, `grant-unavailable:${checked.code}`)
            continue
          }
          discoverGrantFiles(grant as GrantRow, checked.real, discovered, seen)
        }
        const discoveredBySource = new Map<string, any>()
        for (const item of discovered) {
          if (!discoveredBySource.has(item.sourceId)) discoveredBySource.set(item.sourceId, item)
        }
        discoveredByProject.set(projectId, discoveredBySource)
        const fileRows = point.rows.files.filter((row) => row.project_id === projectId)
        const fileRowsBySource = new Map(fileRows.map((row) => [String(row.source_id), row]))
        for (const row of fileRows) {
          if (!discoveredBySource.has(String(row.source_id))) {
            const reason = row.status === 'indexed' || row.status === 'pending'
              ? 'file-not-found-in-active-grants'
              : `catalog-status:${row.status}${row.skip_reason ? `:${row.skip_reason}` : ''}`
            addMissing(missing, projectId, `file:${row.source_id}`, 'file', String(row.file_ref), reason)
          }
        }
        for (const item of discoveredBySource.values()) {
          const sourceId = String(item.sourceId)
          const row = fileRowsBySource.get(sourceId)
          const required = row?.status === 'indexed'
          const objectId = `file:${sourceId}`
          if (row && (row.status === 'stale' || row.status === 'skipped')) {
            addMissing(missing, projectId, objectId, 'file', String(item.fileRef), `catalog-status:${row.status}${row.skip_reason ? `:${row.skip_reason}` : ''}`)
            continue
          }
          if (item.skipReason !== null) {
            if (required) {
              addMissing(missing, projectId, objectId, 'file', String(item.fileRef), String(item.skipReason))
              continue
            }
            addMissing(missing, projectId, objectId, 'file', String(item.fileRef), String(item.skipReason))
            continue
          }
          if (totalOriginalBytes + Number(item.size) > maxTotalBytes) {
            addMissing(missing, projectId, objectId, 'file', String(item.fileRef), 'backup-total-size-limit')
            continue
          }
          if (Number(item.size) > maxFileBytes) {
            addMissing(missing, projectId, objectId, 'file', String(item.fileRef), 'file-too-large')
            continue
          }
          const payloadPath = `originals/${projectKey}/${sourceId}/${sha256(item.rel)}`
          const dest = join(staging, ...payloadPath.split('/'))
          const copied = copyStableContainedFile(item.grant.path_real, item.rel, dest, maxFileBytes)
          if (!copied.ok) {
            if (existsSync(dest)) rmSync(dest, { force: true })
            addMissing(missing, projectId, objectId, 'file', String(item.fileRef), copied.reason)
            continue
          }
          const actualHash = copied.hash
          if (row && (row.status === 'indexed' || row.status === 'pending')) {
            const expectedVersion = versionForHash(actualHash)
            if (row.content_hash !== actualHash || row.version !== expectedVersion) {
              rmSync(dest, { force: true })
              addMissing(missing, projectId, objectId, 'file', String(item.fileRef), 'index-version-mismatch')
              continue
            }
          }
          totalOriginalBytes += copied.size
          objects.push({
            objectId,
            projectId,
            kind: 'grant-file',
            version: versionForHash(actualHash),
            contentHash: actualHash,
            path: payloadPath,
            size: copied.size,
            required,
            source: {
              grantId: item.grant.grant_id,
              grantVersion: item.grant.grant_version,
              sourceId,
              fileRef: item.fileRef,
              relativePath: item.rel,
              filename: item.filename,
              catalogStatus: row?.status ?? null,
            },
          })
        }
      }
      await options.onPhase?.('originals', staging)
      const requiredMissing = missing.filter((item) => {
        if (item.kind !== 'file') return false
        const sourceId = item.objectId.slice('file:'.length)
        return point.rows.files.some((row) => row.source_id === sourceId && row.status === 'indexed')
      })
      if (requiredMissing.length > 0) {
        throw new ProjectBackupError('REQUIRED_ORIGINAL_UNAVAILABLE', '必需原件缺失、损坏或版本不一致，已放弃本批备份', { missing: requiredMissing })
      }

      const studio = readStudioSnapshot(catalog.paths.root, projectIds, (projectId, key, entry) => {
        const parts = studioScopeParts(key)
        if (!parts) return
        const list = studioByProject.get(projectId) ?? []
        const versions = entry.history.map((item: any) => ({
          versionId: item.id, revision: item.revision, contentHash: studioDataHash(item.data), title: safeText(item.title),
        }))
        list.push({
          pageId: parts.pageId, scopeKey: key, revision: entry.revision,
          draft: entry.draft ? { draftId: entry.draft.id, revision: entry.draft.revision, contentHash: studioDataHash(entry.draft.data), title: safeText(entry.draft.title) } : null,
          history: versions,
        })
        studioByProject.set(projectId, list)
      })
      for (const [projectId, bucket] of studio.files) {
        const projectKey = `p_${sha256(`${catalog.spaceId}\0${projectId}`).slice(0, 16)}`
        const payloadPath = `studio/${projectKey}/scopes.json`
        const dest = join(staging, ...payloadPath.split('/'))
        mkdirSync(dirname(dest), { recursive: true, mode: 0o700 })
        writeFileSync(dest, `${JSON.stringify(bucket.payload)}\n`, 'utf8')
        syncFile(dest)
        for (const [scopeKey, entry] of Object.entries(bucket.payload.scopes)) {
          const parts = studioScopeParts(scopeKey)
          if (!parts) continue
          if (entry.draft) {
            objects.push({
              objectId: `studio:${projectId}:${parts.pageId}:draft:${entry.draft.id}`,
              projectId, kind: 'studio-draft', version: `revision:${entry.draft.revision}`,
              contentHash: studioDataHash(entry.draft.data), path: payloadPath,
              size: Buffer.byteLength(JSON.stringify(entry.draft)), required: true,
              source: { pageId: parts.pageId, scopeKey, draftId: entry.draft.id, revision: entry.draft.revision, title: safeText(entry.draft.title), savedAt: entry.draft.updatedAt },
            })
          }
          for (const version of entry.history) {
            objects.push({
              objectId: `studio:${projectId}:${parts.pageId}:version:${version.id}`,
              projectId, kind: 'studio-version', version: `revision:${version.revision}`,
              contentHash: studioDataHash(version.data), path: payloadPath,
              size: Buffer.byteLength(JSON.stringify(version)), required: true,
              source: { pageId: parts.pageId, scopeKey, versionId: version.id, revision: version.revision, title: safeText(version.title), savedAt: version.savedAt },
            })
          }
        }
      }
      await options.onPhase?.('studio', staging)

      const afterPoint = readCatalogPoint(catalog.paths.catalogFile, catalog.spaceId, projectIds)
      if (afterPoint.revision !== point.revision) {
        throw new ProjectBackupError('SOURCE_CHANGED', '目标项目的结构库在备份期间发生变化，已放弃本批备份')
      }
      if (readStudioAgain(catalog.paths.root) !== studio.rawHash) {
        throw new ProjectBackupError('SOURCE_CHANGED', '创作草稿在备份期间发生变化，已放弃本批备份')
      }
      for (const [projectId, beforeMap] of discoveredByProject) {
        const rediscovered: any[] = []
        const seenAgain = new Set<string>()
        for (const grant of point.rows.grants.filter((row) => row.project_id === projectId && row.status === 'active')) {
          const checked = validateExistingGrant(catalog, grant as GrantRow)
          if (!checked.ok) throw new ProjectBackupError('SOURCE_CHANGED', '授权目录在备份期间失联或越界，已放弃本批备份')
          discoverGrantFiles(grant as GrantRow, checked.real, rediscovered, seenAgain)
        }
        const afterMap = new Map<string, any>()
        for (const item of rediscovered) if (!afterMap.has(item.sourceId)) afterMap.set(item.sourceId, item)
        if (afterMap.size !== beforeMap.size) throw new ProjectBackupError('SOURCE_CHANGED', '授权目录内的文件集合在备份期间发生变化，已放弃本批备份')
        for (const [sourceId, before] of beforeMap) {
          const after = afterMap.get(sourceId)
          if (!after || after.skipReason !== before.skipReason || after.rel !== before.rel || after.grant.grant_id !== before.grant.grant_id) {
            throw new ProjectBackupError('SOURCE_CHANGED', '授权目录内的原件在备份期间发生变化，已放弃本批备份')
          }
        }
        for (const object of objects) {
          if (object.kind !== 'grant-file' || object.projectId !== projectId) continue
          const before = beforeMap.get(String(object.source.sourceId))
          if (!before) throw new ProjectBackupError('SOURCE_CHANGED', '原件清单在备份期间发生变化，已放弃本批备份')
          const rechecked = copyStableContainedFile(before.grant.path_real, before.rel, null, maxFileBytes)
          if (!rechecked.ok || rechecked.hash !== object.contentHash || rechecked.size !== object.size) {
            throw new ProjectBackupError('SOURCE_CHANGED', '原件在复制期间被修改或失联，已放弃本批备份')
          }
        }
      }

      const fileRecords: BackupFileRecord[] = []
      const recordFile = (path: string, role: BackupFileRecord['role']): void => {
        const full = resolveBackupFile(staging, path)
        const hashed = hashFileSync(full)
        fileRecords.push({ path, role, size: hashed.size, sha256: hashed.hash })
      }
      recordFile('catalog.sqlite', 'catalog')
      for (const object of objects) {
        if (object.kind === 'grant-file') recordFile(object.path, 'original')
      }
      for (const bucket of studio.files.values()) {
        const projectId = bucket.projectId
        const projectKey = `p_${sha256(`${catalog.spaceId}\0${projectId}`).slice(0, 16)}`
        recordFile(`studio/${projectKey}/scopes.json`, 'studio')
      }
      fileRecords.sort((a, b) => a.path.localeCompare(b.path))
      const manifest: BackupManifest = {
        format: PROJECT_BACKUP_FORMAT,
        formatVersion: PROJECT_BACKUP_FORMAT_VERSION,
        snapshotId,
        createdAt,
        source: {
          spaceId: catalog.spaceId,
          catalogFormat: String(point.rows.meta.find((row) => row.key === 'format')?.value ?? CATALOG_FORMAT),
          schemaVersion: Number(point.rows.meta.find((row) => row.key === 'schema_version')?.value ?? CATALOG_SCHEMA_VERSION),
          catalogRevision: point.revision,
          dataVersion: point.dataVersion,
        },
        scope: { projectIds, projectCount: projectIds.length },
        projects: sanitized.projects.map((row) => ({
          originalProjectId: String(row.project_id), name: String(row.name), displayName: String(row.display_name),
          bindingVersion: Number(row.binding_version), status: String(row.status),
          createdAt: String(row.created_at), updatedAt: String(row.updated_at),
          source: { spaceId: catalog.spaceId, projectId: String(row.project_id) },
          refs: {
            directoryRef: safeOpaque(row.directory_ref), inboxRef: safeOpaque(row.inbox_ref),
            nativeWorkspaceId: safeOpaque(row.native_workspace_id), knowledgeRef: safeOpaque(row.knowledge_ref),
          },
        })),
        grants: sanitized.grants.map((row) => ({
          originalGrantId: String(row.grant_id), projectId: String(row.project_id), kind: String(row.kind),
          pathRef: safeOpaque(row.path_ref), inboxRef: safeOpaque(row.inbox_ref),
          grantVersion: Number(row.grant_version), status: String(row.status),
          createdAt: String(row.created_at), updatedAt: String(row.updated_at),
        })),
        objects,
        files: fileRecords,
        missing,
        externalRefs,
        versionMap: buildVersionMap(sanitized, objects, studioByProject),
        receipts: compactReceipts(sanitized, studio.runRefs),
      }
      const manifestPath = join(staging, PROJECT_BACKUP_MANIFEST)
      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
      syncFile(manifestPath)
      const stagedCheck = await verifyProjectBackup(staging)
      if (!stagedCheck.ok) throw new ProjectBackupError('BACKUP_VERIFY_FAILED', '暂存备份完整性复核失败', { errors: stagedCheck.errors })
      await options.onPhase?.('staged', staging)
      renameSync(staging, target)
      published = true
      const manifestSha256 = sha256(readFileSync(join(target, PROJECT_BACKUP_MANIFEST)))
      return { ok: true, backupDir: target, manifestPath: join(target, PROJECT_BACKUP_MANIFEST), manifest, manifestSha256 }
    }
    if (typeof options.withWriteBarrier === 'function') return await options.withWriteBarrier(operation)
    return await operation()
  } catch (error) {
    if (!published) {
      try { removeTree(staging) } catch { /* best effort */ }
    }
    throw error
  }
}
