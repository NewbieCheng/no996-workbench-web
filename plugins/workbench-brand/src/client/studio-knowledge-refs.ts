/**
 * Explicit, user-selected knowledge-document references for creative studios.
 *
 * No library is auto-loaded into prompts here. A caller first asks for the
 * bounded document list (`listKnowledgeDocuments`, reading only Host meta/tree),
 * then calls `loadKnowledgeReferences` with the selected rels and categories.
 * Only those selected documents are read through `StudioKnowledgeClient`,
 * verified against their returned hash/content/libraryId where available, and
 * turned into bounded `StudioReference`s carrying source text.
 */
import type { StudioKnowledgeClient } from './studio-knowledge.ts'
import type { StudioExecutionInput, StudioReference } from './studios/types.ts'

export type KnowledgeReferenceCategory = 'persona' | 'product' | 'material'

export const KNOWLEDGE_REFERENCE_CATEGORY_LABELS: Readonly<Record<KnowledgeReferenceCategory, string>> = {
  persona: '人设档案',
  product: '产品资料',
  material: '素材文档',
}

export const KNOWLEDGE_REFERENCE_CATEGORIES: readonly {
  readonly key: KnowledgeReferenceCategory
  readonly label: string
}[] = [
  { key: 'persona', label: KNOWLEDGE_REFERENCE_CATEGORY_LABELS.persona },
  { key: 'product', label: KNOWLEDGE_REFERENCE_CATEGORY_LABELS.product },
  { key: 'material', label: KNOWLEDGE_REFERENCE_CATEGORY_LABELS.material },
]

/** Maximum characters of document content carried into a studio prompt. */
export const MAX_KNOWLEDGE_REFERENCE_CHARS = 6000
/** Documents larger than this are rejected rather than silently truncated. */
export const MAX_KNOWLEDGE_DOCUMENT_CHARS = 200_000
/** Byte-size ceiling for a selected document's Host read response metadata. */
export const MAX_KNOWLEDGE_DOCUMENT_BYTES = 512 * 1024
/** Selected documents per explicit load action. */
export const MAX_KNOWLEDGE_REFERENCES = 12
/** Flat picker entries returned by one explicit list call. */
export const MAX_KNOWLEDGE_DOCUMENT_OPTIONS = 80
/** Explicit marker appended when a document is truncated to the prompt bound. */
export const KNOWLEDGE_REFERENCE_TRUNCATION_MARKER = '\n…（资料已截断）'

export class StudioKnowledgeRefsError extends Error {
  code: string
  rel?: string

  constructor(message: string, code: string, rel?: string) {
    super(message)
    this.name = 'StudioKnowledgeRefsError'
    this.code = code
    if (rel !== undefined) this.rel = rel
  }
}

export interface KnowledgeDocumentOption {
  readonly rel: string
  readonly name: string
  /** Parent directory path inside the library (empty for library-root files). */
  readonly path: string
  readonly suggestedCategory: KnowledgeReferenceCategory
}

export interface KnowledgeReferenceSelection {
  readonly rel: string
  readonly category?: KnowledgeReferenceCategory
}

export type KnowledgeReferenceSelections =
  | readonly KnowledgeReferenceSelection[]
  | Readonly<Record<string, KnowledgeReferenceCategory | undefined>>

export interface KnowledgeReferenceBuckets {
  readonly products: StudioReference[]
  readonly personas: StudioReference[]
  readonly materials: StudioReference[]
}

export interface VerifiedKnowledgeReferenceInput {
  readonly rel: string
  readonly content: string
  readonly hash: string
  readonly name?: string
}

export function isKnowledgeReferenceCategory(value: unknown): value is KnowledgeReferenceCategory {
  return value === 'persona' || value === 'product' || value === 'material'
}

/** Path-based suggestion only; callers remain free to choose any category. */
export function suggestKnowledgeReferenceCategory(rel: string): KnowledgeReferenceCategory {
  const normalized = String(rel ?? '').replace(/\\/g, '/').replace(/^\/+/, '')
  if (normalized.startsWith('01-关于我/')) return 'persona'
  if (normalized.startsWith('04-业务项目/') || normalized.startsWith('02-用户与客户/')) return 'product'
  return 'material'
}

export function knowledgeDocumentName(rel: string): string {
  const normalized = String(rel ?? '').replace(/\\/g, '/').replace(/\/+$/, '')
  const slash = normalized.lastIndexOf('/')
  return slash >= 0 ? normalized.slice(slash + 1) : normalized
}

function normalizeKnowledgeReferenceText(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

/**
 * Normalize line endings/control characters and bound carried text. Content is
 * never expanded beyond `maxChars`; truncation is marked explicitly.
 */
export function boundKnowledgeReferenceContent(
  raw: string,
  maxChars: number = MAX_KNOWLEDGE_REFERENCE_CHARS,
): { readonly content: string; readonly truncated: boolean; readonly originalChars: number } {
  const normalized = typeof raw === 'string' ? normalizeKnowledgeReferenceText(raw) : ''
  const originalChars = normalized.length
  const limit = typeof maxChars === 'number' && Number.isFinite(maxChars) ? Math.max(0, Math.floor(maxChars)) : MAX_KNOWLEDGE_REFERENCE_CHARS
  if (limit === 0) return { content: '', truncated: originalChars > 0, originalChars }
  if (originalChars <= limit) return { content: normalized, truncated: false, originalChars }
  if (limit <= KNOWLEDGE_REFERENCE_TRUNCATION_MARKER.length) {
    return { content: normalized.slice(0, limit), truncated: true, originalChars }
  }
  let cut = normalized.slice(0, limit - KNOWLEDGE_REFERENCE_TRUNCATION_MARKER.length).replace(/\s+$/, '')
  if (cut.length > 0) {
    const last = cut.charCodeAt(cut.length - 1)
    if (last >= 0xd800 && last <= 0xdbff) cut = cut.slice(0, -1)
  }
  return {
    content: `${cut}${KNOWLEDGE_REFERENCE_TRUNCATION_MARKER}`,
    truncated: true,
    originalChars,
  }
}

/**
 * Turn an already-verified document (content + hash) into the bounded
 * `StudioReference` shape used by studio pages. No network or state access.
 */
export function createKnowledgeReference(input: VerifiedKnowledgeReferenceInput): StudioReference {
  const rel = typeof input?.rel === 'string' ? input.rel.trim().replace(/\\/g, '/') : ''
  if (!rel) throw new StudioKnowledgeRefsError('知识库文档路径无效，未载入。', 'INVALID_SELECTION')
  const hash = typeof input.hash === 'string' ? input.hash.trim().toLowerCase() : ''
  if (!hash) throw new StudioKnowledgeRefsError(`「${rel}」缺少有效的内容哈希，未载入。`, 'INVALID_DOCUMENT', rel)
  const bounded = boundKnowledgeReferenceContent(typeof input.content === 'string' ? input.content : '')
  if (!bounded.content) {
    throw new StudioKnowledgeRefsError(`「${rel}」内容为空，未载入。`, 'EMPTY_DOCUMENT', rel)
  }
  const name = typeof input.name === 'string' && input.name.trim() ? input.name.trim() : knowledgeDocumentName(rel)
  const version = hash.slice(0, 8)
  const hashLabel = hash.length > 12 ? hash.slice(0, 12) : hash
  const hintParts = [`知识库：${rel}`, `哈希 ${hashLabel}`]
  if (bounded.truncated) hintParts.push(`已截断（原文 ${bounded.originalChars} 字）`)
  return {
    id: `knowledge:${rel}`,
    label: name,
    version,
    hint: hintParts.join(' · '),
    content: bounded.content,
    contentHash: hash,
    sourceRel: rel,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function errorText(error: unknown, fallback: string): string {
  if (error instanceof Error && typeof error.message === 'string' && error.message.trim()) {
    return error.message.trim().slice(0, 300)
  }
  return fallback
}

async function computeSha256Hex(text: string): Promise<string | null> {
  try {
    const globals = globalThis as unknown as {
      crypto?: { subtle?: { digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer> } }
      TextEncoder?: new () => { encode(input: string): Uint8Array }
    }
    const subtle = globals.crypto?.subtle
    const Encoder = globals.TextEncoder
    if (!subtle || typeof Encoder !== 'function') return null
    const bytes = new Encoder().encode(text)
    const digest = await subtle.digest('SHA-256', bytes)
    const view = new Uint8Array(digest)
    let hex = ''
    for (let i = 0; i < view.length; i += 1) hex += view[i].toString(16).padStart(2, '0')
    return hex
  } catch {
    return null
  }
}

function isSelectableDocumentNode(node: Record<string, unknown>, rel: string): boolean {
  if (node.kind === 'document') return true
  if (typeof node.kind === 'string' && node.kind !== 'document') return false
  if (node.binary === true) return false
  return /\.(?:md|markdown|txt|json|jsonl|ya?ml|csv)$/i.test(rel)
}

/**
 * Explicitly read a bounded, flat document index. Only `meta()` and `tree()`
 * are called; document contents are never read here and `projects()` is not
 * needed for the flat picker list.
 */
export async function listKnowledgeDocuments(client: StudioKnowledgeClient): Promise<KnowledgeDocumentOption[]> {
  if (!client || typeof client.meta !== 'function' || typeof client.tree !== 'function') {
    throw new StudioKnowledgeRefsError('知识库客户端不可用，无法读取资料目录。', 'KNOWLEDGE_UNAVAILABLE')
  }
  let meta: unknown
  try {
    meta = await client.meta()
  } catch (error) {
    throw new StudioKnowledgeRefsError(`读取知识库状态失败：${errorText(error, '请稍后重试')}`, 'LIST_FAILED')
  }
  if (isRecord(meta)) {
    if (meta.configured === false || meta.missingRoot === true) {
      throw new StudioKnowledgeRefsError('知识库尚未连接或目录不可用，无法读取资料目录。', 'KNOWLEDGE_UNAVAILABLE')
    }
    if (meta.initialized === false) {
      throw new StudioKnowledgeRefsError('知识库尚未初始化，请先在知识库面板完成初始化。', 'KNOWLEDGE_NOT_INITIALIZED')
    }
  }
  let tree: unknown
  try {
    tree = await client.tree()
  } catch (error) {
    throw new StudioKnowledgeRefsError(`读取知识库目录失败：${errorText(error, '请稍后重试')}`, 'LIST_FAILED')
  }
  const entries: KnowledgeDocumentOption[] = []
  const seen = new Set<string>()
  const children = isRecord(tree) && Array.isArray(tree.children) ? tree.children : []
  const visit = (nodes: readonly unknown[], depth: number): void => {
    if (depth > 16 || entries.length >= MAX_KNOWLEDGE_DOCUMENT_OPTIONS) return
    for (const node of nodes) {
      if (entries.length >= MAX_KNOWLEDGE_DOCUMENT_OPTIONS) break
      if (!isRecord(node)) continue
      if (node.type === 'dir') {
        if (Array.isArray(node.children)) visit(node.children, depth + 1)
        continue
      }
      if (node.type !== 'file') continue
      const rel = typeof node.rel === 'string' ? node.rel.trim().replace(/\\/g, '/') : ''
      if (!rel || seen.has(rel)) continue
      if (!isSelectableDocumentNode(node, rel)) continue
      seen.add(rel)
      const path = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : ''
      const name = typeof node.name === 'string' && node.name.trim() ? node.name.trim() : knowledgeDocumentName(rel)
      entries.push({
        rel,
        name,
        path,
        suggestedCategory: suggestKnowledgeReferenceCategory(rel),
      })
    }
  }
  visit(children, 0)
  return entries
}

function normalizeSelections(selections: KnowledgeReferenceSelections): Array<{ rel: string; category: KnowledgeReferenceCategory }> {
  const raw: Array<{ rel: unknown; category: unknown }> = []
  if (Array.isArray(selections)) {
    for (const item of selections) {
      if (!isRecord(item)) throw new StudioKnowledgeRefsError('所选资料参数无效。', 'INVALID_SELECTION')
      raw.push({ rel: item.rel, category: item.category })
    }
  } else if (isRecord(selections)) {
    for (const [rel, category] of Object.entries(selections)) raw.push({ rel, category })
  } else {
    throw new StudioKnowledgeRefsError('所选资料参数无效。', 'INVALID_SELECTION')
  }
  const normalized: Array<{ rel: string; category: KnowledgeReferenceCategory }> = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item.rel !== 'string') throw new StudioKnowledgeRefsError('所选资料路径无效。', 'INVALID_SELECTION')
    const rel = item.rel.trim().replace(/\\/g, '/')
    if (!rel) throw new StudioKnowledgeRefsError('所选资料路径不能为空。', 'INVALID_SELECTION')
    if (seen.has(rel)) continue
    let category: KnowledgeReferenceCategory
    if (item.category === undefined) {
      category = suggestKnowledgeReferenceCategory(rel)
    } else if (isKnowledgeReferenceCategory(item.category)) {
      category = item.category
    } else {
      throw new StudioKnowledgeRefsError(`「${rel}」的资料分类无效。`, 'INVALID_CATEGORY', rel)
    }
    seen.add(rel)
    normalized.push({ rel, category })
  }
  if (normalized.length > MAX_KNOWLEDGE_REFERENCES) {
    throw new StudioKnowledgeRefsError(
      `一次最多载入 ${MAX_KNOWLEDGE_REFERENCES} 篇资料，请减少选择后重试。`,
      'TOO_MANY_SELECTIONS',
    )
  }
  return normalized
}

/**
 * Read and verify exactly the selected documents, then return bounded
 * `StudioReference` objects. An empty selection performs no Host call at all.
 */
export async function loadKnowledgeReferences(
  client: StudioKnowledgeClient,
  selections: KnowledgeReferenceSelections,
): Promise<StudioReference[]> {
  const normalized = normalizeSelections(selections)
  if (normalized.length === 0) return []
  if (!client || typeof client.readDocument !== 'function') {
    throw new StudioKnowledgeRefsError('知识库客户端不可用，无法读取所选资料。', 'KNOWLEDGE_UNAVAILABLE')
  }

  // libraryId is a consistency guard "where available": older Hosts/stubs may
  // omit it from readDocument, and meta failure should not mask read errors.
  let expectedLibraryId: string | null = null
  if (typeof client.meta === 'function') {
    try {
      const meta = await client.meta()
      if (isRecord(meta) && typeof meta.libraryId === 'string' && meta.libraryId.length > 0) {
        expectedLibraryId = meta.libraryId
      }
    } catch {
      expectedLibraryId = null
    }
  }

  const references: StudioReference[] = []
  let batchLibraryId: string | null = null

  for (const selection of normalized) {
    const rel = selection.rel
    let read: unknown
    try {
      read = await client.readDocument(rel)
    } catch (error) {
      throw new StudioKnowledgeRefsError(`读取「${rel}」失败：${errorText(error, '请稍后重试')}`, 'READ_FAILED', rel)
    }
    if (!isRecord(read)) {
      throw new StudioKnowledgeRefsError(`「${rel}」返回的文档内容无效，未载入。`, 'INVALID_DOCUMENT', rel)
    }
    if (read.binary === true) {
      throw new StudioKnowledgeRefsError(`「${rel}」是二进制资料，不能作为文本引用载入。`, 'BINARY_DOCUMENT', rel)
    }
    if (read.tooLarge === true) {
      throw new StudioKnowledgeRefsError(`「${rel}」超过知识库文本读取上限，未载入。`, 'DOCUMENT_TOO_LARGE', rel)
    }
    if (read.rel !== rel) {
      throw new StudioKnowledgeRefsError(`返回的文档路径与所选路径不一致（${rel}），已拒绝载入。`, 'REL_MISMATCH', rel)
    }
    if (typeof read.content !== 'string') {
      throw new StudioKnowledgeRefsError(`「${rel}」没有可引用的文本正文，未载入。`, 'INVALID_DOCUMENT', rel)
    }
    const rawContent = read.content
    const declaredSize = typeof read.size === 'number' && Number.isFinite(read.size) ? read.size : null
    if (declaredSize !== null && declaredSize > MAX_KNOWLEDGE_DOCUMENT_BYTES) {
      throw new StudioKnowledgeRefsError(`「${rel}」文件超过引用体积上限，未载入。`, 'DOCUMENT_TOO_LARGE', rel)
    }
    if (rawContent.length > MAX_KNOWLEDGE_DOCUMENT_CHARS) {
      throw new StudioKnowledgeRefsError(`「${rel}」文档过长，超过引用安全上限，未载入。`, 'DOCUMENT_TOO_LARGE', rel)
    }
    if (normalizeKnowledgeReferenceText(rawContent).length === 0) {
      throw new StudioKnowledgeRefsError(`「${rel}」内容为空，未载入。`, 'EMPTY_DOCUMENT', rel)
    }
    const rawHash = typeof read.hash === 'string' ? read.hash.trim().toLowerCase() : ''
    if (!rawHash) {
      throw new StudioKnowledgeRefsError(`「${rel}」缺少内容哈希，无法校验，未载入。`, 'INVALID_DOCUMENT', rel)
    }
    const computedHash = await computeSha256Hex(rawContent)
    if (computedHash !== null && computedHash !== rawHash) {
      throw new StudioKnowledgeRefsError(`「${rel}」正文与返回的哈希不一致，已拒绝载入。`, 'HASH_MISMATCH', rel)
    }
    const readLibraryId = typeof read.libraryId === 'string' && read.libraryId.length > 0 ? read.libraryId : null
    if (readLibraryId !== null) {
      if (expectedLibraryId !== null && readLibraryId !== expectedLibraryId) {
        throw new StudioKnowledgeRefsError(`「${rel}」所属知识库与当前知识库不一致，请刷新目录后重试。`, 'LIBRARY_MISMATCH', rel)
      }
      if (batchLibraryId !== null && batchLibraryId !== readLibraryId) {
        throw new StudioKnowledgeRefsError('所选资料来自不同知识库，请刷新目录后重试。', 'LIBRARY_MISMATCH', rel)
      }
      if (batchLibraryId === null) batchLibraryId = readLibraryId
    }
    references.push(
      createKnowledgeReference({
        rel,
        content: rawContent,
        hash: computedHash ?? rawHash,
        name: knowledgeDocumentName(rel),
      }),
    )
  }
  return references
}

/**
 * Place verified references into studio context buckets using the caller's
 * explicit category map, falling back to the path suggestion when absent.
 */
export function partitionKnowledgeReferences(
  references: readonly StudioReference[],
  categories: Readonly<Record<string, KnowledgeReferenceCategory | undefined>> = {},
): KnowledgeReferenceBuckets {
  const products: StudioReference[] = []
  const personas: StudioReference[] = []
  const materials: StudioReference[] = []
  for (const reference of references) {
    const rel = reference.sourceRel
      ?? (reference.id.startsWith('knowledge:') ? reference.id.slice('knowledge:'.length) : '')
    const chosen = categories[rel]
    const category = isKnowledgeReferenceCategory(chosen) ? chosen : suggestKnowledgeReferenceCategory(rel)
    if (category === 'persona') personas.push(reference)
    else if (category === 'product') products.push(reference)
    else materials.push(reference)
  }
  return { products, personas, materials }
}

/**
 * Collect only the verified knowledge references that this execution input
 * will actually carry. Host-owned plain references without sourceRel/hash are
 * ignored here; they are not knowledge selections made through this picker.
 */
export function knowledgeReferencesInExecutionInput(input: StudioExecutionInput): StudioReference[] {
  const candidates: Array<StudioReference | null | undefined> = [
    input.product,
    input.persona,
    ...(Array.isArray(input.materials) ? input.materials : []),
  ]
  const seen = new Set<string>()
  const refs: StudioReference[] = []
  for (const ref of candidates) {
    if (!ref || typeof ref !== 'object') continue
    if (typeof ref.sourceRel !== 'string' || !ref.sourceRel) continue
    if (typeof ref.contentHash !== 'string' || !ref.contentHash) continue
    const key = `${ref.sourceRel}\u0000${ref.contentHash}`
    if (seen.has(key)) continue
    seen.add(key)
    refs.push(ref)
  }
  return refs
}

export interface KnowledgeReferenceFreshness {
  readonly ok: boolean
  readonly message?: string
  readonly staleLabels?: readonly string[]
}

/**
 * Re-read each selected knowledge document immediately before a submit and
 * fail closed if its verified hash changed, it disappeared, or the library
 * cannot be read. Never silently sends the old excerpt.
 */
export async function verifyStudioInputKnowledgeReferences(
  client: StudioKnowledgeClient,
  input: StudioExecutionInput,
): Promise<KnowledgeReferenceFreshness> {
  const refs = knowledgeReferencesInExecutionInput(input)
  if (refs.length === 0) return { ok: true }
  try {
    const fresh = await loadKnowledgeReferences(
      client,
      refs.map((ref) => ({ rel: ref.sourceRel as string, category: 'material' as const })),
    )
    const byRel = new Map(fresh.map((item) => [item.sourceRel, item]))
    const stale: string[] = []
    for (const ref of refs) {
      const next = byRel.get(ref.sourceRel)
      if (!next || next.contentHash !== ref.contentHash) stale.push(ref.label || ref.sourceRel || '资料')
    }
    if (stale.length > 0) {
      const labels = Array.from(new Set(stale))
      return {
        ok: false,
        staleLabels: labels,
        message: `知识库资料「${labels.join('、')}」已变更或不可读；本次未发送模型请求。请重新在「知识库资料」核对并载入所选后再试。`,
      }
    }
    return { ok: true }
  } catch (error) {
    const detail = error instanceof Error && error.message ? error.message.slice(0, 160) : '读取失败'
    const labels = Array.from(new Set(refs.map((ref) => ref.label || ref.sourceRel || '资料')))
    return {
      ok: false,
      staleLabels: labels,
      message: `无法核对知识库资料「${labels.join('、')}」的最新版本（${detail}）；本次未发送模型请求。请检查知识库连接，或清除后重新选择资料。`,
    }
  }
}
