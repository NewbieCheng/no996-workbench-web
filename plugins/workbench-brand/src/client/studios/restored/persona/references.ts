/**
 * Persona work references (context persona, product and selected materials).
 * Missing references stay visible as unavailable rows and are never silently
 * filtered: the page lets the user remove or reselect each one, and AI
 * execution fails closed while an unavailable reference is still selected.
 */
export type PersonaReferenceKind = 'persona' | 'product' | 'material'

export interface PersonaReferenceLike {
  readonly id: string
  readonly label: string
  readonly version?: string
}

export interface PersonaReferenceState {
  readonly personaRefId: string
  readonly productRefId: string
  readonly materialIds: readonly string[]
}

export interface PersonaReferenceSources {
  readonly personas?: readonly PersonaReferenceLike[]
  readonly products?: readonly PersonaReferenceLike[]
  readonly materials?: readonly PersonaReferenceLike[]
}

export interface PersonaReferenceRow {
  readonly kind: PersonaReferenceKind
  readonly id: string
  readonly label: string
  readonly version?: string
  readonly status: 'available' | 'unavailable'
  readonly reason?: string
}

export const PERSONA_REFERENCE_KIND_LABELS: Readonly<Record<PersonaReferenceKind, string>> = Object.freeze({
  persona: '人设',
  product: '产品',
  material: '资料',
})

export const PERSONA_REFERENCE_UNAVAILABLE_REASON = '在当前空间目录中不可用（已删除、无权限或空间已切换）'

function makeRow(
  kind: PersonaReferenceKind,
  id: string,
  refs: readonly PersonaReferenceLike[] | undefined,
): PersonaReferenceRow {
  const found = refs?.find((ref) => ref.id === id) ?? null
  if (!found) {
    return {
      kind,
      id,
      label: id,
      status: 'unavailable',
      reason: PERSONA_REFERENCE_UNAVAILABLE_REASON,
    }
  }
  return {
    kind,
    id,
    label: typeof found.label === 'string' && found.label.trim() ? found.label.trim() : id,
    ...(typeof found.version === 'string' && found.version ? { version: found.version } : {}),
    status: 'available',
  }
}

/** One row per selected reference, including ones missing from the context. */
export function personaReferenceRows(
  sources: PersonaReferenceSources,
  state: PersonaReferenceState,
): PersonaReferenceRow[] {
  const rows: PersonaReferenceRow[] = []
  if (state.personaRefId) rows.push(makeRow('persona', state.personaRefId, sources.personas))
  if (state.productRefId) rows.push(makeRow('product', state.productRefId, sources.products))
  const seen = new Set<string>()
  for (const id of state.materialIds) {
    if (!id || seen.has(id)) continue
    seen.add(id)
    rows.push(makeRow('material', id, sources.materials))
  }
  return rows
}

export function unavailablePersonaReferences(rows: readonly PersonaReferenceRow[]): PersonaReferenceRow[] {
  return rows.filter((row) => row.status === 'unavailable')
}

/** Empty when execution may proceed; otherwise a clear fail-closed message. */
export function blockingReferenceMessage(rows: readonly PersonaReferenceRow[]): string {
  const unavailable = unavailablePersonaReferences(rows)
  if (unavailable.length === 0) return ''
  const labels = unavailable
    .map((row) => `${PERSONA_REFERENCE_KIND_LABELS[row.kind]}「${row.label}」`)
    .join('、')
  return `引用的${labels}在当前空间已不可用；请先逐项移除或重选后再执行 AI（未发送请求，当前草稿保持不变）。`
}

function cleanId(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().slice(0, 160) : ''
}

export function removePersonaReference(
  state: PersonaReferenceState,
  kind: PersonaReferenceKind,
  id: string,
): PersonaReferenceState {
  const target = cleanId(id)
  if (!target) return state
  if (kind === 'persona') {
    return state.personaRefId === target ? { ...state, personaRefId: '' } : state
  }
  if (kind === 'product') {
    return state.productRefId === target ? { ...state, productRefId: '' } : state
  }
  return state.materialIds.includes(target)
    ? { ...state, materialIds: state.materialIds.filter((item) => item !== target) }
    : state
}

export function setPersonaReference(
  state: PersonaReferenceState,
  kind: PersonaReferenceKind,
  rawId: string,
): PersonaReferenceState {
  const id = cleanId(rawId)
  if (!id) return state
  if (kind === 'persona') return { ...state, personaRefId: id }
  if (kind === 'product') return { ...state, productRefId: id }
  if (state.materialIds.includes(id) || state.materialIds.length >= 50) return state
  return { ...state, materialIds: [...state.materialIds, id] }
}
