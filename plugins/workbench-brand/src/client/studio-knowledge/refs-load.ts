/**
 * Explicit, user-selected knowledge-document loading.
 *
 * Only the selected documents are read through `StudioKnowledgeClient`,
 * verified against their returned hash/content/libraryId where available, and
 * turned into bounded `StudioReference`s carrying source text.
 */
import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import type { StudioReference } from '../studios/types.ts'
import {
  MAX_KNOWLEDGE_DOCUMENT_BYTES,
  MAX_KNOWLEDGE_DOCUMENT_CHARS,
  type KnowledgeReferenceSelections,
} from './refs-config.ts'
import { knowledgeRefsErrorCause, StudioKnowledgeRefsError } from './refs-error.ts'
import {
  createKnowledgeReference,
  errorText,
  isRecord,
  knowledgeDocumentName,
  normalizeKnowledgeReferenceText,
  normalizeSelections,
} from './refs-normalize.ts'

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
      throw new StudioKnowledgeRefsError(
        `读取「${rel}」失败：${errorText(error, '请稍后重试')}`,
        'READ_FAILED',
        rel,
        knowledgeRefsErrorCause(error),
      )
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
