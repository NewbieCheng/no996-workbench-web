/**
 * Brand-side same-origin clients for the existing Knowledge Host
 * (`/api/workbench-knowledge`) and Memory/MyBrain Host (`/api/workbench-memory`).
 *
 * These wrappers add no Host behavior: they only call the existing HTTP
 * contracts, preserve request/response fields, and normalize failures into
 * typed errors. Every path is same-origin and must stay under its owning API
 * prefix. There are no stored credentials, browser persistence, or implicit
 * human-review decisions here.
 *
 * The default transport uses `fetch` with `credentials: 'same-origin'` and
 * `cache: 'no-store'`. Tests (and later page code if needed) can inject a
 * `request(method, path, body?)` function instead.
 */
import type {
  BrainBindings,
  BrainEntityRequest,
  BrainEntityResult,
  BrainPrivacy,
  BrainProposalCreateRequest,
  BrainProposalCreateResult,
  BrainProposalReviewRequest,
  BrainProposalReviewResult,
  BrainProposalSourceKind,
  BrainScope,
  BrainSnapshot,
  BrainStatus,
} from '../../../../shared/brain-contract.ts'

export const STUDIO_KNOWLEDGE_API_PREFIX = '/api/workbench-knowledge'
export const STUDIO_MEMORY_API_PREFIX = '/api/workbench-memory'

export type StudioApiRequest = (method: string, path: string, body?: unknown) => Promise<unknown>

export interface StudioHttpClientOptions {
  /** Injected transport used by tests or callers that need custom scheduling. */
  request?: StudioApiRequest
  /** Same-origin base path; defaults to the owning Host prefix. */
  basePath?: string
  /** Optional timeout for the default fetch transport (milliseconds). */
  timeoutMs?: number
  /** Optional cancellation signal for the default fetch transport. */
  signal?: AbortSignal
}

export type StudioKnowledgeClientOptions = StudioHttpClientOptions
export type StudioMemoryClientOptions = StudioHttpClientOptions

/* ------------------------------- errors ---------------------------------- */

export class StudioKnowledgeError extends Error {
  status: number
  code: string
  action: string | null

  constructor(message: string, status: number, code = 'UNKNOWN', action: string | null = null) {
    super(message)
    this.name = 'StudioKnowledgeError'
    this.status = status
    this.code = code
    this.action = action
  }
}

export class StudioMemoryError extends Error {
  status: number
  code: string
  action: string | null

  constructor(message: string, status: number, code = 'UNKNOWN', action: string | null = null) {
    super(message)
    this.name = 'StudioMemoryError'
    this.status = status
    this.code = code
    this.action = action
  }
}

interface ClientError extends Error {
  status: number
  code: string
  action: string | null
}

type ClientErrorFactory = (message: string, status: number, code: string, action?: string | null) => ClientError

function createKnowledgeError(message: string, status: number, code: string, action: string | null = null): StudioKnowledgeError {
  return new StudioKnowledgeError(message, status, code, action)
}

function createMemoryError(message: string, status: number, code: string, action: string | null = null): StudioMemoryError {
  return new StudioMemoryError(message, status, code, action)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fallbackHttpMessage(status: number): string {
  switch (status) {
    case 400:
      return '请求参数不合法，请检查后重试。'
    case 401:
      return '未授权或登录已失效，请重新连接当前空间。'
    case 403:
      return '当前身份无权访问该数据。'
    case 404:
      return '接口未挂载或目标不存在。'
    case 409:
      return '数据已发生变化，请刷新后重试。'
    case 413:
      return '内容超过大小上限。'
    case 423:
      return '当前为只读模式，不能修改数据。'
    default:
      return `请求失败（HTTP ${status}）`
  }
}

/**
 * Map the documented `{ error: { code, message, action } }` envelope to a
 * typed error. Raw response text is never placed into the error.
 */
function mapHttpFailure(status: number, payload: unknown, make: ClientErrorFactory): ClientError {
  let code = `HTTP_${status}`
  let message = fallbackHttpMessage(status)
  let action: string | null = null
  if (isRecord(payload) && isRecord(payload.error)) {
    const envelope = payload.error
    if (typeof envelope.code === 'string' && envelope.code.trim().length > 0) {
      code = envelope.code.trim().slice(0, 80)
    }
    if (typeof envelope.message === 'string' && envelope.message.trim().length > 0) {
      message = envelope.message.trim().slice(0, 500)
    }
    if (typeof envelope.action === 'string' && envelope.action.trim().length > 0) {
      action = envelope.action.trim().slice(0, 80)
    }
  }
  return make(message, status, code, action)
}

function normalizeRequestFailure(error: unknown, make: ClientErrorFactory): ClientError {
  if (error instanceof StudioKnowledgeError || error instanceof StudioMemoryError) {
    return error
  }
  if (isRecord(error)) {
    const status = typeof error.status === 'number' && Number.isFinite(error.status) ? error.status : null
    if (status !== null) {
      const payload = error.body !== undefined ? error.body : error.payload
      if (payload !== undefined) return mapHttpFailure(status, payload, make)
      if (typeof error.code === 'string' && error.code.length > 0) {
        const message = typeof error.message === 'string' && error.message.length > 0
          ? error.message.slice(0, 500)
          : fallbackHttpMessage(status)
        const action = typeof error.action === 'string' ? error.action.slice(0, 80) : null
        return make(message, status, error.code.slice(0, 80), action)
      }
    }
  }
  return make('无法连接到当前空间的服务，请确认官方 Host 仍在运行。', 0, 'NETWORK_ERROR', 'retry')
}

/* ------------------------------ transport -------------------------------- */

function normalizeBasePath(raw: string | undefined, prefix: string, make: ClientErrorFactory): string {
  const value = raw === undefined ? prefix : raw
  if (typeof value !== 'string' || value.length === 0) {
    throw make(`basePath 必须是以 ${prefix} 开头的同源路径。`, 0, 'INVALID_BASE_PATH', 'none')
  }
  const trimmed = value.length > 1 ? value.replace(/\/+$/, '') : value
  if (trimmed === prefix) return prefix
  if (!trimmed.startsWith(`${prefix}/`)) {
    throw make(`basePath 必须是以 ${prefix} 开头的同源路径。`, 0, 'INVALID_BASE_PATH', 'none')
  }
  const rest = trimmed.slice(prefix.length + 1)
  if (!/^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/.test(rest)) {
    throw make(`basePath 必须是以 ${prefix} 开头的同源路径。`, 0, 'INVALID_BASE_PATH', 'none')
  }
  if (rest.split('/').some((segment) => segment === '.' || segment === '..')) {
    throw make(`basePath 不能包含相对路径段。`, 0, 'INVALID_BASE_PATH', 'none')
  }
  return trimmed
}

function assertApiPath(path: string, prefix: string, make: ClientErrorFactory): void {
  if (typeof path !== 'string' || !(path === prefix || path.startsWith(`${prefix}/`))) {
    throw make(`请求路径必须位于 ${prefix} 下。`, 0, 'INVALID_PATH', 'none')
  }
  if (path.startsWith('//') || path.includes('\\') || /[\u0000-\u001f\u007f\s]/.test(path)) {
    throw make('请求路径必须是同源相对 API 路径。', 0, 'INVALID_PATH', 'none')
  }
  const pathname = path.split('?')[0].split('#')[0]
  if (pathname !== prefix && !pathname.startsWith(`${prefix}/`)) {
    throw make(`请求路径必须位于 ${prefix} 下。`, 0, 'INVALID_PATH', 'none')
  }
  if (pathname.split('/').some((segment) => segment === '.' || segment === '..')) {
    throw make('请求路径不能包含相对路径段。', 0, 'INVALID_PATH', 'none')
  }
}

function createDefaultRequest(options: StudioHttpClientOptions, make: ClientErrorFactory): StudioApiRequest {
  const timeoutMs =
    typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : 0
  const externalSignal = options.signal

  return async (method: string, path: string, body?: unknown): Promise<unknown> => {
    const hasBody = body !== undefined
    const controller = new AbortController()
    let timedOut = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const onAbort = () => {
      try { controller.abort() } catch { /* ignore */ }
    }
    if (externalSignal) {
      if (externalSignal.aborted) onAbort()
      else externalSignal.addEventListener('abort', onAbort, { once: true })
    }
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true
        onAbort()
      }, timeoutMs)
    }
    try {
      const headers: Record<string, string> = { accept: 'application/json' }
      const init: RequestInit = {
        method,
        credentials: 'same-origin',
        cache: 'no-store',
        headers,
        signal: controller.signal,
      }
      if (hasBody) {
        headers['content-type'] = 'application/json'
        init.body = JSON.stringify(body)
      }
      let response: Response
      try {
        response = await fetch(path, init)
      } catch {
        if (externalSignal?.aborted) throw make('请求已取消。', 0, 'ABORTED', 'none')
        if (timedOut) throw make('请求超时，请稍后重试。', 0, 'TIMEOUT', 'retry')
        throw make('无法连接到当前空间的服务，请确认官方 Host 仍在运行。', 0, 'NETWORK_ERROR', 'retry')
      }
      let raw: string
      try {
        raw = await response.text()
      } catch {
        if (externalSignal?.aborted) throw make('请求已取消。', 0, 'ABORTED', 'none')
        if (timedOut) throw make('请求超时，请稍后重试。', 0, 'TIMEOUT', 'retry')
        throw make('读取服务响应失败，请稍后重试。', 0, 'NETWORK_ERROR', 'retry')
      }
      let payload: unknown = null
      let parsed = true
      if (raw.length > 0) {
        try {
          payload = JSON.parse(raw)
        } catch {
          parsed = false
        }
      }
      if (!response.ok) throw mapHttpFailure(response.status, payload, make)
      if (!parsed) throw make('读取服务响应失败，请稍后重试。', response.status, 'INVALID_RESPONSE', 'retry')
      return payload
    } finally {
      if (timer !== null) clearTimeout(timer)
      if (externalSignal) externalSignal.removeEventListener('abort', onAbort)
    }
  }
}

function createTransport(
  options: StudioHttpClientOptions,
  prefix: string,
  make: ClientErrorFactory,
): (method: 'GET' | 'POST', subPath: string, body?: unknown) => Promise<unknown> {
  const base = normalizeBasePath(options.basePath, prefix, make)
  const injected = typeof options.request === 'function' ? options.request : null
  const transport = injected ?? createDefaultRequest(options, make)

  return async (method: 'GET' | 'POST', subPath: string, body?: unknown): Promise<unknown> => {
    if (
      typeof subPath !== 'string' ||
      !subPath.startsWith('/') ||
      subPath.startsWith('//') ||
      subPath.includes('\\') ||
      /[\u0000-\u001f\u007f]/.test(subPath)
    ) {
      throw make('请求路径无效。', 0, 'INVALID_PATH', 'none')
    }
    const fullPath = `${base}${subPath}`
    assertApiPath(fullPath, prefix, make)
    try {
      if (body === undefined) return await transport(method, fullPath)
      return await transport(method, fullPath, body)
    } catch (error) {
      throw normalizeRequestFailure(error, make)
    }
  }
}

/* ------------------------- knowledge client types ------------------------ */

export interface StudioKnowledgePluginInfo {
  id: string
  version: string
  name: string
  [key: string]: unknown
}

export interface StudioKnowledgeTopDir {
  name: string
  desc?: string
  children?: string[]
  status?: string
  [key: string]: unknown
}

export interface StudioKnowledgeMeta {
  plugin?: StudioKnowledgePluginInfo
  configured: boolean
  root: string | null
  rootSource?: string | null
  rootError?: string | null
  settingsEditable?: boolean
  initialized: boolean
  libraryId: string | null
  revision: number
  docsCount: number
  skillsCount: number
  projectsCount: number
  lastScanAt: string | null
  lastScanError?: string | null
  lastChangeAt: string | null
  watcher?: string
  missingRoot?: boolean
  readOnly?: boolean
  lockConflict?: unknown
  template?: StudioKnowledgeTopDir[]
  projectSubdirs?: string[]
  [key: string]: unknown
}

export interface StudioKnowledgeProject {
  id: string
  name: string
  category?: string
  rel: string
  owner?: string
  createdAt?: string
  goal?: string
  next?: string
  delivery?: unknown
  drafts?: unknown[]
  [key: string]: unknown
}

export interface StudioKnowledgeProjectsResponse {
  projects: StudioKnowledgeProject[]
  revision: number
  [key: string]: unknown
}

export interface StudioKnowledgeTreeNode {
  name: string
  rel: string
  type: 'dir' | 'file' | string
  children?: StudioKnowledgeTreeNode[]
  kind?: 'document' | 'file' | string
  editable?: boolean
  size?: number | null
  updatedAt?: string | null
  skill?: string | null
  [key: string]: unknown
}

export interface StudioKnowledgeTreeResponse {
  children: StudioKnowledgeTreeNode[]
  initialized: boolean
  [key: string]: unknown
}

export interface StudioKnowledgeSearchItem {
  rel: string
  title: string
  excerpt: string
  matchedIn: 'content' | 'name' | string
  updatedAt: string | null
  score: number
  [key: string]: unknown
}

export interface StudioKnowledgeSearchResponse {
  results: StudioKnowledgeSearchItem[]
  [key: string]: unknown
}

export interface StudioKnowledgeSearchOptions {
  limit?: number
  includeArchive?: boolean
}

export interface StudioKnowledgeDocumentRead {
  rel: string
  content?: string
  editable?: boolean
  hash?: string
  revision?: number
  size?: number
  mtimeMs?: number
  kind?: string
  binary?: boolean
  tooLarge?: boolean
  libraryId?: string | null
  [key: string]: unknown
}

export interface StudioKnowledgeWriteReceipt {
  rel: string
  hash: string
  revision: number
  size?: number
  mtimeMs?: number
  [key: string]: unknown
}

export interface StudioKnowledgeCreateDocumentInput {
  dir?: string
  name: string
  content?: string
}

export interface StudioKnowledgeSaveDocumentInput {
  rel: string
  content: string
  expectedHash: string
}

export interface StudioKnowledgeSaveArchiveInput {
  mode: 'create' | 'update'
  dir?: string
  name?: string
  rel?: string
  content: string
  expectedHash?: string
}

export interface StudioKnowledgeVerifiedDocument {
  rel: string
  hash: string
  revision: number
  libraryId: string
  content: string
}

export interface StudioKnowledgeMoveDocumentInput {
  rel: string
  toDir?: string
  newName?: string
  expectedHash: string
}

export interface StudioKnowledgeMoveReceipt {
  rel: string
  previousRel: string
  revision: number
  [key: string]: unknown
}

export interface StudioKnowledgeClient {
  meta(): Promise<StudioKnowledgeMeta>
  projects(): Promise<StudioKnowledgeProjectsResponse>
  tree(): Promise<StudioKnowledgeTreeResponse>
  search(query: string, scope?: StudioKnowledgeSearchOptions): Promise<StudioKnowledgeSearchResponse>
  readDocument(rel: string): Promise<StudioKnowledgeDocumentRead>
  createDocument(input: StudioKnowledgeCreateDocumentInput): Promise<StudioKnowledgeWriteReceipt>
  saveDocument(input: StudioKnowledgeSaveDocumentInput): Promise<StudioKnowledgeWriteReceipt>
  saveArchiveDocument(input: StudioKnowledgeSaveArchiveInput): Promise<StudioKnowledgeVerifiedDocument>
  moveDocument(input: StudioKnowledgeMoveDocumentInput): Promise<StudioKnowledgeMoveReceipt>
}

/* ------------------------- knowledge client factory ---------------------- */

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
    if (!isRecord(input)) {
      throw createKnowledgeError('创建文档参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    const body: Record<string, unknown> = {}
    if (input.dir !== undefined) body.dir = input.dir
    if (input.name !== undefined) body.name = input.name
    if (input.content !== undefined) body.content = input.content
    return await send('POST', '/document/create', body) as StudioKnowledgeWriteReceipt
  }

  async function saveDocument(input: StudioKnowledgeSaveDocumentInput): Promise<StudioKnowledgeWriteReceipt> {
    if (!isRecord(input)) {
      throw createKnowledgeError('保存文档参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    if (typeof input.expectedHash !== 'string' || input.expectedHash.length === 0) {
      throw createKnowledgeError('保存文档必须提供 expectedHash。', 400, 'EXPECTED_HASH_REQUIRED', 'none')
    }
    return await send('POST', '/document/save', {
      rel: input.rel,
      content: input.content,
      expectedHash: input.expectedHash,
    }) as StudioKnowledgeWriteReceipt
  }

  /**
   * Create or update an archive document, then re-read it and verify the
   * host's write receipt against the persisted content/hash. Update mode
   * always passes the caller's expectedHash. The verified receipt includes
   * the current libraryId from `/meta` so callers can detect a library rebind.
   */
  async function saveArchiveDocument(input: StudioKnowledgeSaveArchiveInput): Promise<StudioKnowledgeVerifiedDocument> {
    if (!isRecord(input)) {
      throw createKnowledgeError('保存归档文档参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    if (input.mode !== 'create' && input.mode !== 'update') {
      throw createKnowledgeError('mode 必须是 create 或 update。', 400, 'INVALID_INPUT', 'none')
    }
    if (typeof input.content !== 'string') {
      throw createKnowledgeError('content 必须是字符串。', 400, 'INVALID_INPUT', 'none')
    }
    if (input.mode === 'update') {
      if (input.dir !== undefined || input.name !== undefined) {
        throw createKnowledgeError('update 模式只接受 rel 与 expectedHash，不接受 dir/name。', 400, 'INVALID_INPUT', 'none')
      }
      if (typeof input.rel !== 'string' || input.rel.length === 0) {
        throw createKnowledgeError('更新文档必须提供 rel。', 400, 'INVALID_INPUT', 'none')
      }
      if (typeof input.expectedHash !== 'string' || input.expectedHash.length === 0) {
        throw createKnowledgeError('更新文档必须提供 expectedHash。', 400, 'EXPECTED_HASH_REQUIRED', 'none')
      }
    } else {
      if (input.rel !== undefined) {
        throw createKnowledgeError('create 模式不接受 rel；请通过 dir 与 name 指定位置。', 400, 'INVALID_INPUT', 'none')
      }
      if (input.expectedHash !== undefined) {
        throw createKnowledgeError('create 模式不接受 expectedHash；更新请使用 update。', 400, 'INVALID_INPUT', 'none')
      }
      if (typeof input.name !== 'string' || input.name.length === 0) {
        throw createKnowledgeError('创建文档必须提供 name。', 400, 'INVALID_INPUT', 'none')
      }
    }

    const beforeMeta = await meta()
    let receipt: StudioKnowledgeWriteReceipt
    if (input.mode === 'update') {
      receipt = await saveDocument({
        rel: input.rel as string,
        content: input.content,
        expectedHash: input.expectedHash as string,
      })
    } else {
      const createInput: StudioKnowledgeCreateDocumentInput = {
        name: input.name as string,
        content: input.content,
      }
      if (input.dir !== undefined) createInput.dir = input.dir
      receipt = await createDocument(createInput)
    }
    if (
      !isRecord(receipt) ||
      typeof receipt.rel !== 'string' ||
      receipt.rel.length === 0 ||
      typeof receipt.hash !== 'string' ||
      receipt.hash.length === 0 ||
      typeof receipt.revision !== 'number' ||
      !Number.isFinite(receipt.revision)
    ) {
      throw createKnowledgeError('服务返回的保存回执不完整，无法校验写入结果。', 502, 'INVALID_RECEIPT', 'retry')
    }

    const rel = receipt.rel
    const read = await readDocument(rel)
    const afterMeta = await meta()
    const libraryId =
      isRecord(afterMeta) && typeof afterMeta.libraryId === 'string' && afterMeta.libraryId.length > 0
        ? afterMeta.libraryId
        : null
    if (libraryId === null) {
      throw createKnowledgeError('无法确认写入后的知识库标识（libraryId），请重新读取。', 409, 'VERIFY_FAILED', 'retry')
    }
    const beforeLibraryId =
      isRecord(beforeMeta) && typeof beforeMeta.libraryId === 'string' && beforeMeta.libraryId.length > 0
        ? beforeMeta.libraryId
        : null
    if (beforeLibraryId !== null && beforeLibraryId !== libraryId) {
      throw createKnowledgeError('保存期间知识库已切换，请重新读取后再确认。', 409, 'LIBRARY_CHANGED', 'retry')
    }
    if (
      !isRecord(read) ||
      read.rel !== rel ||
      typeof read.hash !== 'string' ||
      read.hash.length === 0 ||
      typeof read.revision !== 'number' ||
      !Number.isFinite(read.revision) ||
      read.revision < receipt.revision ||
      typeof read.content !== 'string' ||
      read.content !== input.content ||
      read.hash !== receipt.hash
    ) {
      throw createKnowledgeError('保存后回读校验失败：文档内容、哈希或修订与服务回执不一致，请重新读取。', 409, 'VERIFY_FAILED', 'retry')
    }

    return {
      rel: read.rel,
      hash: read.hash,
      revision: read.revision,
      libraryId,
      content: read.content,
    }
  }

  /**
   * Move a document only after a client-side hash precheck against
   * `expectedHash`. This prevents an obvious stale write from moving the file,
   * but the Host move endpoint itself is not atomic: the client precheck and
   * the Host move are two separate requests.
   */
  async function moveDocument(input: StudioKnowledgeMoveDocumentInput): Promise<StudioKnowledgeMoveReceipt> {
    if (!isRecord(input)) {
      throw createKnowledgeError('移动文档参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    if (typeof input.rel !== 'string' || input.rel.length === 0) {
      throw createKnowledgeError('移动文档必须提供 rel。', 400, 'INVALID_INPUT', 'none')
    }
    if (typeof input.expectedHash !== 'string' || input.expectedHash.length === 0) {
      throw createKnowledgeError('移动文档必须提供 expectedHash。', 400, 'EXPECTED_HASH_REQUIRED', 'none')
    }
    const current = await readDocument(input.rel)
    if (
      !isRecord(current) ||
      typeof current.hash !== 'string' ||
      current.hash.length === 0 ||
      current.hash !== input.expectedHash
    ) {
      throw createKnowledgeError('文件已被外部修改，请重新读取后再移动。', 409, 'HASH_CONFLICT', 'retry')
    }
    const body: Record<string, unknown> = { rel: input.rel }
    if (input.toDir !== undefined) body.toDir = input.toDir
    if (input.newName !== undefined) body.newName = input.newName
    return await send('POST', '/document/move', body) as StudioKnowledgeMoveReceipt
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
  }
}

/* --------------------------- memory client types ------------------------- */

export interface StudioAutoOverviewOptions {
  sessionId?: string
  limit?: number
}

export interface MemoryAutoOverview {
  configured: boolean
  native: boolean
  nativeTurnInjection: boolean
  settings?: unknown
  status?: unknown
  paused: boolean
  aggregateEnabled: boolean
  knowledgeAvailable: boolean
  activeTurn?: unknown
  turns: unknown[]
  notes: unknown[]
  receipts: unknown[]
  sources?: unknown
  degraded: boolean
  lastErrorCode: string | null
  observedAt?: string
  [key: string]: unknown
}

export interface StudioPersonaProposalInput {
  title: string
  body: string
  bindings?: BrainBindings
  scope?: BrainScope
  projectId?: string | null
  privacy?: BrainPrivacy
  sourceKind?: BrainProposalSourceKind
  sourceText?: string
  requestId?: string
  idempotencyKey?: string
}

export interface StudioMemoryClient {
  brainStatus(): Promise<BrainStatus>
  brainSnapshot(): Promise<BrainSnapshot>
  createProposal(input: BrainProposalCreateRequest): Promise<BrainProposalCreateResult>
  reviewProposal(input: BrainProposalReviewRequest): Promise<BrainProposalReviewResult>
  createEntity(input: BrainEntityRequest): Promise<BrainEntityResult>
  autoOverview(options?: StudioAutoOverviewOptions | string): Promise<MemoryAutoOverview>
  buildPersonaProposalInput(input: StudioPersonaProposalInput): BrainProposalCreateRequest
}

/**
 * Build the strict `BrainProposalCreateRequest` for the `persona` template.
 * Only fields explicitly provided by the caller are forwarded; the helper
 * never adds ids, booleans, defaults, or a review decision, and makes no Host
 * call. `templateKey: 'persona'` is set explicitly for this helper.
 */
export function buildPersonaProposalInput(input: StudioPersonaProposalInput): BrainProposalCreateRequest {
  if (!isRecord(input)) {
    throw new TypeError('buildPersonaProposalInput requires an input object')
  }
  const result: Record<string, unknown> = { templateKey: 'persona' }
  if (input.title !== undefined) result.title = input.title
  if (input.body !== undefined) result.body = input.body
  if (input.bindings !== undefined) result.bindings = input.bindings
  if (input.scope !== undefined) result.scope = input.scope
  if (input.projectId !== undefined) result.projectId = input.projectId
  if (input.privacy !== undefined) result.privacy = input.privacy
  if (input.sourceKind !== undefined) result.sourceKind = input.sourceKind
  if (input.sourceText !== undefined) result.sourceText = input.sourceText
  if (input.requestId !== undefined) result.requestId = input.requestId
  if (input.idempotencyKey !== undefined) result.idempotencyKey = input.idempotencyKey
  return result as unknown as BrainProposalCreateRequest
}

/* -------------------------- memory client factory ------------------------ */

export function createStudioMemoryClient(options: StudioMemoryClientOptions = {}): StudioMemoryClient {
  const opts = options && typeof options === 'object' ? options : {}
  const send = createTransport(opts, STUDIO_MEMORY_API_PREFIX, createMemoryError)

  async function brainStatus(): Promise<BrainStatus> {
    return await send('GET', '/brain/status') as BrainStatus
  }

  async function brainSnapshot(): Promise<BrainSnapshot> {
    return await send('POST', '/brain/snapshot', {}) as BrainSnapshot
  }

  async function createProposal(input: BrainProposalCreateRequest): Promise<BrainProposalCreateResult> {
    if (!isRecord(input)) {
      throw createMemoryError('提案参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    // Host reads this body directly as BrainProposalCreateRequestSchema. The
    // receipt is returned as-is; a new proposal remains pending human review.
    return await send('POST', '/brain/proposal/create', input) as BrainProposalCreateResult
  }

  async function reviewProposal(input: BrainProposalReviewRequest): Promise<BrainProposalReviewResult> {
    if (!isRecord(input)) {
      throw createMemoryError('审核参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    return await send('POST', '/brain/proposal/review', input) as BrainProposalReviewResult
  }

  async function createEntity(input: BrainEntityRequest): Promise<BrainEntityResult> {
    if (!isRecord(input)) {
      throw createMemoryError('实体参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    return await send('POST', '/brain/entity', input) as BrainEntityResult
  }

  async function autoOverview(input?: StudioAutoOverviewOptions | string): Promise<MemoryAutoOverview> {
    let sessionId: string | undefined
    let limit: number | undefined
    if (typeof input === 'string') {
      sessionId = input
    } else if (isRecord(input)) {
      sessionId = typeof input.sessionId === 'string' ? input.sessionId : undefined
      limit = typeof input.limit === 'number' ? input.limit : undefined
    }
    const query: string[] = []
    if (typeof sessionId === 'string' && sessionId.length > 0) {
      query.push(`sessionId=${encodeURIComponent(sessionId)}`)
    }
    if (typeof limit === 'number' && Number.isFinite(limit)) {
      query.push(`limit=${encodeURIComponent(String(limit))}`)
    }
    const suffix = query.length > 0 ? `/auto/overview?${query.join('&')}` : '/auto/overview'
    return await send('GET', suffix) as MemoryAutoOverview
  }

  return {
    brainStatus,
    brainSnapshot,
    createProposal,
    reviewProposal,
    createEntity,
    autoOverview,
    buildPersonaProposalInput,
  }
}
