/**
 * Unified studio context & permission receipt (v4.2 foundation).
 *
 * Every AI action launched from a page, the right-side conversation or a
 * delegated business run resolves to one serializable envelope before any
 * model request is sent. The envelope records only identifiers, versions and
 * counts — never document text — so the UI and run history can explain exactly
 * which preset, Skill, persona, product and material slice were authorized.
 *
 * This module is pure and dependency-free so both the browser bundle and Node
 * tests can use it. It does not grant permissions by itself: callers must
 * filter request fields/references with `studioReferencePolicy` before building
 * the receipt from the filtered values.
 */

export const STUDIO_CONTEXT_SCHEMA = 'no996.studio.context.v1' as const

export type StudioReferenceKind = 'persona' | 'product' | 'material'

export interface StudioContextReferenceFact {
  readonly kind: StudioReferenceKind
  readonly id: string
  readonly label: string
  readonly version?: string
  readonly contentHash?: string
  readonly sourceRel?: string
  /** True only when the reference actually carried non-empty text into this run. */
  readonly hasText: boolean
  /** A bounded excerpt was truncated before sending; surfaced so the user can narrow the selection. */
  readonly truncated?: boolean
}

export interface StudioContextReceiptInput {
  readonly spaceId?: string | null
  readonly projectId?: string | null
  readonly documentId?: string | null
  readonly pageId: string
  readonly actionId: string
  readonly actionLabel?: string
  readonly mode?: string
  readonly skillName: string
  readonly skillVersion: string
  readonly presetId: string
  readonly outputContract?: string
  /** Manifest reference kinds declared for this action. */
  readonly declaredReferences: readonly string[]
  /** Filtered fields that are actually present in the outgoing request. */
  readonly requestFields: Readonly<Record<string, string>>
  /** Only the references that survived policy filtering and are sent. */
  readonly sentReferences: readonly StudioContextReferenceFact[]
  /** References the caller attempted to attach but policy removed or dropped. */
  readonly rejectedReferences?: readonly { readonly kind: string; readonly id?: string; readonly label?: string; readonly reason: string }[]
  /** Explicit memory context identifiers actually attached to this request. Empty by default. */
  readonly memoryContextIds?: readonly string[]
}

export interface StudioContextReceiptEvidence {
  readonly kind: StudioReferenceKind
  readonly id: string
  readonly label: string
  readonly version?: string
  readonly contentHash?: string
  readonly sourceRel?: string
  readonly truncated?: boolean
}

export interface StudioContextReceipt {
  readonly schema: typeof STUDIO_CONTEXT_SCHEMA
  /** Stable business work identity: space : project : page : document. */
  readonly workId: string
  readonly scope: {
    readonly spaceId: string | null
    readonly projectId: string | null
    readonly projectState: 'bound' | 'unbound'
    readonly documentId: string | null
  }
  readonly action: {
    readonly pageId: string
    readonly actionId: string
    readonly label: string
    readonly mode: string
    readonly outputContract: string
  }
  readonly execution: {
    readonly presetId: string
    readonly skillName: string
    readonly skillVersion: string
  }
  readonly included: {
    readonly persona: StudioContextReceiptEvidence | null
    readonly product: StudioContextReceiptEvidence | null
    readonly materials: readonly StudioContextReceiptEvidence[]
  }
  readonly rejected: readonly { readonly kind: string; readonly id?: string; readonly label?: string; readonly reason: string }[]
  readonly memory: { readonly mode: 'off' | 'explicit'; readonly includedIds: readonly string[] }
  readonly knowledge: { readonly selected: number; readonly included: number }
  readonly fieldNames: readonly string[]
  /** Human-readable, bounded summary for page banners and run history. */
  readonly summary: string
}

function boundedLabel(label: string): string {
  const clean = label.replace(/\s+/g, ' ').trim()
  return clean.length > 24 ? `${clean.slice(0, 24)}…` : clean
}

function cleanId(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, 120) : null
}

/**
 * Effective reference policy for an action. The manifest allow-list is the
 * outer bound; this narrows known cases where a declared generic kind must not
 * leak into a specific action:
 * - persona:intro builds/edits a persona from the user's own words and
 *   explicitly chosen evidence; it never reads an existing persona (author
 *   voice) or a product profile as a style source.
 * - product-hub actions operate on factual product material and never adopt an
 *   author persona; its manifest already declares product + materials.
 */
export function studioReferencePolicy(
  actionId: string,
  declaredReferences: readonly string[],
): readonly StudioReferenceKind[] {
  const declared = new Set(declaredReferences)
  if (actionId === 'persona:intro') {
    return declared.has('materials') ? ['material'] : []
  }
  return (['persona', 'product', 'material'] as const).filter((kind) => {
    if (kind === 'material') return declared.has('materials')
    return declared.has(kind)
  })
}

/**
 * Fields that must not travel with a specific action even though the generic
 * domain declares them. persona:intro builds a persona from the user's own
 * words and selected evidence; a previously selected author voice or product
 * description must never leak in through form text fields either.
 */
export function studioFieldPolicy(actionId: string): readonly string[] {
  if (actionId === 'persona:intro') return ['personaText', 'productText']
  return []
}

export function buildStudioContextReceipt(input: StudioContextReceiptInput): StudioContextReceipt {
  const spaceId = cleanId(input.spaceId)
  const projectId = cleanId(input.projectId)
  const documentId = cleanId(input.documentId)
  const allowed = new Set<string>(studioReferencePolicy(input.actionId, input.declaredReferences))
  const rejected = [...(input.rejectedReferences ?? [])]
  const usable: StudioContextReferenceFact[] = []
  for (const fact of input.sentReferences) {
    if (!fact.hasText) {
      rejected.push({ kind: fact.kind, id: fact.id, label: boundedLabel(fact.label || fact.id), reason: '该引用没有可读取正文，未带入请求' })
      continue
    }
    if (!allowed.has(fact.kind)) {
      rejected.push({ kind: fact.kind, id: fact.id, label: boundedLabel(fact.label || fact.id), reason: '此动作不使用该类上下文' })
      continue
    }
    usable.push(fact)
  }
  const evidence = (fact: StudioContextReferenceFact): StudioContextReceiptEvidence => ({
    kind: fact.kind,
    id: fact.id,
    label: boundedLabel(fact.label || fact.id),
    ...(fact.version ? { version: fact.version } : {}),
    ...(fact.contentHash ? { contentHash: fact.contentHash } : {}),
    ...(fact.sourceRel ? { sourceRel: fact.sourceRel } : {}),
    ...(fact.truncated ? { truncated: true } : {}),
  })
  const persona = usable.find((item) => item.kind === 'persona')
  const product = usable.find((item) => item.kind === 'product')
  const materials = usable.filter((item) => item.kind === 'material')
  const memoryIds = (input.memoryContextIds ?? []).filter((id) => typeof id === 'string' && id.trim()).slice(0, 16)

  const workId = [
    spaceId ?? 'unscoped',
    projectId ?? 'unbound',
    input.pageId,
    documentId ?? 'draft',
  ].join(':')

  const parts: string[] = []
  if (persona) parts.push(`人设：${boundedLabel(persona.label)}${persona.version ? ` ${persona.version}` : ''}`)
  if (product) parts.push(`产品：${boundedLabel(product.label)}${product.version ? ` ${product.version}` : ''}`)
  if (materials.length) parts.push(`资料 ${materials.length} 份${materials.some((item) => item.truncated) ? '（有截断）' : ''}`)
  if (!persona && !product && !materials.length) parts.push('未附带作品引用')
  parts.push(memoryIds.length ? `记忆 ${memoryIds.length} 条` : '记忆关')
  if (projectId) parts.push(`项目 ${boundedLabel(projectId)}`)
  else parts.push('未绑定项目')

  return {
    schema: STUDIO_CONTEXT_SCHEMA,
    workId,
    scope: {
      spaceId,
      projectId,
      projectState: projectId ? 'bound' : 'unbound',
      documentId,
    },
    action: {
      pageId: input.pageId,
      actionId: input.actionId,
      label: input.actionLabel || input.actionId,
      mode: input.mode || 'generate',
      outputContract: input.outputContract || '',
    },
    execution: {
      presetId: input.presetId,
      skillName: input.skillName,
      skillVersion: input.skillVersion,
    },
    included: {
      persona: persona ? evidence(persona) : null,
      product: product ? evidence(product) : null,
      materials: materials.map(evidence),
    },
    rejected: rejected.slice(0, 12),
    memory: { mode: memoryIds.length ? 'explicit' : 'off', includedIds: memoryIds },
    knowledge: { selected: input.sentReferences.length, included: usable.length },
    fieldNames: Object.keys(input.requestFields).filter((key) => typeof input.requestFields[key] === 'string' && input.requestFields[key].trim() !== '').sort(),
    summary: parts.join(' · '),
  }
}

/** One-line accessible label for a rendered receipt. */
export function studioContextSummary(receipt: StudioContextReceipt | null | undefined): string {
  return receipt?.summary ?? ''
}
