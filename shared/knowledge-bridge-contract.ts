/**
 * M2 knowledge bridge contract (knowledge Host -> optional Host-internal
 * service `no996KnowledgeV1`). Not a DSH built-in API and never exposed over
 * HTTP: the knowledge Host provides it through `ctx.provide()` in-process, and
 * the memory Host consumes it lazily when the knowledge plugin is installed.
 *
 * The implementation lives in `plugins/workbench-knowledge/src/host.js`
 * (bundled into `lib/host.js`); this file is the shared typed description used
 * by typecheck and tests.
 */
import { z } from 'zod'

/** Cordis service name provided by the knowledge Host. */
export const KNOWLEDGE_BRIDGE_SERVICE = 'no996KnowledgeV1' as const
/** Contract version carried by the in-process service. */
export const KNOWLEDGE_BRIDGE_VERSION = 1 as const
/** Document reference id prefix: `kb:<library-relative-path>`. */
export const KNOWLEDGE_DOC_ID_PREFIX = 'kb:' as const
/** Archive directory; never returned by authorized search or resolve. */
export const KNOWLEDGE_ARCHIVE_DIR = '10-历史归档' as const
/** Pending inbox directory; excluded from formal search by default. */
export const KNOWLEDGE_INBOX_DIR = '03-收集箱' as const
/** Only location the collection offer may write to. */
export const KNOWLEDGE_COLLECTION_DIR = '03-收集箱/03-聊天记录' as const
/** Dedupe key prefix for collection offers: `memory:<turnKey>`. */
export const KNOWLEDGE_COLLECTION_DEDUPE_PREFIX = 'memory:' as const
export const KNOWLEDGE_DEFAULT_SEARCH_LIMIT = 5 as const
export const KNOWLEDGE_MAX_SEARCH_LIMIT = 50 as const
export const KNOWLEDGE_MAX_SEARCH_QUERY_CHARS = 200 as const
export const KNOWLEDGE_MAX_COLLECTION_TURN_KEY = 200 as const
export const KNOWLEDGE_MAX_COLLECTION_TITLE = 80 as const
export const KNOWLEDGE_MAX_COLLECTION_CONTENT = 4000 as const
export const KNOWLEDGE_MAX_COLLECTION_SOURCES = 20 as const

/** `kb:<rel>` reference id for a library-relative document path. */
export function knowledgeDocId(rel: string): string {
  return `${KNOWLEDGE_DOC_ID_PREFIX}${rel}`
}

/** Where a collection offer is allowed to write (relative to the library root). */
export const KNOWLEDGE_COLLECTION_REL_PREFIX = `${KNOWLEDGE_COLLECTION_DIR}/` as const

export const KnowledgeBridgeChangeEntrySchema = z
  .object({
    revision: z.number().int().nonnegative(),
    type: z.string().min(1),
    rel: z.string().min(1),
    at: z.string().min(1),
  })
  .strict()
export type KnowledgeBridgeChangeEntry = z.infer<typeof KnowledgeBridgeChangeEntrySchema>

export const KnowledgeBridgeChangeEventSchema = z
  .object({
    type: z.enum(['docs-changed', 'library-rebound', 'library-disposed']),
    libraryId: z.string().nullable(),
    revision: z.number().int().nonnegative(),
    at: z.string().min(1),
    reason: z.string().optional(),
    changes: z.array(KnowledgeBridgeChangeEntrySchema).optional(),
  })
  .strict()
export type KnowledgeBridgeChangeEvent = z.infer<typeof KnowledgeBridgeChangeEventSchema>

export type KnowledgeBridgeListener = (event: KnowledgeBridgeChangeEvent) => void | Promise<void>

const KnowledgeScopeRelSchema = z.string().min(1).max(1024)
const KnowledgeScopeRelListSchema = z.union([
  KnowledgeScopeRelSchema,
  z.array(KnowledgeScopeRelSchema).max(50),
])
const KnowledgeScopeIdSchema = z.string().trim().min(1).max(200)
const KnowledgeScopeIdListSchema = z.array(KnowledgeScopeIdSchema).max(50)

/**
 * Authorized search scope: a rel prefix string, a list of prefixes, or a
 * structured filter. Structured dimensions are intersected (AND): prefixes,
 * exact selected rels, project, persona and product constraints must all
 * match when present. Inside one dimension the listed values are alternatives.
 */
export const KnowledgeSearchScopeSchema = z.union([
  z.string().min(1).max(1024),
  z.array(z.string().min(1).max(1024)).max(50),
  z
    .object({
      relPrefix: z.union([z.string().min(1).max(1024), z.array(z.string().min(1).max(1024)).max(50)]).optional(),
      prefix: z.union([z.string().min(1).max(1024), z.array(z.string().min(1).max(1024)).max(50)]).optional(),
      relPrefixes: z.array(z.string().min(1).max(1024)).max(50).optional(),
      prefixes: z.array(z.string().min(1).max(1024)).max(50).optional(),
      /** Exact selected library-relative document paths (no directory widening). */
      rel: KnowledgeScopeRelListSchema.optional(),
      rels: z.array(KnowledgeScopeRelSchema).max(50).optional(),
      projectId: KnowledgeScopeIdSchema.optional(),
      projectIds: KnowledgeScopeIdListSchema.optional(),
      personaId: KnowledgeScopeIdSchema.optional(),
      personaIds: KnowledgeScopeIdListSchema.optional(),
      productId: KnowledgeScopeIdSchema.optional(),
      productIds: KnowledgeScopeIdListSchema.optional(),
      includeInbox: z.boolean().optional(),
      /** Optional session-scoped library selection carried through the recall bridge. */
      libraryId: KnowledgeScopeIdSchema.optional(),
      sessionId: z.string().trim().min(1).max(300).optional(),
      turn: z.union([z.number().int().nonnegative(), z.string().trim().min(1).max(200)]).optional(),
    })
    .strict(),
])
export type KnowledgeSearchScope = z.infer<typeof KnowledgeSearchScopeSchema>

export const KnowledgeSearchOptionsSchema = z
  .object({
    limit: z.number().int().min(1).max(KNOWLEDGE_MAX_SEARCH_LIMIT).optional(),
    scope: KnowledgeSearchScopeSchema.optional(),
  })
  .strict()
export type KnowledgeSearchOptions = z.infer<typeof KnowledgeSearchOptionsSchema>

export const KnowledgeResolveOptionsSchema = z
  .object({
    /** When provided, the resolved document must still satisfy this authorized scope. */
    scope: KnowledgeSearchScopeSchema.optional(),
  })
  .strict()
export type KnowledgeResolveOptions = z.infer<typeof KnowledgeResolveOptionsSchema>

export const KnowledgeSearchItemSchema = z
  .object({
    id: z.string().regex(/^kb:.+$/),
    rel: z.string().min(1),
    title: z.string().min(1),
    excerpt: z.string(),
    hash: z.string().regex(/^[0-9a-f]{64}$/),
    revision: z.number().int().nonnegative(),
    /** Optional routing metadata added for session-selected library hits. */
    libraryId: z.string().nullable().optional(),
    libraryName: z.string().nullable().optional(),
  })
  .strict()
export type KnowledgeSearchItem = z.infer<typeof KnowledgeSearchItemSchema>

export const KnowledgeSearchResultSchema = z
  .object({
    available: z.boolean(),
    items: z.array(KnowledgeSearchItemSchema),
    libraryId: z.string().nullable().optional(),
    libraryName: z.string().nullable().optional(),
    revision: z.number().int().nonnegative().optional(),
    reason: z.string().optional(),
  })
  .strict()
export type KnowledgeSearchResult = z.infer<typeof KnowledgeSearchResultSchema>

/**
 * `resolveAuthorized` accepts `kb:<rel>`, a bare rel, or `{id|rel, libraryId?}`.
 * Passing `libraryId` makes a reference from an old library root fail closed
 * after the Host rebinds to another root.
 */
export const KnowledgeResolveRefSchema = z.union([
  z.string(),
  z
    .object({
      id: z.string().optional(),
      rel: z.string().optional(),
      ref: z.string().optional(),
      libraryId: z.string().nullable().optional(),
    })
    .strict(),
])

export const KnowledgeResolveResultSchema = z
  .object({
    available: z.boolean(),
    id: z.string().regex(/^kb:.+$/).optional(),
    rel: z.string().min(1).optional(),
    title: z.string().min(1).optional(),
    hash: z.string().regex(/^[0-9a-f]{64}$/).optional(),
    revision: z.number().int().nonnegative().optional(),
    libraryId: z.string().nullable().optional(),
    libraryName: z.string().nullable().optional(),
    reason: z.string().optional(),
  })
  .strict()
export type KnowledgeResolveResult = z.infer<typeof KnowledgeResolveResultSchema>

/** Only source metadata is persisted with a pending collection note. */
export const KnowledgeCollectionSourceSchema = z
  .object({
    id: z.string().min(1).max(200).optional(),
    rel: z.string().min(1).max(1024).optional(),
    hash: z.string().min(1).max(128).optional(),
    title: z.string().max(200).optional(),
  })
  .strict()
  .refine((value) => value.id !== undefined || value.rel !== undefined, {
    message: 'source requires id or rel',
  })
export type KnowledgeCollectionSource = z.infer<typeof KnowledgeCollectionSourceSchema>

export const KnowledgeOfferCollectionInputSchema = z
  .object({
    turnKey: z
      .string()
      .trim()
      .min(1)
      .max(KNOWLEDGE_MAX_COLLECTION_TURN_KEY)
      .regex(/^[^\u0000-\u001f\u007f]+$/),
    sessionId: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .regex(/^[^\u0000-\u001f\u007f]+$/),
    title: z.string().max(400).optional(),
    content: z
      .string()
      .min(1)
      .refine((value) => Array.from(value).length <= KNOWLEDGE_MAX_COLLECTION_CONTENT, {
        message: 'content is a short generated note only',
      }),
    sources: z.array(KnowledgeCollectionSourceSchema).max(KNOWLEDGE_MAX_COLLECTION_SOURCES),
    reason: z.string().max(400).optional(),
  })
  .strict()
export type KnowledgeOfferCollectionInput = z.infer<typeof KnowledgeOfferCollectionInputSchema>

export const KnowledgeOfferCollectionSuccessSchema = z
  .object({
    ok: z.literal(true),
    duplicate: z.boolean(),
    rel: z.string().regex(/^03-收集箱\//),
    revision: z.number().int().nonnegative(),
    status: z.literal('pending'),
    libraryId: z.string().nullable().optional(),
  })
  .strict()
export type KnowledgeOfferCollectionSuccess = z.infer<typeof KnowledgeOfferCollectionSuccessSchema>

export const KnowledgeOfferCollectionErrorSchema = z
  .object({
    ok: z.literal(false),
    duplicate: z.literal(false),
    status: z.literal('rejected'),
    error: z
      .object({
        code: z.string().min(1),
        message: z.string().min(1),
        status: z.number().int().optional(),
      })
      .strict(),
  })
  .strict()
export type KnowledgeOfferCollectionError = z.infer<typeof KnowledgeOfferCollectionErrorSchema>

export type KnowledgeOfferCollectionResult = KnowledgeOfferCollectionSuccess | KnowledgeOfferCollectionError

/** Documented failure/availability reasons (`available:false` or `reason`). */
export const KNOWLEDGE_BRIDGE_REASON_CODES = [
  'DATA_ROOT_UNCONFIGURED',
  'DATA_ROOT_REQUIRED',
  'DATA_ROOT_NOT_ABSOLUTE',
  'DATA_ROOT_UNSAFE',
  'DATA_ROOT_CONFLICT_MEMORY',
  'ROOT_MISSING',
  'NOT_INITIALIZED',
  'LIBRARY_LOCKED',
  'LIBRARY_DISPOSED',
  'LIBRARY_UNAVAILABLE',
  'LOAD_FAILED',
  'INVALID_SCOPE',
  'INVALID_REF',
  'INVALID_PATH',
  'ARCHIVED',
  'NOT_INDEXED',
  'NOT_FOUND',
  'NOT_A_FILE',
  'NOT_DOCUMENT',
  'UNREADABLE',
  'PATH_ESCAPE',
  'FILE_TOO_LARGE',
  'LIBRARY_CHANGED',
  'SEARCH_FAILED',
  'RESOLVE_FAILED',
  'OFFER_FAILED',
  'OUT_OF_SCOPE',
] as const
export type KnowledgeBridgeReasonCode = (typeof KNOWLEDGE_BRIDGE_REASON_CODES)[number]

/** Documented `offerCollection` validation/write error codes. */
export const KNOWLEDGE_COLLECTION_ERROR_CODES = [
  'INVALID_INPUT',
  'INVALID_TURN_KEY',
  'INVALID_SESSION_ID',
  'INVALID_TITLE',
  'INVALID_CONTENT',
  'CONTENT_TOO_LONG',
  'INVALID_SOURCES',
  'TOO_MANY_SOURCES',
  'INVALID_REASON',
  'NOT_INITIALIZED',
  'ROOT_MISSING',
  'LIBRARY_LOCKED',
  'LIBRARY_DISPOSED',
  'LIBRARY_UNAVAILABLE',
  'OFFER_FAILED',
] as const
export type KnowledgeCollectionErrorCode = (typeof KNOWLEDGE_COLLECTION_ERROR_CODES)[number]

/**
 * Optional Host-internal service `no996KnowledgeV1`.
 *
 * `search` and `resolve` are convenience aliases of `searchAuthorized` and
 * `resolveAuthorized` so the service can be handed directly to the memory
 * engine's `{search, resolve, offerCollection}` provider shape.
 */
export interface KnowledgeBridgeService {
  readonly version: number
  searchAuthorized(query: string, options?: KnowledgeSearchOptions): Promise<KnowledgeSearchResult>
  resolveAuthorized(refOrRel: unknown, options?: KnowledgeResolveOptions): Promise<KnowledgeResolveResult>
  offerCollection(input: KnowledgeOfferCollectionInput): Promise<KnowledgeOfferCollectionResult>
  onChange(listener: KnowledgeBridgeListener): () => void
  search(query: string, options?: KnowledgeSearchOptions): Promise<KnowledgeSearchResult>
  resolve(refOrRel: unknown, options?: KnowledgeResolveOptions): Promise<KnowledgeResolveResult>
  /**
   * Read the current session's knowledge project binding for memory scope
   * isolation. `available:false` (with a stable reason) means the binding
   * could not be resolved and project-bound recall must fail closed instead of
   * falling back to the whole library.
   */
  getSessionBinding(sessionId: string): Promise<{
    projectId: string | null
    pinned: string[]
    available?: boolean
    reason?: string
  }>
}
