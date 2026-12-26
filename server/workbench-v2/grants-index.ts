import type { WorkbenchCatalog } from './catalog.ts'
import { FILE_CATEGORY_LABELS, MAX_GRANT_BATCH, MAX_GRANT_FILE_BYTES, normalizeCategory, resolveIsolation, type DiscoveredFile, type Failure, type FileCategory, type FileRow, type GrantFileStatus, type GrantFileView, type GrantKind, type GrantRow, type IsolationAssessment, type IsolationInput, type ProjectGrants, type ScanOutcome } from './grants-model.ts'
import { discoverGrantFiles, scanDiscoveredFile, validateExistingGrant } from './grants-fs.ts'
import { loadProject, markGrantInvalid, markRecheckFailure, permissionVersionFor, publicFile, recheckGrantAndVersion, resolveProjectGrants } from './grants-store.ts'


export function upsertScannedFile(
  catalog: WorkbenchCatalog,
  projectId: string,
  file: DiscoveredFile,
  outcome: ScanOutcome,
  existing: FileRow | undefined,
  now: string,
): GrantFileView {
  const unchanged = existing !== undefined && existing.version === outcome.version && existing.content_hash === outcome.contentHash
  let status: GrantFileStatus
  let category: FileCategory | null = outcome.category
  let categorySource: string | null = 'suggested'
  let skipReason: string | null = null
  let confirmedAt: string | null = null
  let indexedAt: string | null = null
  let updatedAt = now
  if (outcome.kind === 'skipped') {
    status = 'skipped'; category = null; categorySource = null; skipReason = outcome.skipReason
    if (existing && existing.status === 'skipped' && existing.skip_reason === skipReason) updatedAt = existing.updated_at
  } else if (existing && existing.status === 'indexed' && unchanged && existing.grant_version === file.grant.grant_version) {
    status = 'indexed'
    category = existing.category === null ? null : normalizeCategory(existing.category)
    categorySource = existing.category_source
    confirmedAt = existing.confirmed_at
    indexedAt = existing.indexed_at
    updatedAt = existing.updated_at
  } else {
    status = 'pending'
    categorySource = 'suggested'
    if (existing && !unchanged) skipReason = 'stale:version-changed'
    else if (existing && existing.grant_version !== file.grant.grant_version) skipReason = 'stale:grant-version-changed'
    else if (existing && existing.status === 'stale') skipReason = 'stale:previous-confirmation-invalid'
    else if (existing && existing.status === 'pending' && existing.skip_reason?.startsWith('stale:')) skipReason = existing.skip_reason
  }
  const firstLine = outcome.kind === 'pending' ? outcome.firstLine : ''
  const lastLine = outcome.kind === 'pending' ? outcome.lastLine : ''
  catalog.run(
    `INSERT INTO project_files(space_id, project_id, source_id, file_ref, version, content_hash, filename, first_line, last_line,
       category, category_source, status, skip_reason, grant_version, confirmed_at, indexed_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(space_id, project_id, source_id) DO UPDATE SET
       file_ref = excluded.file_ref, version = excluded.version, content_hash = excluded.content_hash,
       filename = excluded.filename, first_line = excluded.first_line, last_line = excluded.last_line,
       category = excluded.category, category_source = excluded.category_source, status = excluded.status,
       skip_reason = excluded.skip_reason, grant_version = excluded.grant_version,
       confirmed_at = excluded.confirmed_at, indexed_at = excluded.indexed_at, updated_at = excluded.updated_at`,
    catalog.spaceId, projectId, file.sourceId, file.fileRef, outcome.version, outcome.contentHash, file.filename,
    firstLine, lastLine, category, categorySource, status, skipReason, file.grant.grant_version,
    confirmedAt, indexedAt, updatedAt,
  )
  return publicFile({
    space_id: catalog.spaceId, project_id: projectId, source_id: file.sourceId, file_ref: file.fileRef,
    version: outcome.version, content_hash: outcome.contentHash, filename: file.filename,
    first_line: firstLine, last_line: lastLine, category, category_source: categorySource, status,
    skip_reason: skipReason, grant_version: file.grant.grant_version, confirmed_at: confirmedAt,
    indexed_at: indexedAt, updated_at: updatedAt,
  })
}

export interface ListGrantedFilesOptions {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly limit?: number
  readonly offset?: number
  readonly maxFileBytes?: number
  readonly isolation?: IsolationInput | IsolationAssessment
}
export interface GrantProgress {
  readonly processed: number
  readonly total: number
  readonly pending: number
  readonly indexed: number
  readonly skipped: number
  readonly failed: number
}
export interface ListGrantedFilesResult extends ProjectGrants {
  readonly files: readonly GrantFileView[]
  readonly progress: GrantProgress
  readonly batch: { readonly offset: number; readonly limit: number; readonly hasMore: boolean; readonly nextOffset: number | null }
}
export function listGrantedFiles(options: ListGrantedFilesOptions): ListGrantedFilesResult | Failure {
  const resolved = resolveProjectGrants({ catalog: options.catalog, projectId: options.projectId, isolation: options.isolation })
  if (!resolved.ok) return resolved
  const limit = options.limit ?? MAX_GRANT_BATCH
  const offset = options.offset ?? 0
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_GRANT_BATCH) {
    return { ok: false, code: 'BATCH_LIMIT_INVALID', message: '单批最多处理 100 份资料', isolation: resolved.isolation }
  }
  if (!Number.isInteger(offset) || offset < 0) return { ok: false, code: 'BATCH_OFFSET_INVALID', message: '批次偏移无效', isolation: resolved.isolation }
  const maxBytes = options.maxFileBytes ?? MAX_GRANT_FILE_BYTES
  if (!Number.isFinite(maxBytes) || maxBytes < 1 || maxBytes > MAX_GRANT_FILE_BYTES) {
    return { ok: false, code: 'FILE_LIMIT_INVALID', message: '文件大小上限无效', isolation: resolved.isolation }
  }
  const { catalog, projectId } = options
  const grantRows = resolved.grants.map((grant) => catalog.get<GrantRow>(
    'SELECT * FROM project_grants WHERE grant_id = ? AND space_id = ? AND project_id = ?',
    grant.grantId, catalog.spaceId, projectId,
  )).filter((row): row is GrantRow => row !== undefined)
  const discovered: DiscoveredFile[] = []
  const seen = new Set<string>()
  const now = catalog.nowIso()
  for (const grant of grantRows) {
    const checked = validateExistingGrant(catalog, grant)
    if (!checked.ok) { catalog.transaction(() => markGrantInvalid(catalog, grant, checked.code, now)); continue }
    discoverGrantFiles(grant, checked.real, discovered, seen)
  }
  const allSourceIds = new Set(discovered.map((item) => item.sourceId))
  const slice = discovered.slice(offset, offset + limit)
  const files: GrantFileView[] = []
  let processed = 0
  let pending = 0
  let indexed = 0
  let skipped = 0
  let failed = 0
  catalog.transaction(() => {
    for (const item of slice) {
      try {
        const outcome = scanDiscoveredFile(item, maxBytes)
        const existing = catalog.get<FileRow>(
          'SELECT * FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?',
          catalog.spaceId, projectId, item.sourceId,
        )
        const view = upsertScannedFile(catalog, projectId, item, outcome, existing, now)
        files.push(view)
        processed += 1
        if (view.status === 'pending') pending += 1
        else if (view.status === 'indexed') indexed += 1
        else if (view.status === 'skipped' || view.status === 'stale') skipped += 1
      } catch {
        failed += 1
        processed += 1
      }
    }
    const rows = catalog.all<{ source_id: string; status: string }>(
      'SELECT source_id, status FROM project_files WHERE space_id = ? AND project_id = ?',
      catalog.spaceId, projectId,
    )
    for (const row of rows) {
      if (allSourceIds.has(row.source_id) || row.status === 'stale') continue
      catalog.run(
        `UPDATE project_files SET status = 'stale', skip_reason = 'file-missing', category = NULL, category_source = 'stale',
           confirmed_at = NULL, indexed_at = NULL, updated_at = ?
         WHERE space_id = ? AND project_id = ? AND source_id = ?`,
        now, catalog.spaceId, projectId, row.source_id,
      )
    }
  })
  return {
    ...resolved, files, progress: { processed, total: discovered.length, pending, indexed, skipped, failed },
    batch: { offset, limit, hasMore: offset + slice.length < discovered.length, nextOffset: offset + slice.length < discovered.length ? offset + slice.length : null },
  }
}


export interface CategorySelection { readonly sourceId: string; readonly category: string }
export interface ConfirmItemResult {
  readonly sourceId: string
  readonly ok: boolean
  readonly code?: string
  readonly message?: string
  readonly status?: GrantFileStatus
  readonly category?: FileCategory | null
}
export interface ConfirmCategoriesResult {
  readonly ok: boolean
  readonly code?: string
  readonly message?: string
  readonly indexed: number
  readonly rejected: number
  readonly results: readonly ConfirmItemResult[]
  readonly permissionVersion: string | null
  readonly isolation: IsolationAssessment | null
}
export interface ConfirmCategoriesOptions {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly selections: readonly CategorySelection[]
  readonly confirmed: boolean
  readonly isolation?: IsolationInput | IsolationAssessment
}
export function confirmCategories(options: ConfirmCategoriesOptions): ConfirmCategoriesResult {
  if (options.confirmed !== true) {
    return { ok: false, code: 'CONFIRMATION_REQUIRED', message: '只有用户明确确认选中项后才能建立索引', indexed: 0, rejected: 0, results: [], permissionVersion: null, isolation: null }
  }
  return indexConfirmedFiles({
    catalog: options.catalog, projectId: options.projectId, selections: options.selections, isolation: options.isolation,
  })
}
export function indexConfirmedFiles(options: {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly selections: readonly CategorySelection[]
  readonly isolation?: IsolationInput | IsolationAssessment
}): ConfirmCategoriesResult {
  const { catalog, projectId } = options
  const isolation = resolveIsolation(options.isolation)
  const loaded = loadProject(catalog, projectId)
  if (!loaded.ok) {
    return { ok: false, code: loaded.code, message: loaded.message, indexed: 0, rejected: 0, results: [], permissionVersion: null, isolation }
  }
  if (!isolation.isolated) {
    return { ok: false, code: 'ISOLATION_UNVERIFIED', message: '无法确认高权限隔离，已阻止确认入库', indexed: 0, rejected: 0, results: [], permissionVersion: permissionVersionFor(catalog, projectId), isolation }
  }
  if (!Array.isArray(options.selections)) {
    return { ok: false, code: 'SELECTION_INVALID', message: '确认项格式无效', indexed: 0, rejected: 0, results: [], permissionVersion: permissionVersionFor(catalog, projectId), isolation }
  }
  const unique = new Map<string, CategorySelection>()
  for (const selection of options.selections) {
    if (typeof selection?.sourceId === 'string' && selection.sourceId) unique.set(selection.sourceId, selection)
  }
  const now = catalog.nowIso()
  const results: ConfirmItemResult[] = []
  let indexed = 0
  let rejected = 0
  catalog.transaction(() => {
    for (const selection of unique.values()) {
      const category = normalizeCategory(selection.category)
      if (category === null) {
        rejected += 1
        results.push({ sourceId: selection.sourceId, ok: false, code: 'INVALID_CATEGORY', message: '类别不在预定义范围内', status: undefined })
        continue
      }
      const checked = recheckGrantAndVersion({ catalog, projectId, sourceId: selection.sourceId, isolation })
      if (!checked.ok) {
        markRecheckFailure(catalog, projectId, selection.sourceId, checked.code, now)
        rejected += 1
        results.push({ sourceId: selection.sourceId, ok: false, code: checked.code, message: checked.message })
        continue
      }
      catalog.run(
        `UPDATE project_files SET category = ?, category_source = 'user', status = 'indexed', skip_reason = NULL,
           grant_version = ?, confirmed_at = ?, indexed_at = ?, updated_at = ?
         WHERE space_id = ? AND project_id = ? AND source_id = ?`,
        category, checked.grant.grantVersion, now, now, now, catalog.spaceId, projectId, selection.sourceId,
      )
      indexed += 1
      results.push({ sourceId: selection.sourceId, ok: true, status: 'indexed', category })
    }
  })
  return {
    ok: rejected === 0, indexed, rejected, results, permissionVersion: permissionVersionFor(catalog, projectId), isolation,
  }
}

export interface ConfirmedIndexItem {
  readonly spaceId: string
  readonly projectId: string
  readonly sourceId: string
  readonly grantId: string
  readonly grantKind: GrantKind
  readonly filename: string
  readonly version: string
  readonly contentHash: string
  readonly firstLine: string
  readonly lastLine: string
  readonly category: FileCategory
  readonly categoryLabel: string
  readonly confirmedAt: string | null
  readonly indexedAt: string | null
}
export function queryConfirmedIndex(options: {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly category?: string
  readonly isolation?: IsolationInput | IsolationAssessment
}): { ok: true; items: readonly ConfirmedIndexItem[]; permissionVersion: string; isolation: IsolationAssessment } | Failure {
  const resolved = resolveProjectGrants({ catalog: options.catalog, projectId: options.projectId, isolation: options.isolation })
  if (!resolved.ok) return resolved
  if (!resolved.isolation.isolated) {
    return { ok: false, code: 'ISOLATION_UNVERIFIED', message: '无法确认高权限隔离，已阻止读取已确认索引', isolation: resolved.isolation }
  }
  const wanted = options.category === undefined ? null : normalizeCategory(options.category)
  if (options.category !== undefined && wanted === null) return { ok: false, code: 'INVALID_CATEGORY', message: '类别不在预定义范围内', isolation: resolved.isolation }
  const { catalog, projectId } = options
  const rows = catalog.all<FileRow>(
    `SELECT * FROM project_files WHERE space_id = ? AND project_id = ? AND status = 'indexed' ORDER BY source_id`,
    catalog.spaceId, projectId,
  )
  const now = catalog.nowIso()
  const items: ConfirmedIndexItem[] = []
  for (const row of rows) {
    const category = normalizeCategory(row.category)
    if (category === null || (wanted !== null && category !== wanted)) continue
    const checked = recheckGrantAndVersion({ catalog, projectId, sourceId: row.source_id, isolation: resolved.isolation })
    if (!checked.ok) {
      markRecheckFailure(catalog, projectId, row.source_id, checked.code, now)
      continue
    }
    items.push({
      spaceId: catalog.spaceId, projectId, sourceId: row.source_id, grantId: checked.grant.grantId,
      grantKind: checked.grant.kind, filename: row.filename, version: row.version, contentHash: row.content_hash,
      firstLine: row.first_line, lastLine: row.last_line, category, categoryLabel: FILE_CATEGORY_LABELS[category],
      confirmedAt: row.confirmed_at, indexedAt: row.indexed_at,
    })
  }
  return { ok: true, items, permissionVersion: resolved.permissionVersion, isolation: resolved.isolation }
}
