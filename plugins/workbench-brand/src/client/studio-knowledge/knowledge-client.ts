/**
 * Brand-side same-origin client for the existing Knowledge Host
 * (`/api/workbench-knowledge`). These wrappers add no Host behavior: they only
 * call the existing HTTP contracts, preserve request/response fields, and
 * normalize failures into typed errors. There are no stored credentials,
 * browser persistence, or implicit human-review decisions here.
 */
import {
  STUDIO_KNOWLEDGE_API_PREFIX,
  type StudioKnowledgeClientOptions,
} from './config.ts'
import { createKnowledgeError } from './errors.ts'
import { createTransport } from './transport.ts'
import type {
  StudioKnowledgeClient,
  StudioKnowledgeCreateDocumentInput,
  StudioKnowledgeDocumentRead,
  StudioKnowledgeFolderCreateInput,
  StudioKnowledgeFolderCreateReceipt,
  StudioKnowledgeMeta,
  StudioKnowledgeMoveDocumentInput,
  StudioKnowledgeMoveReceipt,
  StudioKnowledgePersonaCatalog,
  StudioKnowledgePersonaTemplateInitResult,
  StudioKnowledgeProjectsResponse,
  StudioKnowledgeSaveArchiveInput,
  StudioKnowledgeSaveDocumentInput,
  StudioKnowledgeSearchOptions,
  StudioKnowledgeSearchResponse,
  StudioKnowledgeTreeResponse,
  StudioKnowledgeVerifiedDocument,
  StudioKnowledgeWriteReceipt,
} from './knowledge-types.ts'
import {
  assertMovePrecheck,
  assertValidWriteReceipt,
  normalizeCreateFolderBody,
  normalizeCreateDocumentBody,
  normalizeFolderCreateReceipt,
  normalizeInitPersonaTemplatesResult,
  normalizeMoveDocumentInput,
  normalizePersonaCatalog,
  normalizeSaveArchiveInput,
  normalizeSaveDocumentBody,
  resolveLibraryId,
  verifyArchiveReadback,
} from './knowledge-validation.ts'

export function createStudioKnowledgeClient(options: StudioKnowledgeClientOptions = {}): StudioKnowledgeClient {
  const opts = options && typeof options === 'object' ? options : {}
  const send = createTransport(opts, STUDIO_KNOWLEDGE_API_PREFIX, createKnowledgeError)

  async function meta(): Promise<StudioKnowledgeMeta> {
    return await send('GET', '/meta') as StudioKnowledgeMeta
  }

  async function projects(): Promise<StudioKnowledgeProjectsResponse> {
    return await send('GET', '/projects') as StudioKnowledgeProjectsResponse
  }

  async function tree(): Promise<StudioKnowledgeTreeResponse> {
    return await send('GET', '/tree') as StudioKnowledgeTreeResponse
  }

  async function search(query: string, scope?: StudioKnowledgeSearchOptions): Promise<StudioKnowledgeSearchResponse> {
    const body: Record<string, unknown> = { query }
    if (scope && typeof scope === 'object') {
      if (scope.limit !== undefined) body.limit = scope.limit
      if (scope.includeArchive !== undefined) body.includeArchive = scope.includeArchive
    }
    return await send('POST', '/search', body) as StudioKnowledgeSearchResponse
  }

  async function readDocument(rel: string): Promise<StudioKnowledgeDocumentRead> {
    return await send('POST', '/document/read', { rel }) as StudioKnowledgeDocumentRead
  }

  async function createDocument(input: StudioKnowledgeCreateDocumentInput): Promise<StudioKnowledgeWriteReceipt> {
    const body = normalizeCreateDocumentBody(input)
    return await send('POST', '/document/create', body) as StudioKnowledgeWriteReceipt
  }

  async function saveDocument(input: StudioKnowledgeSaveDocumentInput): Promise<StudioKnowledgeWriteReceipt> {
    const body = normalizeSaveDocumentBody(input)
    return await send('POST', '/document/save', body) as StudioKnowledgeWriteReceipt
  }

  /**
   * Create or update an archive document, then re-read it and verify the
   * host's write receipt against the persisted content/hash. Update mode
   * always passes the caller's expectedHash. The verified receipt includes
   * the current libraryId from `/meta` so callers can detect a library rebind.
   */
  async function saveArchiveDocument(input: StudioKnowledgeSaveArchiveInput): Promise<StudioKnowledgeVerifiedDocument> {
    const normalized = normalizeSaveArchiveInput(input)
    const beforeMeta = await meta()
    let rawReceipt: unknown
    if (normalized.mode === 'update') {
      rawReceipt = await saveDocument({
        rel: normalized.rel as string,
        content: normalized.content,
        expectedHash: normalized.expectedHash as string,
      })
    } else {
      const createInput: StudioKnowledgeCreateDocumentInput = {
        name: normalized.name as string,
        content: normalized.content,
      }
      if (normalized.dir !== undefined) createInput.dir = normalized.dir
      rawReceipt = await createDocument(createInput)
    }
    const receipt = assertValidWriteReceipt(rawReceipt)
    const read = await readDocument(receipt.rel)
    const afterMeta = await meta()
    return verifyArchiveReadback({
      content: normalized.content,
      receipt,
      read,
      beforeLibraryId: resolveLibraryId(beforeMeta),
      afterMeta,
    })
  }

  /**
   * Move a document only after a client-side hash precheck against
   * `expectedHash`. This prevents an obvious stale write from moving the file,
   * but the Host move endpoint itself is not atomic: the client precheck and
   * the Host move are two separate requests.
   */
  async function moveDocument(input: StudioKnowledgeMoveDocumentInput): Promise<StudioKnowledgeMoveReceipt> {
    const normalized = normalizeMoveDocumentInput(input)
    const current = await readDocument(normalized.rel)
    assertMovePrecheck(current, normalized.expectedHash)
    return await send('POST', '/document/move', normalized.body) as StudioKnowledgeMoveReceipt
  }

  /** Create one empty folder inside the bound library; Host validates every path. */
  async function createFolder(input: StudioKnowledgeFolderCreateInput): Promise<StudioKnowledgeFolderCreateReceipt> {
    const body = normalizeCreateFolderBody(input)
    return normalizeFolderCreateReceipt(await send('POST', '/folder/create', body))
  }

  /** Read the live roles/templates catalog from the currently bound knowledge base. */
  async function personaCatalog(): Promise<StudioKnowledgePersonaCatalog> {
    return normalizePersonaCatalog(await send('GET', '/persona/catalog'))
  }

  /**
   * One-time starter template initialization into the bound library's
   * relative default folder. Read-only/unbound libraries fail at the Host.
   */
  async function initPersonaTemplates(): Promise<StudioKnowledgePersonaTemplateInitResult> {
    return normalizeInitPersonaTemplatesResult(await send('POST', '/persona/templates/init', {}))
  }

  return {
    meta,
    projects,
    tree,
    search,
    readDocument,
    createDocument,
    saveDocument,
    saveArchiveDocument,
    moveDocument,
    createFolder,
    personaCatalog,
    initPersonaTemplates,
  }
}
