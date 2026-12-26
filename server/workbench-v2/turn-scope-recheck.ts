/** P2-07 pre-submit recheck: source ID, version, grant version, permission version and bounded excerpts. */
import type { WorkbenchCatalog } from './catalog.ts'
import { MAX_GRANT_FILE_BYTES, normalizeCategory, parseFileRef, resolveIsolation, sha256 } from './grants-model.ts'
import { readContainedFile } from './grants-fs.ts'
import { queryConfirmedIndex, recheckGrantAndVersion, type FileCategory, type GrantKind, type IsolationAssessment, type IsolationInput } from './grants.ts'
import { HISTORY_REFERENCE_USAGES, PRODUCT_ARTIFACT_KEYS, SOURCE_LIMITS, ZERO_SIDE_EFFECTS, cleanExcerpt, nonEmptyText, type ProductArtifactKey } from './turn-scope-model.ts'
export type TurnSourceKind = 'fact' | 'history'

export interface TurnSourceSelection {
  readonly kind: TurnSourceKind
  /** For facts: knowledge / insights / points. Not used for history references. */
  readonly key?: ProductArtifactKey | null
  readonly sourceId: string
  readonly version: string
  readonly contentHash?: string | null
  readonly grantId?: string | null
  readonly grantVersion?: number | null
  readonly productId?: string | null
  readonly usage?: string | null
}

export interface RecheckTurnSourcesOptions {
  readonly catalog: WorkbenchCatalog
  readonly spaceId?: string
  readonly projectId: string
  readonly selections: readonly TurnSourceSelection[]
  readonly expectedPermissionVersion?: string | null
  readonly isolation?: IsolationInput | IsolationAssessment
  /** Only read file bodies when true; default returns metadata only. */
  readonly extract?: boolean
  readonly maxExcerptChars?: number
  readonly selectedProductId?: string | null
  /** Confirmed categories allowed as style references. Default: ['brand']. */
  readonly historyCategories?: readonly string[]
}

export interface VerifiedTurnSource {
  readonly kind: TurnSourceKind
  readonly key: ProductArtifactKey | null
  readonly sourceId: string
  readonly grantId: string
  readonly grantKind: GrantKind
  readonly grantVersion: number
  readonly filename: string
  readonly version: string
  readonly contentHash: string
  readonly category: FileCategory
  readonly categoryLabel: string
  readonly spaceId: string
  readonly projectId: string
  readonly usage: 'fact' | 'style-reference-only'
  readonly excerpt: string | null
  readonly excerptTruncated: boolean
  readonly untrustedContent: true
}

export interface InvalidTurnSource {
  readonly kind: TurnSourceKind
  readonly key: ProductArtifactKey | null
  readonly sourceId: string
  readonly version: string
  readonly code: string
  readonly message: string
}

export interface RecheckTurnSourcesResult {
  readonly ok: boolean
  readonly allowed: boolean
  readonly code: string
  readonly message: string
  readonly spaceId: string
  readonly projectId: string
  readonly permissionVersion: string | null
  readonly facts: readonly VerifiedTurnSource[]
  readonly historyRefs: readonly VerifiedTurnSource[]
  readonly invalid: readonly InvalidTurnSource[]
  readonly historyUsed: boolean
  readonly limits: readonly string[]
  readonly sideEffects: typeof ZERO_SIDE_EFFECTS
}

function recheckFailure(code: string, message: string, spaceId: string, projectId: string): RecheckTurnSourcesResult {
  return {
    ok: false, allowed: false, code, message, spaceId, projectId, permissionVersion: null,
    facts: [], historyRefs: [], invalid: [], historyUsed: false,
    limits: SOURCE_LIMITS, sideEffects: ZERO_SIDE_EFFECTS,
  }
}

function invalidSource(selection: TurnSourceSelection, code: string, message: string): InvalidTurnSource {
  return {
    kind: selection.kind,
    key: selection.key ?? null,
    sourceId: typeof selection.sourceId === 'string' ? selection.sourceId : String(selection.sourceId ?? ''),
    version: typeof selection.version === 'string' ? selection.version : String(selection.version ?? ''),
    code,
    message,
  }
}

function readVerifiedExcerpt(catalog: WorkbenchCatalog, projectId: string, sourceId: string, max: number, expectedContentHash: string): { excerpt: string; truncated: boolean } | null {
  const file = catalog.get<{ file_ref: string }>(
    'SELECT file_ref FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?',
    catalog.spaceId, projectId, sourceId,
  )
  if (!file) return null
  const parsed = parseFileRef(file.file_ref)
  if (!parsed) return null
  const grant = catalog.get<{ path_real: string; status: string }>(
    'SELECT path_real, status FROM project_grants WHERE grant_id = ? AND space_id = ? AND project_id = ?',
    parsed.grantId, catalog.spaceId, projectId,
  )
  if (!grant || grant.status !== 'active') return null
  const read = readContainedFile(grant.path_real, parsed.rel, MAX_GRANT_FILE_BYTES)
  if (!read.ok) return null
  if (sha256(read.data) !== expectedContentHash) return null
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(read.data)
  } catch { return null }
  return cleanExcerpt(text, max)
}

/**
 * Rechecks selected facts and history references by source ID, content version,
 * grant version and permission version. Revoked, changed or cross-project
 * selections are dropped with reasons; command-like text in an excerpt never
 * changes permissions or selects additional sources.
 */
export function recheckTurnSources(options: RecheckTurnSourcesOptions): RecheckTurnSourcesResult {
  try {
    if (!options || typeof options !== 'object') return recheckFailure('TURN_INPUT_INVALID', '来源复核请求必须是对象', '', '')
    const { catalog } = options
    if (options.spaceId !== undefined && options.spaceId !== catalog.spaceId) {
      return recheckFailure('SPACE_MISMATCH', '请求空间与当前业务库空间不一致', catalog.spaceId, options.projectId ?? '')
    }
    const spaceId = catalog.spaceId
    if (!nonEmptyText(options.projectId)) return recheckFailure('PROJECT_ID_INVALID', '项目 ID 无效', spaceId, '')
    const projectId = options.projectId
    if (!Array.isArray(options.selections)) return recheckFailure('SELECTION_INVALID', '来源选择格式无效', spaceId, projectId)
    const maxExcerpt = options.maxExcerptChars ?? 160
    if (!Number.isInteger(maxExcerpt) || maxExcerpt < 1 || maxExcerpt > 4000) {
      return recheckFailure('EXCERPT_LIMIT_INVALID', '摘录上限无效', spaceId, projectId)
    }
    const rawHistoryCategories = options.historyCategories ?? ['brand']
    if (!Array.isArray(rawHistoryCategories)) return recheckFailure('INVALID_CATEGORY', '历史参考分类无效', spaceId, projectId)
    const historyCategories: FileCategory[] = []
    for (const raw of rawHistoryCategories) {
      const category = normalizeCategory(raw)
      if (category === null) return recheckFailure('INVALID_CATEGORY', '历史参考分类无效', spaceId, projectId)
      if (!historyCategories.includes(category)) historyCategories.push(category)
    }

    const project = catalog.get<{ project_id: string; status: string }>(
      'SELECT project_id, status FROM projects WHERE project_id = ? AND space_id = ?', projectId, spaceId,
    )
    if (!project) return recheckFailure('PROJECT_NOT_FOUND', '当前空间没有该项目', spaceId, projectId)
    if (project.status !== 'active') return recheckFailure('PROJECT_INACTIVE', '项目当前不可用', spaceId, projectId)

    const isolation = resolveIsolation(options.isolation)
    const indexResult = queryConfirmedIndex({ catalog, projectId, isolation })
    if (!indexResult.ok) return recheckFailure(indexResult.code, indexResult.message, spaceId, projectId)
    if (!indexResult.isolation.isolated) {
      return recheckFailure('ISOLATION_UNVERIFIED', '无法确认高权限隔离，不能读取已确认索引', spaceId, projectId)
    }
    const permissionVersion = indexResult.permissionVersion

    if (options.expectedPermissionVersion !== undefined && options.expectedPermissionVersion !== null
      && options.expectedPermissionVersion !== permissionVersion) {
      const invalid = options.selections.map((selection) => invalidSource(selection, 'PERMISSION_VERSION_CHANGED', '授权版本已变化，旧选择失效'))
      return {
        ok: false, allowed: false, code: 'PERMISSION_VERSION_CHANGED', message: '授权版本已变化，旧选择全部失效，请重新选择来源',
        spaceId, projectId, permissionVersion, facts: [], historyRefs: [], invalid, historyUsed: false,
        limits: SOURCE_LIMITS, sideEffects: ZERO_SIDE_EFFECTS,
      }
    }

    const validSelections: TurnSourceSelection[] = []
    const invalid: InvalidTurnSource[] = []
    const groups = new Map<string, TurnSourceSelection[]>()
    for (const raw of options.selections) {
      if (!raw || typeof raw !== 'object' || (raw.kind !== 'fact' && raw.kind !== 'history')
        || !nonEmptyText(raw.sourceId) || !nonEmptyText(raw.version)) {
        invalid.push(invalidSource(raw ?? ({} as TurnSourceSelection), 'SELECTION_INVALID', '来源选择缺少类型、来源 ID 或版本'))
        continue
      }
      const groupKey = `${raw.kind}\u0000${raw.sourceId}`
      const group = groups.get(groupKey) ?? []
      group.push(raw)
      groups.set(groupKey, group)
    }
    const factSourceIds = new Set<string>()
    for (const [groupKey, group] of groups) {
      const [kind, sourceId] = groupKey.split('\u0000')
      const signatures = new Set(group.map((selection) => `${selection.version}\u0000${selection.contentHash ?? ''}\u0000${selection.grantVersion ?? ''}`))
      if (signatures.size > 1) {
        for (const selection of group) invalid.push(invalidSource(selection, 'DUPLICATE_SELECTION_CONFLICT', '同一来源出现冲突的版本或授权版本'))
        continue
      }
      const selection = group[0]
      if (kind === 'fact') {
        factSourceIds.add(sourceId)
        validSelections.push(selection)
      }
    }
    for (const [groupKey, group] of groups) {
      const [kind, sourceId] = groupKey.split('\u0000')
      if (kind !== 'history') continue
      const signatures = new Set(group.map((selection) => `${selection.version}\u0000${selection.contentHash ?? ''}\u0000${selection.grantVersion ?? ''}`))
      if (signatures.size > 1) continue // already reported as conflict
      const selection = group[0]
      if (factSourceIds.has(sourceId)) {
        invalid.push(invalidSource(selection, 'SOURCE_ROLE_CONFLICT', '同一来源不能同时作为事实和风格参考，引用只保留一次'))
        continue
      }
      validSelections.push(selection)
    }

    const facts: VerifiedTurnSource[] = []
    const historyRefs: VerifiedTurnSource[] = []
    const selectedProduct = options.selectedProductId ?? null
    for (const selection of validSelections) {
      if (selection.kind === 'fact') {
        if (selection.key !== undefined && selection.key !== null
          && !(PRODUCT_ARTIFACT_KEYS as readonly string[]).includes(selection.key)) {
          invalid.push(invalidSource(selection, 'FACT_KEY_INVALID', '事实来源键必须是 knowledge、insights 或 points'))
          continue
        }
        if (selection.usage !== undefined && selection.usage !== null && selection.usage !== 'fact') {
          invalid.push(invalidSource(selection, 'FACT_USAGE_INVALID', '风格参考用途不能作为事实来源'))
          continue
        }
      } else {
        if (selection.key !== undefined && selection.key !== null) {
          invalid.push(invalidSource(selection, 'HISTORY_KEY_INVALID', '历史参考不能使用产品事实档案键'))
          continue
        }
        if (selection.usage !== undefined && selection.usage !== null
          && !(HISTORY_REFERENCE_USAGES as readonly string[]).includes(selection.usage)) {
          invalid.push(invalidSource(selection, 'HISTORY_USAGE_INVALID', '历史参考只允许风格、语气或结构参考用途'))
          continue
        }
      }
      if (selectedProduct !== null && selection.productId !== undefined && selection.productId !== null
        && selection.productId !== selectedProduct) {
        invalid.push(invalidSource(selection, 'PRODUCT_MISMATCH', '来源绑定的产品与当前产品不一致'))
        continue
      }
      if (selection.grantVersion !== undefined && selection.grantVersion !== null
        && (!Number.isInteger(selection.grantVersion) || selection.grantVersion < 1)) {
        invalid.push(invalidSource(selection, 'GRANT_VERSION_INVALID', '来源授权版本无效'))
        continue
      }

      const item = indexResult.items.find((candidate) => candidate.sourceId === selection.sourceId
        && candidate.spaceId === spaceId && candidate.projectId === projectId)
      if (!item) {
        const row = catalog.get<{ status: string; skip_reason: string | null }>(
          'SELECT status, skip_reason FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?',
          spaceId, projectId, selection.sourceId,
        )
        const detail = row?.skip_reason ? `（${row.skip_reason}）` : ''
        invalid.push(invalidSource(selection, 'SOURCE_NOT_CONFIRMED_OR_UNAUTHORIZED', `来源未在本项目已确认且当前有权的索引中${detail}`))
        continue
      }
      if (selection.kind === 'history' && !historyCategories.includes(item.category)) {
        invalid.push(invalidSource(selection, 'HISTORY_CATEGORY_NOT_ALLOWED', '该资料类别不能作为历史风格参考'))
        continue
      }
      if (item.version !== selection.version
        || (selection.contentHash !== undefined && selection.contentHash !== null && selection.contentHash !== item.contentHash)) {
        invalid.push(invalidSource(selection, 'SOURCE_VERSION_CHANGED', '来源版本或内容哈希已变化，旧选择失效'))
        continue
      }
      if (selection.grantId !== undefined && selection.grantId !== null && selection.grantId !== item.grantId) {
        invalid.push(invalidSource(selection, 'GRANT_ID_MISMATCH', '来源授权 ID 与旧选择不一致'))
        continue
      }
      const checked = recheckGrantAndVersion({ catalog, projectId, sourceId: selection.sourceId, isolation: indexResult.isolation })
      if (!checked.ok) {
        invalid.push(invalidSource(selection, checked.code, checked.message))
        continue
      }
      if (selection.grantVersion !== undefined && selection.grantVersion !== null
        && checked.grant.grantVersion !== selection.grantVersion) {
        invalid.push(invalidSource(selection, 'GRANT_VERSION_CHANGED', '来源授权版本已变化，旧选择失效'))
        continue
      }
      if (checked.version !== selection.version
        || (selection.contentHash !== undefined && selection.contentHash !== null && checked.contentHash !== selection.contentHash)) {
        invalid.push(invalidSource(selection, 'SOURCE_VERSION_CHANGED', '来源原件内容已变化，旧选择失效'))
        continue
      }

      let excerpt: string | null = null
      let excerptTruncated = false
      if (options.extract === true) {
        const read = readVerifiedExcerpt(catalog, projectId, selection.sourceId, maxExcerpt, checked.contentHash)
        if (read === null) {
          invalid.push(invalidSource(selection, 'SOURCE_EXCERPT_UNAVAILABLE', '来源原件当前无法安全读取摘录'))
          continue
        }
        excerpt = read.excerpt
        excerptTruncated = read.truncated
      }
      const verified: VerifiedTurnSource = {
        kind: selection.kind,
        key: selection.kind === 'fact' ? selection.key ?? null : null,
        sourceId: item.sourceId,
        grantId: checked.grant.grantId,
        grantKind: checked.grant.kind,
        grantVersion: checked.grant.grantVersion,
        filename: item.filename,
        version: checked.version,
        contentHash: checked.contentHash,
        category: item.category,
        categoryLabel: item.categoryLabel,
        spaceId,
        projectId,
        usage: selection.kind === 'fact' ? 'fact' : 'style-reference-only',
        excerpt,
        excerptTruncated,
        untrustedContent: true,
      }
      if (selection.kind === 'fact') facts.push(verified)
      else historyRefs.push(verified)
    }

    const ok = invalid.length === 0
    const historyUsed = historyRefs.length > 0
    return {
      ok,
      allowed: ok,
      code: ok ? 'SOURCES_CURRENT' : 'SOURCES_INVALID',
      message: ok
        ? facts.length === 0 && !historyUsed
          ? '未使用历史'
          : `已复核 ${facts.length} 份事实来源与 ${historyRefs.length} 份历史参考，均为当前获准版本`
        : '部分来源已失效、换版或越权，已从本轮移除，请重新选择',
      spaceId,
      projectId,
      permissionVersion,
      facts,
      historyRefs,
      invalid,
      historyUsed,
      limits: SOURCE_LIMITS,
      sideEffects: ZERO_SIDE_EFFECTS,
    }
  } catch (error) {
    return recheckFailure('RECHECK_FAILED', error instanceof Error ? error.message : '来源复核失败', '', '')
  }
}
