/** P2-07 history references: same-project granted confirmed candidates, style-only and never facts. */
import type { WorkbenchCatalog } from './catalog.ts'
import { normalizeCategory } from './grants-model.ts'
import { queryConfirmedIndex, type ConfirmedIndexItem, type FileCategory, type GrantKind, type IsolationAssessment, type IsolationInput } from './grants.ts'
import { SOURCE_LIMITS, ZERO_SIDE_EFFECTS, nonEmptyText } from './turn-scope-model.ts'
export interface HistoryAdoptionRecord {
  readonly spaceId?: string
  readonly projectId: string
  readonly productId: string | null
  readonly purpose: string
  readonly sourceId: string
  readonly version: string
  readonly adopted: boolean
}

export interface SelectHistoryRefsOptions {
  readonly catalog: WorkbenchCatalog
  readonly spaceId?: string
  readonly projectId: string
  /** Confirmed index categories eligible as style references. Default: ['brand']. */
  readonly categories?: readonly string[]
  readonly purpose?: string
  readonly productId?: string | null
  /** Auto-recommendation requires trustworthy adoption records (node 13). */
  readonly adoptedOnly?: boolean
  readonly adoptions?: readonly HistoryAdoptionRecord[]
  /** Explicit user choices; omitted means only list candidates. */
  readonly selectedSourceIds?: readonly string[]
  readonly limit?: number
  readonly isolation?: IsolationInput | IsolationAssessment
}

export interface HistoryCandidate {
  readonly spaceId: string
  readonly projectId: string
  readonly sourceId: string
  readonly grantId: string
  readonly grantKind: GrantKind
  readonly filename: string
  readonly version: string
  readonly contentHash: string
  readonly category: FileCategory
  readonly categoryLabel: string
  readonly usage: 'style-reference-only'
  readonly canBeFact: false
  readonly adopted: boolean
  readonly untrustedContent: true
}

export interface UnavailableHistorySelection {
  readonly sourceId: string
  readonly code: string
  readonly message: string
}

export interface HistoryRefsResult {
  readonly ok: boolean
  readonly code: string
  readonly message: string
  readonly spaceId: string
  readonly projectId: string
  readonly permissionVersion: string | null
  readonly candidates: readonly HistoryCandidate[]
  readonly selected: readonly HistoryCandidate[]
  readonly unavailable: readonly UnavailableHistorySelection[]
  readonly historyUsed: boolean
  readonly historyAvailable: boolean
  readonly limits: readonly string[]
  readonly sideEffects: typeof ZERO_SIDE_EFFECTS
}

function historyFailure(code: string, message: string, spaceId: string, projectId: string): HistoryRefsResult {
  return {
    ok: false, code, message, spaceId, projectId, permissionVersion: null,
    candidates: [], selected: [], unavailable: [], historyUsed: false, historyAvailable: false,
    limits: SOURCE_LIMITS, sideEffects: ZERO_SIDE_EFFECTS,
  }
}

/**
 * Lists same-project, granted, currently confirmed index entries that may be
 * used only as style/tone references. Light classification excerpts are never
 * returned; content is fetched only later by recheckTurnSources on demand.
 */
export function selectHistoryRefs(options: SelectHistoryRefsOptions): HistoryRefsResult {
  try {
    if (!options || typeof options !== 'object') return historyFailure('TURN_INPUT_INVALID', '历史参考请求必须是对象', '', '')
    const { catalog } = options
    if (options.spaceId !== undefined && options.spaceId !== catalog.spaceId) {
      return historyFailure('SPACE_MISMATCH', '请求空间与当前业务库空间不一致', catalog.spaceId, options.projectId ?? '')
    }
    const spaceId = catalog.spaceId
    if (!nonEmptyText(options.projectId)) return historyFailure('PROJECT_ID_INVALID', '项目 ID 无效', spaceId, '')
    const projectId = options.projectId
    const rawCategories = options.categories ?? ['brand']
    if (!Array.isArray(rawCategories) || rawCategories.length === 0) {
      return historyFailure('INVALID_CATEGORY', '历史参考分类不能为空', spaceId, projectId)
    }
    const categories: FileCategory[] = []
    for (const raw of rawCategories) {
      const category = normalizeCategory(raw)
      if (category === null) return historyFailure('INVALID_CATEGORY', '历史参考分类无效', spaceId, projectId)
      if (!categories.includes(category)) categories.push(category)
    }
    const purpose = options.purpose ?? 'style-reference'
    if (!nonEmptyText(purpose, 120)) return historyFailure('PURPOSE_INVALID', '参考用途无效', spaceId, projectId)
    const limit = options.limit ?? 50
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return historyFailure('LIMIT_INVALID', '历史候选数量上限无效', spaceId, projectId)
    }
    if (options.selectedSourceIds !== undefined && !Array.isArray(options.selectedSourceIds)) {
      return historyFailure('SELECTION_INVALID', '历史参考选择格式无效', spaceId, projectId)
    }
    if (options.adoptions !== undefined && !Array.isArray(options.adoptions)) {
      return historyFailure('ADOPTION_INVALID', '历史采纳记录格式无效', spaceId, projectId)
    }
    const adoptedOnly = options.adoptedOnly === true
    const wantedProduct = options.productId ?? null
    const adoptions = options.adoptions ?? []

    const indexResult = queryConfirmedIndex({ catalog, projectId, isolation: options.isolation })
    if (!indexResult.ok) return historyFailure(indexResult.code, indexResult.message, spaceId, projectId)
    if (!indexResult.isolation.isolated) {
      return historyFailure('ISOLATION_UNVERIFIED', '无法确认高权限隔离，不能读取已确认索引', spaceId, projectId)
    }

    const isAdopted = (item: ConfirmedIndexItem): boolean => adoptions.some((record) => record
      && record.adopted === true
      && record.sourceId === item.sourceId
      && record.version === item.version
      && record.projectId === projectId
      && record.purpose === purpose
      && record.productId === wantedProduct
      && (record.spaceId === undefined || record.spaceId === spaceId))

    let candidates: HistoryCandidate[] = []
    for (const item of indexResult.items) {
      if (item.spaceId !== spaceId || item.projectId !== projectId) continue
      if (!categories.includes(item.category)) continue
      const adopted = isAdopted(item)
      if (adoptedOnly && !adopted) continue
      candidates.push({
        spaceId: item.spaceId,
        projectId: item.projectId,
        sourceId: item.sourceId,
        grantId: item.grantId,
        grantKind: item.grantKind,
        filename: item.filename,
        version: item.version,
        contentHash: item.contentHash,
        category: item.category,
        categoryLabel: item.categoryLabel,
        usage: 'style-reference-only',
        canBeFact: false,
        adopted,
        untrustedContent: true,
      })
    }
    candidates.sort((a, b) => a.filename.localeCompare(b.filename) || a.sourceId.localeCompare(b.sourceId))
    candidates = candidates.slice(0, limit)

    const selected: HistoryCandidate[] = []
    const unavailable: UnavailableHistorySelection[] = []
    const requested = options.selectedSourceIds ?? []
    const seen = new Set<string>()
    for (const sourceId of requested) {
      if (typeof sourceId !== 'string' || sourceId.trim() === '') {
        unavailable.push({ sourceId: String(sourceId), code: 'SELECTION_INVALID', message: '历史参考来源 ID 无效' })
        continue
      }
      if (seen.has(sourceId)) continue
      seen.add(sourceId)
      const found = candidates.find((candidate) => candidate.sourceId === sourceId)
      if (found) selected.push(found)
      else unavailable.push({
        sourceId,
        code: 'HISTORY_SOURCE_NOT_ELIGIBLE',
        message: '来源不在本项目当前获准、已确认且符合用途的历史候选中',
      })
    }
    const ok = unavailable.length === 0
    const historyUsed = selected.length > 0
    return {
      ok,
      code: ok ? 'HISTORY_REFS_READY' : 'HISTORY_SELECTION_INVALID',
      message: !ok
        ? '部分历史参考已失效或不可用，已从候选中排除'
        : historyUsed
          ? `已选择 ${selected.length} 份同项目历史参考（仅作风格/语气参考，不作事实来源）`
          : '未使用历史',
      spaceId,
      projectId,
      permissionVersion: indexResult.permissionVersion,
      candidates,
      selected,
      unavailable,
      historyUsed,
      historyAvailable: candidates.length > 0,
      limits: SOURCE_LIMITS,
      sideEffects: ZERO_SIDE_EFFECTS,
    }
  } catch (error) {
    return historyFailure('HISTORY_REFS_FAILED', error instanceof Error ? error.message : '历史参考解析失败', '', '')
  }
}
