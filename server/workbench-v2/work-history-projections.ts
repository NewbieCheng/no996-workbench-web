/**
 * Work history projections (plan 8.7/8.8): work/version reads, click-time
 * conversation resolution and knowledge index row projection.
 * Pure over injected snapshots; never reads/writes real data or mints IDs.
 */
import {
  DEFAULT_HISTORY_PAGE_SIZE,
  DEFAULT_HISTORY_TIME_ZONE,
  HISTORY_LINK_ROLES,
  HistoryError,
  MAX_HISTORY_PAGE_SIZE,
  type ConversationResolution,
  type HistoryAssetProjection,
  type HistoryLinkRole,
  type HistoryParentProjection,
  type HistoryReadScope,
  type HistorySnapshot,
  type HistoryVersionDetail,
  type HistoryVersionItem,
  type HistoryWorkSummary,
  type HistoryWorksFilter,
  type HistoryWorksPage,
  type KnowledgeIndexAction,
  type KnowledgeIndexInclusion,
  type KnowledgeIndexProjection,
  type KnowledgeIndexRequest,
  type KnowledgeIndexRow,
  type VersionLinkProjection,
} from './work-history-types.ts'
import {
  assertScope,
  buildWorkDisplayName,
  compareWorkOrder,
  decodeCursor,
  encodeCursor,
  findVisibleContext,
  formatHistoryTime,
  formatVersionLabel,
  isFiniteTimestamp,
  isLinkRole,
  isNonEmptyString,
  isSafeAssetRef,
  isSafeLinkBase,
  isSafeShortRef,
  normalizeDisplayNo,
  normalizeSearch,
  pageLabelFor,
  rawLinksFor,
  resolveSelectedLink,
  sanitizeWorkTitle,
  scopeProjectAccess,
  unboundResolution,
  unavailableResolution,
  visibleWorkContexts,
  type VisibleVersion,
  type VisibleWorkContext,
} from './work-history-core.ts'

function summaryForContext(scope: HistoryReadScope, snapshot: HistorySnapshot, ctx: VisibleWorkContext): HistoryWorkSummary {
  const { work, access, versions } = ctx
  const latest = versions[versions.length - 1]!
  const title = sanitizeWorkTitle(work.title)
  const pageLabel = pageLabelFor(work)
  const displayName = buildWorkDisplayName(work)
  const mainResolution = rawLinksFor(snapshot, scope, work.documentId, latest.version.versionId, 'main')
  const canOpenConversation = mainResolution.length === 1
    && isSafeLinkBase(mainResolution[0]!, scope, work, latest.version.versionId, 'main')
    && mainResolution[0]!.access !== 'revoked'
    && resolveSelectedLink(scope, snapshot, work, 'main', mainResolution[0]!).status === 'verified'
  const readOnly = access !== 'write'
  return {
    spaceId: work.spaceId,
    projectId: work.projectId,
    pageId: work.pageId,
    pageLabel,
    kind: work.kind,
    documentId: work.documentId,
    displayNo: normalizeDisplayNo(work.displayNo),
    title,
    displayName,
    status: work.status,
    revision: work.revision,
    latestVersionId: latest.version.versionId,
    latestOrdinal: latest.version.ordinal,
    latestVersionLabel: formatVersionLabel(latest.version.ordinal),
    latestVersionAt: latest.version.createdAt,
    versionCount: versions.length,
    currentVersionVisible: isNonEmptyString(work.currentVersionId) && versions.some((v) => v.version.versionId === work.currentVersionId),
    updatedAt: work.updatedAt,
    readOnly,
    actions: {
      canOpen: true,
      canContinue: !readOnly,
      canRename: !readOnly,
      canOpenConversation,
    },
  }
}

/**
 * `listWorks({project,page?,query?,status?,cursor?})`: access is resolved first,
 * then filters, sort, count and cursor pagination. Works with no visible
 * versions are omitted so all-revoked history never shows an empty ghost row.
 */
export function listWorks(
  scope: HistoryReadScope,
  snapshot: HistorySnapshot,
  filter: HistoryWorksFilter = {},
): HistoryWorksPage {
  assertScope(scope)
  if (filter === null || typeof filter !== 'object' || Array.isArray(filter)) {
    throw new HistoryError('INVALID_FILTER', '筛选条件无效')
  }
  const input: HistoryWorksFilter = filter
  const limit = input.limit ?? DEFAULT_HISTORY_PAGE_SIZE
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_HISTORY_PAGE_SIZE) {
    throw new HistoryError('INVALID_LIMIT', `分页大小必须是 1-${MAX_HISTORY_PAGE_SIZE} 的整数`)
  }
  if (input.projectId !== undefined && input.projectId !== null && !isNonEmptyString(input.projectId)) {
    throw new HistoryError('INVALID_FILTER', '项目筛选必须是项目 ID 或 null')
  }
  if (input.pageId !== undefined && !isNonEmptyString(input.pageId)) {
    throw new HistoryError('INVALID_FILTER', '页面筛选必须是非空页面 ID')
  }
  if (input.status !== undefined && input.status !== 'active' && input.status !== 'archived') {
    throw new HistoryError('INVALID_FILTER', '状态筛选只能是 active/archived')
  }
  if (input.query !== undefined && typeof input.query !== 'string') {
    throw new HistoryError('INVALID_FILTER', '搜索词必须是字符串')
  }
  const cursor = input.cursor === undefined || input.cursor === null ? null : decodeCursor(input.cursor)
  const query = normalizeSearch(input.query)

  const contexts = visibleWorkContexts(scope, snapshot)
  const summaries: HistoryWorkSummary[] = []
  for (const ctx of contexts) {
    if (input.projectId !== undefined && ctx.work.projectId !== input.projectId) continue
    if (input.pageId !== undefined && ctx.work.pageId !== input.pageId) continue
    if (input.status !== undefined && ctx.work.status !== input.status) continue
    const summary = summaryForContext(scope, snapshot, ctx)
    if (query !== null) {
      const haystack = summary.displayName.normalize('NFKC').toLowerCase()
      if (!haystack.includes(query)) continue
    }
    summaries.push(summary)
  }
  summaries.sort(compareWorkOrder)
  const afterCursor = cursor === null
    ? summaries
    : summaries.filter((row) => compareWorkOrder(row, cursor) > 0)
  const page = afterCursor.slice(0, limit)
  const nextCursor = afterCursor.length > limit ? encodeCursor(page[page.length - 1]!) : null
  return {
    spaceId: scope.spaceId,
    rows: page,
    // Total is the full visible match count for this query, independent of cursor.
    total: summaries.length,
    limit,
    nextCursor,
  }
}

function toVersionItem(
  scope: HistoryReadScope,
  snapshot: HistorySnapshot,
  ctx: VisibleWorkContext,
  visible: VisibleVersion,
): HistoryVersionItem {
  const { work, access } = ctx
  const { version, access: versionAccess } = visible
  const mainRaw = rawLinksFor(snapshot, scope, work.documentId, version.versionId, 'main')
  const canOpenConversation = mainRaw.length === 1
    && isSafeLinkBase(mainRaw[0]!, scope, work, version.versionId, 'main')
    && mainRaw[0]!.access !== 'revoked'
    && resolveSelectedLink(scope, snapshot, work, 'main', mainRaw[0]!).status === 'verified'
  const readOnly = access !== 'write' || versionAccess !== 'write'
  return {
    versionId: version.versionId,
    ordinal: version.ordinal,
    label: formatVersionLabel(version.ordinal),
    parentVersionId: isNonEmptyString(version.parentVersionId) ? version.parentVersionId : null,
    baseRevision: version.baseRevision,
    createdAt: version.createdAt,
    origin: sanitizeWorkTitle(version.origin, { fallback: 'unknown', maxLength: 24 }),
    renderVersion: version.renderVersion === undefined ? null : version.renderVersion,
    isCurrent: isNonEmptyString(work.currentVersionId) && work.currentVersionId === version.versionId,
    readOnly,
    canOpenConversation,
    actions: {
      canRead: true,
      canContinueFrom: !readOnly,
      canRename: false,
    },
  }
}

/**
 * `listVersions(documentId)`: ordered immutable versions of one visible work.
 * Returns `null` for hidden/unknown works or when every version is revoked, so
 * callers cannot distinguish "no access" from "does not exist".
 */
export function listVersions(
  scope: HistoryReadScope,
  snapshot: HistorySnapshot,
  documentId: string,
  options: { readonly order?: 'asc' | 'desc' } = {},
): readonly HistoryVersionItem[] | null {
  assertScope(scope)
  const order = options.order ?? 'asc'
  if (order !== 'asc' && order !== 'desc') throw new HistoryError('INVALID_FILTER', '版本排序只能是 asc/desc')
  const ctx = findVisibleContext(visibleWorkContexts(scope, snapshot), documentId)
  if (ctx === null) return null
  const items = ctx.versions.map((visible) => toVersionItem(scope, snapshot, ctx, visible))
  if (order === 'desc') items.reverse()
  return items
}

/**
 * `readVersion(documentId, versionId)`: read-only metadata, ordered asset
 * health, parent availability, link summaries and allowed actions. Missing
 * assets mark only that asset; the version stays readable with its stored
 * renderVersion. Never returns session IDs or snapshot/mutation internals.
 */
export function readVersion(
  scope: HistoryReadScope,
  snapshot: HistorySnapshot,
  documentId: string,
  versionId: string,
): HistoryVersionDetail | null {
  assertScope(scope)
  if (!isNonEmptyString(versionId)) return null
  const ctx = findVisibleContext(visibleWorkContexts(scope, snapshot), documentId)
  if (ctx === null) return null
  const visible = ctx.versions.find((item) => item.version.versionId === versionId)
  if (visible === undefined) return null
  const { work } = ctx
  const { version } = visible
  const item = toVersionItem(scope, snapshot, ctx, visible)
  const workTitle = sanitizeWorkTitle(work.title)
  const workDisplayName = buildWorkDisplayName(work)

  let parent: HistoryParentProjection | null = null
  if (isNonEmptyString(version.parentVersionId)) {
    const visibleParent = ctx.versions.find((candidate) => candidate.version.versionId === version.parentVersionId)
    parent = visibleParent === undefined
      ? { versionId: version.parentVersionId, available: false, ordinal: null, label: null }
      : {
          versionId: visibleParent.version.versionId,
          available: true,
          ordinal: visibleParent.version.ordinal,
          label: formatVersionLabel(visibleParent.version.ordinal),
        }
  }

  const assets: HistoryAssetProjection[] = []
  if (Array.isArray(version.assetRefs)) {
    for (const asset of version.assetRefs) {
      if (!asset || !isSafeAssetRef(asset.assetId)) continue
      const slotId = isNonEmptyString(asset.slotId) ? asset.slotId : null
      if (asset.status === undefined || asset.status === 'available') {
        assets.push({ assetId: asset.assetId, slotId, available: true, reason: null })
      } else if (asset.status === 'missing' || asset.status === 'denied') {
        assets.push({ assetId: asset.assetId, slotId, available: false, reason: asset.status })
      } else {
        assets.push({ assetId: asset.assetId, slotId, available: false, reason: 'unavailable' })
      }
    }
  }

  const links: VersionLinkProjection[] = []
  for (const role of HISTORY_LINK_ROLES) {
    const roleLinks = rawLinksFor(snapshot, scope, documentId, versionId, role)
    const linkIdCounts = new Map<string, number>()
    for (const link of roleLinks) {
      if (isNonEmptyString(link.linkId)) linkIdCounts.set(link.linkId, (linkIdCounts.get(link.linkId) ?? 0) + 1)
    }
    for (const link of roleLinks) {
      if (!isSafeLinkBase(link, scope, work, versionId, role)) continue
      if (link.access === 'revoked') continue
      if (role === 'main' && roleLinks.length > 1) {
        links.push({
          linkId: link.linkId,
          role,
          attemptId: isNonEmptyString(link.attemptId) ? link.attemptId : null,
          turnId: isNonEmptyString(link.turnId) ? link.turnId : null,
          originVersionId: isNonEmptyString(link.originVersionId) ? link.originVersionId : null,
          bindingVersion: link.bindingVersion as number,
          createdAt: isFiniteTimestamp(link.createdAt) ? link.createdAt : null,
          conversationStatus: 'unavailable',
          available: false,
          reason: 'link-ambiguous',
        })
        continue
      }
      if (linkIdCounts.get(link.linkId) !== 1) {
        links.push({
          linkId: link.linkId,
          role,
          attemptId: isNonEmptyString(link.attemptId) ? link.attemptId : null,
          turnId: isNonEmptyString(link.turnId) ? link.turnId : null,
          originVersionId: isNonEmptyString(link.originVersionId) ? link.originVersionId : null,
          bindingVersion: link.bindingVersion as number,
          createdAt: isFiniteTimestamp(link.createdAt) ? link.createdAt : null,
          conversationStatus: 'unavailable',
          available: false,
          reason: 'link-ambiguous',
        })
        continue
      }
      const resolution = resolveSelectedLink(scope, snapshot, work, role, link)
      links.push({
        linkId: link.linkId,
        role,
        attemptId: isNonEmptyString(link.attemptId) ? link.attemptId : null,
        turnId: isNonEmptyString(link.turnId) ? link.turnId : null,
        originVersionId: isNonEmptyString(link.originVersionId) ? link.originVersionId : null,
        bindingVersion: link.bindingVersion as number,
        createdAt: isFiniteTimestamp(link.createdAt) ? link.createdAt : null,
        conversationStatus: resolution.status,
        available: resolution.status === 'verified',
        reason: resolution.status === 'verified' ? null : resolution.reason,
      })
    }
  }
  links.sort((a, b) =>
    HISTORY_LINK_ROLES.indexOf(a.role) - HISTORY_LINK_ROLES.indexOf(b.role)
    || (a.createdAt ?? 0) - (b.createdAt ?? 0)
    || (a.linkId < b.linkId ? -1 : a.linkId > b.linkId ? 1 : 0))

  const verifiedRole = (role: HistoryLinkRole): boolean => links.some((link) => link.role === role && link.available)
  return {
    ...item,
    spaceId: work.spaceId,
    projectId: work.projectId,
    pageId: work.pageId,
    workTitle,
    workDisplayName,
    parent,
    assets,
    links,
  }
}

/**
 * `resolveConversation(documentId, versionId, role)`: click-time verification
 * of a version's frozen conversation. Returns `null` when the work/version is
 * not visible. A real session ID appears only in a `verified` result, and only
 * for the frozen link's own session - never today's main session or another
 * work's conversation.
 */
export function resolveConversation(
  scope: HistoryReadScope,
  snapshot: HistorySnapshot,
  documentId: string,
  versionId: string,
  role: HistoryLinkRole,
  options: { readonly linkId?: string | null } = {},
): ConversationResolution | null {
  assertScope(scope)
  if (!isLinkRole(role)) throw new HistoryError('INVALID_ROLE', '会话角色只能是 main/execution/source')
  if (!isNonEmptyString(versionId)) return null
  const ctx = findVisibleContext(visibleWorkContexts(scope, snapshot), documentId)
  if (ctx === null) return null
  const visible = ctx.versions.find((item) => item.version.versionId === versionId)
  if (visible === undefined) return null
  const { work } = ctx
  const rawLinks = rawLinksFor(snapshot, scope, documentId, versionId, role)
  const requestedLinkId = options.linkId ?? null
  if (requestedLinkId !== null && !isNonEmptyString(requestedLinkId)) {
    throw new HistoryError('INVALID_FILTER', 'linkId 必须是非空字符串')
  }

  if (role === 'main') {
    if (rawLinks.length === 0) return unboundResolution(role, documentId, versionId, null)
    if (rawLinks.length > 1) return unavailableResolution(role, documentId, versionId, null, 'link-ambiguous')
    const link = rawLinks[0]!
    if (requestedLinkId !== null && link.linkId !== requestedLinkId) {
      return unavailableResolution(role, documentId, versionId, null, 'link-not-found')
    }
    if (!isSafeLinkBase(link, scope, work, versionId, role)) {
      return unavailableResolution(role, documentId, versionId, null, 'link-invalid')
    }
    if (link.access === 'revoked') return unavailableResolution(role, documentId, versionId, null, 'link-access-revoked')
    return resolveSelectedLink(scope, snapshot, work, role, link)
  }

  if (requestedLinkId !== null) {
    const matches = rawLinks.filter((link) => link.linkId === requestedLinkId)
    if (matches.length === 0) return unavailableResolution(role, documentId, versionId, null, 'link-not-found')
    if (matches.length > 1) return unavailableResolution(role, documentId, versionId, null, 'link-ambiguous')
    const link = matches[0]!
    if (!isSafeLinkBase(link, scope, work, versionId, role)) {
      return unavailableResolution(role, documentId, versionId, null, 'link-invalid')
    }
    if (link.access === 'revoked') return unavailableResolution(role, documentId, versionId, null, 'link-access-revoked')
    return resolveSelectedLink(scope, snapshot, work, role, link)
  }

  if (rawLinks.length === 0) return unboundResolution(role, documentId, versionId, null)
  const valid = rawLinks.filter((link) => isSafeLinkBase(link, scope, work, versionId, role))
  if (valid.length === 0) return unavailableResolution(role, documentId, versionId, null, 'link-invalid')
  const active = valid.filter((link) => link.access !== 'revoked')
  if (active.length === 0) return unavailableResolution(role, documentId, versionId, null, 'link-access-revoked')
  if (active.length > 1) {
    return unavailableResolution(role, documentId, versionId, null, 'link-selection-required', {
      candidateLinkIds: active.map((link) => link.linkId),
    })
  }
  return resolveSelectedLink(scope, snapshot, work, role, active[0]!)
}

// ---------------------------------------------------------------------------
// 8.8 knowledge index row projection
// ---------------------------------------------------------------------------

function inclusionKey(documentId: string, versionId: string): string {
  return `${documentId}\u0000${versionId}`
}

function buildInclusionMap(inclusions: readonly KnowledgeIndexInclusion[]): Map<string, KnowledgeIndexInclusion | null> {
  const map = new Map<string, KnowledgeIndexInclusion | null>()
  for (const inclusion of inclusions) {
    if (!inclusion || !isNonEmptyString(inclusion.documentId) || !isNonEmptyString(inclusion.versionId)) continue
    const key = inclusionKey(inclusion.documentId, inclusion.versionId)
    if (map.has(key)) {
      // Duplicate/conflicting confirmations are ambiguous: fail closed.
      map.set(key, null)
      continue
    }
    map.set(key, inclusion)
  }
  return map
}

function validInclusion(
  map: ReadonlyMap<string, KnowledgeIndexInclusion | null>,
  documentId: string,
  versionId: string,
): KnowledgeIndexInclusion | null {
  const entry = map.get(inclusionKey(documentId, versionId))
  if (entry === undefined || entry === null) return null
  if (!isSafeShortRef(entry.shortRef)) return null
  return entry
}

/**
 * Project visible works into the one project index table (plan 8.8).
 *
 * - Static mode is only honored when the caller explicitly requests it, the
 *   project is writable for this viewer, and the trusted directory capability
 *   reports both writable and accessConfirmed. Otherwise the result is a live
 *   dynamic view (same columns/rows shape), never a stale static table.
 * - Static rows require explicit inclusion, saved + adopted + public versions,
 *   and a trusted short code. Drafts/private/unconfirmed versions never leak.
 * - Dynamic rows reflect what the current viewer may read; they still carry only
 *   `shortRef` for actions and never session IDs or raw identifiers.
 * - Pure projection: `writesPerformed` is always 0.
 */
export function projectKnowledgeIndex(request: KnowledgeIndexRequest): KnowledgeIndexProjection {
  const { scope, snapshot, inclusions, projectId } = request
  assertScope(scope)
  if (projectId !== null && !isNonEmptyString(projectId)) {
    throw new HistoryError('INVALID_PROJECT_ID', '知识库索引必须指定项目 ID 或明确未归类 null')
  }
  const timeZone = request.timeZone ?? DEFAULT_HISTORY_TIME_ZONE
  // Validate the time zone even when no rows are produced.
  formatHistoryTime(0, timeZone)
  const requestedMode = request.requestedMode ?? 'dynamic'
  if (requestedMode !== 'static' && requestedMode !== 'dynamic') {
    throw new HistoryError('INVALID_FILTER', '索引模式只能是 static/dynamic')
  }
  const directoryWritable = request.directory?.writable === true
  const directoryConfirmed = request.directory?.accessConfirmed === true
  const scopeWritable = projectId !== null && scopeProjectAccess(scope, projectId) === 'write'
  const mode: 'static' | 'dynamic' = requestedMode === 'static' && scopeWritable && directoryWritable && directoryConfirmed
    ? 'static'
    : 'dynamic'

  const inclusionMap = buildInclusionMap(Array.isArray(inclusions) ? inclusions : [])
  const contexts = visibleWorkContexts(scope, snapshot)
  const internalRows: { readonly updatedAt: number; readonly documentId: string; readonly row: KnowledgeIndexRow }[] = []

  for (const ctx of contexts) {
    const { work, access, versions } = ctx
    if (work.projectId !== projectId) continue
    if (mode === 'static' && access !== 'write') continue

    let chosen: VisibleVersion | null = null
    let chosenInclusion: KnowledgeIndexInclusion | null = null
    for (let i = versions.length - 1; i >= 0; i -= 1) {
      const candidate = versions[i]!
      const inclusion = validInclusion(inclusionMap, work.documentId, candidate.version.versionId)
      if (mode === 'static') {
        if (inclusion === null) continue
        if (inclusion.included !== true || inclusion.saved !== true || inclusion.adopted !== true || inclusion.publicToDirectory !== true) continue
        chosen = candidate
        chosenInclusion = inclusion
        break
      }
      chosen = candidate
      chosenInclusion = inclusion
      break
    }
    if (chosen === null) continue

    const shortRef = chosenInclusion !== null && isSafeShortRef(chosenInclusion.shortRef) ? chosenInclusion.shortRef : null
    const detail: KnowledgeIndexAction<'打开'> | null = shortRef === null ? null : { label: '打开', ref: shortRef }
    const mainRaw = rawLinksFor(snapshot, scope, work.documentId, chosen.version.versionId, 'main')
    const conversationVerified = shortRef !== null
      && mainRaw.length === 1
      && isSafeLinkBase(mainRaw[0]!, scope, work, chosen.version.versionId, 'main')
      && mainRaw[0]!.access !== 'revoked'
      && resolveSelectedLink(scope, snapshot, work, 'main', mainRaw[0]!).status === 'verified'
    const conversation: KnowledgeIndexAction<'查看'> | null = conversationVerified && shortRef !== null
      ? { label: '查看', ref: shortRef }
      : null
    const title = sanitizeWorkTitle(work.title)
    const row: KnowledgeIndexRow = {
      workTitle: title,
      pageLabel: pageLabelFor(work),
      versionLabel: formatVersionLabel(chosen.version.ordinal),
      updatedAt: work.updatedAt,
      updatedLabel: formatHistoryTime(work.updatedAt, timeZone),
      shortRef,
      detail,
      conversation,
    }
    internalRows.push({ updatedAt: work.updatedAt, documentId: work.documentId, row })
  }

  internalRows.sort((a, b) => compareWorkOrder(a, b))
  return {
    mode,
    projectId,
    timeZone,
    rows: internalRows.map((entry) => entry.row),
    writesPerformed: 0,
  }
}
