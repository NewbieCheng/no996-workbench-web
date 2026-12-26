/** P2-07 product sources: semantic knowledge -> insights -> points, verified against the 05 confirmed index. */
import type { WorkbenchCatalog } from './catalog.ts'
import { resolveIsolation } from './grants-model.ts'
import { queryConfirmedIndex, recheckGrantAndVersion, type ConfirmedIndexItem, type GrantKind, type IsolationAssessment, type IsolationInput } from './grants.ts'
import { PRODUCT_ARTIFACT_KEYS, PRODUCT_ARTIFACT_TITLES, SOURCE_LIMITS, ZERO_SIDE_EFFECTS, cleanExcerpt, nonEmptyText, type ProductArtifactKey } from './turn-scope-model.ts'

interface ProjectRow {
  project_id: string
  space_id: string
  status: string
}

export interface ProductArtifactSourceRef {
  readonly sourceId: string
  readonly version: string
  readonly contentHash: string
  readonly grantVersion: number
}

export interface ProductArchiveReceipt {
  readonly verified: boolean
  readonly libraryId: string
  readonly rel: string
  readonly revision: number
  /** Hash of the archived artifact content, compared with record.contentHash. */
  readonly hash: string
}

export interface ProductArtifactRecord {
  /** Semantic artifact key; array order and any display title are ignored. */
  readonly key: ProductArtifactKey
  readonly productId: string
  readonly spaceId: string
  readonly projectId: string
  readonly produced: boolean
  readonly confirmed: boolean
  readonly stale?: boolean
  readonly version?: string | null
  readonly contentHash?: string | null
  readonly content?: string | null
  readonly confirmedAt?: string | null
  readonly upstream?: { readonly knowledge?: string | null; readonly insights?: string | null } | null
  readonly source?: ProductArtifactSourceRef | null
  readonly archive?: { readonly claimed?: boolean; readonly receipt?: ProductArchiveReceipt | null } | null
}

export interface ProductRecord {
  readonly productId: string
  readonly spaceId: string
  readonly projectId: string
  readonly name: string
  readonly status?: string
  readonly version?: string | null
}

export interface ProductIndexSnapshot {
  readonly spaceId: string
  readonly projectId: string
  readonly products: readonly ProductRecord[]
  readonly artifacts: readonly ProductArtifactRecord[]
}

export interface ResolveProductSourcesOptions {
  readonly catalog: WorkbenchCatalog
  readonly spaceId?: string
  readonly projectId: string
  readonly productId: string
  readonly index: ProductIndexSnapshot
  readonly isolation?: IsolationInput | IsolationAssessment
  readonly includeExcerpt?: boolean
  readonly maxExcerptChars?: number
}

export interface ResolvedProductArtifact {
  readonly key: ProductArtifactKey
  readonly title: string
  readonly status: 'accepted' | 'blocked'
  readonly code: string | null
  readonly message: string | null
  readonly productId: string | null
  readonly version: string | null
  readonly confirmedAt: string | null
  readonly upstream: { readonly knowledge: string | null; readonly insights: string | null }
  readonly source: {
    readonly sourceId: string
    readonly grantId: string
    readonly grantKind: GrantKind
    readonly grantVersion: number
    readonly filename: string
    readonly version: string
    readonly contentHash: string
  } | null
  readonly archive: {
    readonly claimed: boolean
    readonly verified: boolean
    readonly libraryId: string | null
    readonly revision: number | null
  }
  readonly excerpt: string | null
  readonly excerptTruncated: boolean
  readonly untrustedContent: true
}

export interface MissingProductArtifact {
  readonly key: ProductArtifactKey
  readonly title: string
  readonly code: string
  readonly message: string
}

export interface ResolvedProductSources {
  readonly ok: boolean
  readonly allowed: boolean
  readonly code: string
  readonly message: string
  readonly spaceId: string
  readonly projectId: string
  readonly product: { readonly productId: string; readonly name: string; readonly version: string | null } | null
  /** Always three entries in semantic order knowledge -> insights -> points. */
  readonly artifacts: readonly ResolvedProductArtifact[]
  readonly sources: readonly ResolvedProductArtifact[]
  readonly missing: readonly MissingProductArtifact[]
  readonly permissionVersion: string | null
  readonly isolation: IsolationAssessment | null
  readonly stop: 'none' | '补齐或重选'
  readonly limits: readonly string[]
  readonly sideEffects: typeof ZERO_SIDE_EFFECTS
}

function productSourcesFailure(
  code: string,
  message: string,
  options: { readonly spaceId?: string; readonly projectId?: string; readonly isolation?: IsolationAssessment | null; readonly permissionVersion?: string | null; readonly artifacts?: readonly ResolvedProductArtifact[]; readonly missing?: readonly MissingProductArtifact[] } = {},
): ResolvedProductSources {
  return {
    ok: false,
    allowed: false,
    code,
    message,
    spaceId: options.spaceId ?? '',
    projectId: options.projectId ?? '',
    product: null,
    artifacts: options.artifacts ?? [],
    sources: [],
    missing: options.missing ?? [],
    permissionVersion: options.permissionVersion ?? null,
    isolation: options.isolation ?? null,
    stop: '补齐或重选',
    limits: SOURCE_LIMITS,
    sideEffects: ZERO_SIDE_EFFECTS,
  }
}

function blockedArtifact(
  key: ProductArtifactKey,
  code: string,
  message: string,
  record: ProductArtifactRecord | null,
): ResolvedProductArtifact {
  return {
    key,
    title: PRODUCT_ARTIFACT_TITLES[key],
    status: 'blocked',
    code,
    message,
    productId: record?.productId ?? null,
    version: typeof record?.version === 'string' ? record.version : null,
    confirmedAt: typeof record?.confirmedAt === 'string' ? record.confirmedAt : null,
    upstream: {
      knowledge: typeof record?.upstream?.knowledge === 'string' ? record.upstream.knowledge : null,
      insights: typeof record?.upstream?.insights === 'string' ? record.upstream.insights : null,
    },
    source: null,
    archive: {
      claimed: record?.archive?.claimed === true,
      verified: false,
      libraryId: typeof record?.archive?.receipt?.libraryId === 'string' ? record.archive.receipt.libraryId : null,
      revision: typeof record?.archive?.receipt?.revision === 'number' ? record.archive.receipt.revision : null,
    },
    excerpt: null,
    excerptTruncated: false,
    untrustedContent: true,
  }
}

/**
 * Resolves the three product artifacts by semantic key and cross-checks each one
 * against the 05 confirmed index, live file hash, active grant version, upstream
 * versions and (only when claimed) the archive receipt.
 */
export function resolveProductSources(options: ResolveProductSourcesOptions): ResolvedProductSources {
  try {
    if (!options || typeof options !== 'object') return productSourcesFailure('TURN_INPUT_INVALID', '产品来源请求必须是对象')
    const { catalog } = options
    if (options.spaceId !== undefined && options.spaceId !== catalog.spaceId) {
      return productSourcesFailure('SPACE_MISMATCH', '请求空间与当前业务库空间不一致')
    }
    const spaceId = catalog.spaceId
    if (!nonEmptyText(options.projectId)) return productSourcesFailure('PROJECT_ID_INVALID', '项目 ID 无效', { spaceId })
    if (!nonEmptyText(options.productId)) return productSourcesFailure('PRODUCT_ID_INVALID', '产品 ID 无效', { spaceId })
    const { projectId, productId } = options
    const index = options.index
    if (!index || typeof index !== 'object' || !Array.isArray(index.products) || !Array.isArray(index.artifacts)) {
      return productSourcesFailure('PRODUCT_INDEX_INVALID', '产品索引快照格式无效', { spaceId, projectId })
    }
    if (index.spaceId !== spaceId || index.projectId !== projectId) {
      return productSourcesFailure('INDEX_SCOPE_MISMATCH', '产品索引快照不属于当前空间或项目', { spaceId, projectId })
    }
    const project = catalog.get<ProjectRow>(
      'SELECT * FROM projects WHERE project_id = ? AND space_id = ?', projectId, spaceId,
    )
    if (!project) return productSourcesFailure('PROJECT_NOT_FOUND', '当前空间没有该项目', { spaceId, projectId })
    if (project.status !== 'active') return productSourcesFailure('PROJECT_INACTIVE', '项目当前不可用', { spaceId, projectId })

    const product = index.products.find((item) => item?.productId === productId)
    if (!product) return productSourcesFailure('PRODUCT_NOT_FOUND', '当前项目没有该产品 ID，不能按名称或文件夹猜测', { spaceId, projectId })
    if (product.spaceId !== spaceId || product.projectId !== projectId) {
      return productSourcesFailure('PRODUCT_OWNERSHIP_MISMATCH', '产品不属于当前空间或项目', { spaceId, projectId })
    }
    if (product.status !== undefined && product.status !== 'active') {
      return productSourcesFailure('PRODUCT_INACTIVE', '产品当前不是可用状态', { spaceId, projectId })
    }

    const maxExcerpt = options.maxExcerptChars ?? 160
    if (!Number.isInteger(maxExcerpt) || maxExcerpt < 1 || maxExcerpt > 2000) {
      return productSourcesFailure('EXCERPT_LIMIT_INVALID', '摘录上限无效', { spaceId, projectId })
    }
    const isolation = resolveIsolation(options.isolation)
    const indexResult = queryConfirmedIndex({ catalog, projectId, isolation })
    if (!indexResult.ok) {
      return productSourcesFailure(indexResult.code, indexResult.message, { spaceId, projectId, isolation: indexResult.isolation })
    }
    if (!indexResult.isolation.isolated) {
      return productSourcesFailure('ISOLATION_UNVERIFIED', '无法确认高权限隔离，不能读取已确认索引', { spaceId, projectId, isolation: indexResult.isolation })
    }
    const items = indexResult.items
    const acceptedVersions: Partial<Record<ProductArtifactKey, string>> = {}
    const artifacts: ResolvedProductArtifact[] = []
    const sources: ResolvedProductArtifact[] = []
    const missing: MissingProductArtifact[] = []

    for (const key of PRODUCT_ARTIFACT_KEYS) {
      const matches = index.artifacts.filter((item) => item?.key === key)
      if (matches.length === 0) {
        const view = blockedArtifact(key, 'ARTIFACT_MISSING', `缺少《${PRODUCT_ARTIFACT_TITLES[key]}》`, null)
        artifacts.push(view)
        missing.push({ key, title: view.title, code: 'ARTIFACT_MISSING', message: `缺少《${view.title}》` })
        continue
      }
      if (matches.length > 1) {
        const view = blockedArtifact(key, 'ARTIFACT_DUPLICATE', `《${PRODUCT_ARTIFACT_TITLES[key]}》存在多个候选，无法唯一核证`, matches[0])
        artifacts.push(view)
        missing.push({ key, title: view.title, code: 'ARTIFACT_DUPLICATE', message: view.message ?? '产品档案不唯一' })
        continue
      }
      const record = matches[0]
      const failure: { current: { code: string; message: string } | null } = { current: null }
      const block = (code: string, message: string): void => { if (failure.current === null) failure.current = { code, message } }

      if (record.productId !== productId || record.spaceId !== spaceId || record.projectId !== projectId) {
        block('ARTIFACT_OWNERSHIP_MISMATCH', '档案不属于所选产品、项目或空间')
      }
      const version = typeof record.version === 'string' && record.version.trim() !== '' ? record.version : null
      if (record.produced !== true || version === null) block('ARTIFACT_NOT_PRODUCED', '档案尚未产出')
      if (record.stale === true) block('ARTIFACT_STALE', '档案上游已更新，需要重新确认')
      else if (record.confirmed !== true) block('ARTIFACT_NOT_CONFIRMED', '档案内容尚未确认；分类确认不等于内容确认')

      if (key === 'insights') {
        if (acceptedVersions.knowledge === undefined) block('UPSTREAM_NOT_CONFIRMED', '上游《产品知识母文档》尚未通过核验')
        else if (record.upstream?.knowledge !== acceptedVersions.knowledge) block('UPSTREAM_VERSION_MISMATCH', '洞察所依据的母文档版本与当前确认版本不一致')
      } else if (key === 'points') {
        if (acceptedVersions.knowledge === undefined || acceptedVersions.insights === undefined) {
          block('UPSTREAM_NOT_CONFIRMED', '前两档产品档案尚未通过核验')
        } else if (record.upstream?.knowledge !== acceptedVersions.knowledge || record.upstream?.insights !== acceptedVersions.insights) {
          block('UPSTREAM_VERSION_MISMATCH', '核心卖点所依据的上游版本与当前确认版本不一致')
        }
      }

      const sourceRef = record.source
      let checkedItem: ConfirmedIndexItem | undefined
      if (!sourceRef || !nonEmptyText(sourceRef.sourceId) || !nonEmptyText(sourceRef.version)
        || !nonEmptyText(sourceRef.contentHash) || !Number.isInteger(sourceRef.grantVersion) || sourceRef.grantVersion < 1) {
        block('SOURCE_MISSING', '档案缺少指向已确认来源的版本引用')
      } else {
        checkedItem = items.find((item) => item.sourceId === sourceRef.sourceId && item.spaceId === spaceId && item.projectId === projectId)
        if (!checkedItem) {
          block('SOURCE_NOT_CONFIRMED', '来源不在本项目已确认且当前有权的索引中')
        } else {
          if (checkedItem.version !== sourceRef.version || checkedItem.contentHash !== sourceRef.contentHash) {
            block('SOURCE_VERSION_MISMATCH', '来源版本或内容哈希与已确认索引不一致')
          }
          const checked = recheckGrantAndVersion({ catalog, projectId, sourceId: sourceRef.sourceId, isolation: indexResult.isolation })
          if (!checked.ok) block(checked.code, checked.message)
          else {
            if (checked.grant.grantVersion !== sourceRef.grantVersion) block('GRANT_VERSION_CHANGED', '来源授权版本已变化，需要重新确认')
            if (checked.version !== sourceRef.version || checked.contentHash !== sourceRef.contentHash) {
              block('SOURCE_VERSION_MISMATCH', '来源原件内容已变化，旧确认失效')
            }
          }
        }
      }

      const archiveClaimed = record.archive?.claimed === true
      const receipt = record.archive?.receipt ?? null
      let archiveVerified = false
      if (archiveClaimed) {
        if (!receipt || receipt.verified !== true || !nonEmptyText(receipt.libraryId) || !nonEmptyText(receipt.rel)
          || !Number.isInteger(receipt.revision) || receipt.revision < 1
          || typeof record.contentHash !== 'string' || record.contentHash.trim() === ''
          || receipt.hash !== record.contentHash) {
          block('ARCHIVE_RECEIPT_INVALID', '声称已入库但归档回执缺失、未核验或与档案内容不一致')
        } else {
          archiveVerified = true
        }
      }

      if (failure.current !== null) {
        const view = blockedArtifact(key, failure.current.code, failure.current.message, record)
        artifacts.push(view)
        missing.push({ key, title: view.title, code: failure.current.code, message: failure.current.message })
        continue
      }

      let excerpt: string | null = null
      let excerptTruncated = false
      if (options.includeExcerpt === true && typeof record.content === 'string' && record.content.length > 0) {
        const clipped = cleanExcerpt(record.content, maxExcerpt)
        excerpt = clipped.excerpt
        excerptTruncated = clipped.truncated
      }
      const view: ResolvedProductArtifact = {
        key,
        title: PRODUCT_ARTIFACT_TITLES[key],
        status: 'accepted',
        code: null,
        message: null,
        productId: record.productId,
        version,
        confirmedAt: typeof record.confirmedAt === 'string' ? record.confirmedAt : null,
        upstream: {
          knowledge: typeof record.upstream?.knowledge === 'string' ? record.upstream.knowledge : null,
          insights: typeof record.upstream?.insights === 'string' ? record.upstream.insights : null,
        },
        source: checkedItem === undefined || sourceRef === undefined || sourceRef === null ? null : {
          sourceId: checkedItem.sourceId,
          grantId: checkedItem.grantId,
          grantKind: checkedItem.grantKind,
          grantVersion: sourceRef.grantVersion,
          filename: checkedItem.filename,
          version: checkedItem.version,
          contentHash: checkedItem.contentHash,
        },
        archive: {
          claimed: archiveClaimed,
          verified: archiveVerified,
          libraryId: archiveVerified ? receipt?.libraryId ?? null : null,
          revision: archiveVerified ? receipt?.revision ?? null : null,
        },
        excerpt,
        excerptTruncated,
        untrustedContent: true,
      }
      acceptedVersions[key] = version as string
      artifacts.push(view)
      sources.push(view)
    }

    const ok = sources.length === PRODUCT_ARTIFACT_KEYS.length && missing.length === 0
    return {
      ok,
      allowed: ok,
      code: ok ? 'PRODUCT_SOURCES_READY' : 'PRODUCT_SOURCES_INCOMPLETE',
      message: ok
        ? '三份已确认产品资料均已核验，可作为本轮事实来源'
        : `产品资料未通过核验：${missing.map((item) => `《${item.title}》${item.code}`).join('、')}；停在补齐或重选，不用历史广告补事实`,
      spaceId,
      projectId,
      product: { productId: product.productId, name: product.name, version: product.version ?? null },
      artifacts,
      sources,
      missing,
      permissionVersion: indexResult.permissionVersion,
      isolation: indexResult.isolation,
      stop: ok ? 'none' : '补齐或重选',
      limits: SOURCE_LIMITS,
      sideEffects: ZERO_SIDE_EFFECTS,
    }
  } catch (error) {
    return productSourcesFailure('PRODUCT_SOURCES_FAILED', error instanceof Error ? error.message : '产品来源解析失败')
  }
}
