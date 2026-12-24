/**
 * Pure input validation, receipt normalization and read-back verification for
 * the Knowledge client. No transport or mutable state is touched here.
 */
import {
  createKnowledgeError,
  isRecord,
} from './errors.ts'
import type {
  StudioKnowledgeFolderCreateReceipt,
  StudioKnowledgePersonaCatalog,
  StudioKnowledgePersonaItem,
  StudioKnowledgePersonaTemplateInitResult,
  StudioKnowledgeSaveArchiveInput,
  StudioKnowledgeVerifiedDocument,
  StudioKnowledgeWriteReceipt,
} from './knowledge-types.ts'

export function normalizeCreateDocumentBody(input: unknown): Record<string, unknown> {
  if (!isRecord(input)) {
    throw createKnowledgeError('创建文档参数无效。', 400, 'INVALID_INPUT', 'none')
  }
  const body: Record<string, unknown> = {}
  if (input.dir !== undefined) body.dir = input.dir
  if (input.name !== undefined) body.name = input.name
  if (input.content !== undefined) body.content = input.content
  return body
}

export function normalizeSaveDocumentBody(input: unknown): {
  rel: string
  content: string
  expectedHash: string
} {
  if (!isRecord(input)) {
    throw createKnowledgeError('保存文档参数无效。', 400, 'INVALID_INPUT', 'none')
  }
  if (typeof input.expectedHash !== 'string' || input.expectedHash.length === 0) {
    throw createKnowledgeError('保存文档必须提供 expectedHash。', 400, 'EXPECTED_HASH_REQUIRED', 'none')
  }
  return {
    rel: input.rel as string,
    content: input.content as string,
    expectedHash: input.expectedHash,
  }
}

export function normalizeSaveArchiveInput(input: unknown): StudioKnowledgeSaveArchiveInput {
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
    return {
      mode: 'update',
      rel: input.rel,
      content: input.content,
      expectedHash: input.expectedHash,
    }
  }
  if (input.rel !== undefined) {
    throw createKnowledgeError('create 模式不接受 rel；请通过 dir 与 name 指定位置。', 400, 'INVALID_INPUT', 'none')
  }
  if (input.expectedHash !== undefined) {
    throw createKnowledgeError('create 模式不接受 expectedHash；更新请使用 update。', 400, 'INVALID_INPUT', 'none')
  }
  if (typeof input.name !== 'string' || input.name.length === 0) {
    throw createKnowledgeError('创建文档必须提供 name。', 400, 'INVALID_INPUT', 'none')
  }
  const normalized: StudioKnowledgeSaveArchiveInput = {
    mode: 'create',
    name: input.name,
    content: input.content,
  }
  if (input.dir !== undefined) normalized.dir = input.dir as string
  return normalized
}

export function assertValidWriteReceipt(receipt: unknown): StudioKnowledgeWriteReceipt {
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
  return receipt as StudioKnowledgeWriteReceipt
}

export function resolveLibraryId(meta: unknown): string | null {
  return isRecord(meta) && typeof meta.libraryId === 'string' && meta.libraryId.length > 0
    ? meta.libraryId
    : null
}

export function verifyArchiveReadback(params: {
  readonly content: string
  readonly receipt: StudioKnowledgeWriteReceipt
  readonly read: unknown
  readonly beforeLibraryId: string | null
  readonly afterMeta: unknown
}): StudioKnowledgeVerifiedDocument {
  const { content, receipt, read, beforeLibraryId, afterMeta } = params
  const libraryId = resolveLibraryId(afterMeta)
  if (libraryId === null) {
    throw createKnowledgeError('无法确认写入后的知识库标识（libraryId），请重新读取。', 409, 'VERIFY_FAILED', 'retry')
  }
  if (beforeLibraryId !== null && beforeLibraryId !== libraryId) {
    throw createKnowledgeError('保存期间知识库已切换，请重新读取后再确认。', 409, 'LIBRARY_CHANGED', 'retry')
  }
  if (
    !isRecord(read) ||
    read.rel !== receipt.rel ||
    typeof read.hash !== 'string' ||
    read.hash.length === 0 ||
    typeof read.revision !== 'number' ||
    !Number.isFinite(read.revision) ||
    read.revision < receipt.revision ||
    typeof read.content !== 'string' ||
    read.content !== content ||
    read.hash !== receipt.hash
  ) {
    throw createKnowledgeError('保存后回读校验失败：文档内容、哈希或修订与服务回执不一致，请重新读取。', 409, 'VERIFY_FAILED', 'retry')
  }
  return {
    rel: read.rel as string,
    hash: read.hash,
    revision: read.revision,
    libraryId,
    content: read.content,
  }
}

export function normalizeMoveDocumentInput(input: unknown): {
  rel: string
  expectedHash: string
  body: Record<string, unknown>
} {
  if (!isRecord(input)) {
    throw createKnowledgeError('移动文档参数无效。', 400, 'INVALID_INPUT', 'none')
  }
  if (typeof input.rel !== 'string' || input.rel.length === 0) {
    throw createKnowledgeError('移动文档必须提供 rel。', 400, 'INVALID_INPUT', 'none')
  }
  if (typeof input.expectedHash !== 'string' || input.expectedHash.length === 0) {
    throw createKnowledgeError('移动文档必须提供 expectedHash。', 400, 'EXPECTED_HASH_REQUIRED', 'none')
  }
  const body: Record<string, unknown> = { rel: input.rel }
  if (input.toDir !== undefined) body.toDir = input.toDir
  if (input.newName !== undefined) body.newName = input.newName
  return { rel: input.rel, expectedHash: input.expectedHash, body }
}

export function assertMovePrecheck(current: unknown, expectedHash: string): string {
  if (
    !isRecord(current) ||
    typeof current.hash !== 'string' ||
    current.hash.length === 0 ||
    current.hash !== expectedHash
  ) {
    throw createKnowledgeError('文件已被外部修改，请重新读取后再移动。', 409, 'HASH_CONFLICT', 'retry')
  }
  return current.hash
}

/** Strict client-side body for `POST /folder/create`; the Host re-validates. */
export function normalizeCreateFolderBody(input: unknown): Record<string, unknown> {
  if (!isRecord(input)) {
    throw createKnowledgeError('新建文件夹参数无效。', 400, 'INVALID_INPUT', 'none')
  }
  if (typeof input.name !== 'string' || !input.name.trim()) {
    throw createKnowledgeError('新建文件夹需要提供名称。', 400, 'INVALID_NAME', 'none')
  }
  const body: Record<string, unknown> = { name: input.name.trim() }
  if (input.parent !== undefined) {
    if (typeof input.parent !== 'string') {
      throw createKnowledgeError('父目录路径无效。', 400, 'INVALID_PATH', 'none')
    }
    body.parent = input.parent
  }
  return body
}

export function normalizeFolderCreateReceipt(raw: unknown): StudioKnowledgeFolderCreateReceipt {
  if (
    !isRecord(raw)
    || typeof raw.rel !== 'string'
    || !raw.rel
    || typeof raw.revision !== 'number'
    || !Number.isFinite(raw.revision)
  ) {
    throw createKnowledgeError('服务返回的文件夹创建回执不完整。', 502, 'INVALID_RECEIPT', 'retry')
  }
  return {
    ...(raw as Record<string, unknown>),
    rel: raw.rel,
    name: typeof raw.name === 'string' ? raw.name : raw.rel.split('/').pop() || raw.rel,
    parent: typeof raw.parent === 'string' ? raw.parent : '',
    created: raw.created === true,
    revision: raw.revision,
  }
}

function normalizePersonaItem(raw: unknown, expectedKind: 'persona' | 'persona-template'): StudioKnowledgePersonaItem | null {
  if (!isRecord(raw)) return null
  const rel = typeof raw.rel === 'string' ? raw.rel.trim() : ''
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : ''
  const hash = typeof raw.hash === 'string' ? raw.hash.trim() : ''
  if (!rel || !title || !hash) return null
  const item: StudioKnowledgePersonaItem = {
    rel,
    title,
    hash,
    revision: typeof raw.revision === 'number' && Number.isFinite(raw.revision) ? raw.revision : 0,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
    kind: expectedKind,
    excerpt: typeof raw.excerpt === 'string' ? raw.excerpt : '',
  }
  if (expectedKind === 'persona-template' && typeof raw.content === 'string') {
    return { ...item, content: raw.content }
  }
  return item
}

/**
 * Normalize the live persona catalog. Unknown/malformed entries are dropped
 * rather than synthesized; missing availability fails closed with empty lists.
 */
export function normalizePersonaCatalog(raw: unknown): StudioKnowledgePersonaCatalog {
  const value = isRecord(raw) ? raw : {}
  const initRaw = isRecord(value.templateInit) ? value.templateInit : {}
  const templateVersion = typeof value.templateVersion === 'number' && Number.isFinite(value.templateVersion)
    ? value.templateVersion
    : 0
  const initVersion = typeof initRaw.version === 'number' && Number.isFinite(initRaw.version)
    ? initRaw.version
    : null
  const roles = Array.isArray(value.roles)
    ? value.roles.map((entry) => normalizePersonaItem(entry, 'persona')).filter((entry): entry is StudioKnowledgePersonaItem => entry !== null)
    : []
  const templates = Array.isArray(value.templates)
    ? value.templates.map((entry) => normalizePersonaItem(entry, 'persona-template')).filter((entry): entry is StudioKnowledgePersonaItem => entry !== null)
    : []
  return {
    available: value.available === true,
    initialized: value.initialized === true,
    libraryId: typeof value.libraryId === 'string' && value.libraryId ? value.libraryId : null,
    revision: typeof value.revision === 'number' && Number.isFinite(value.revision) ? value.revision : 0,
    readOnly: value.readOnly === true,
    lockConflict: value.lockConflict ?? null,
    templateDir: typeof value.templateDir === 'string' && value.templateDir ? value.templateDir : '',
    templateVersion,
    templateInit: {
      done: initRaw.done === true,
      version: initVersion,
      at: typeof initRaw.at === 'string' ? initRaw.at : null,
      dir: typeof initRaw.dir === 'string' ? initRaw.dir : (typeof value.templateDir === 'string' ? value.templateDir : ''),
    },
    roles,
    templates,
    reason: typeof value.reason === 'string' && value.reason ? value.reason : null,
  }
}

export function normalizeInitPersonaTemplatesResult(raw: unknown): StudioKnowledgePersonaTemplateInitResult {
  if (!isRecord(raw) || raw.ok !== true) {
    throw createKnowledgeError('服务返回的模板初始化结果无效。', 502, 'INVALID_RECEIPT', 'retry')
  }
  return {
    ...(raw as Record<string, unknown>),
    ok: true,
    alreadyInitialized: raw.alreadyInitialized === true,
    created: Array.isArray(raw.created) ? raw.created.filter((value): value is string => typeof value === 'string') : [],
    existing: Array.isArray(raw.existing) ? raw.existing.filter((value): value is string => typeof value === 'string') : [],
    dir: typeof raw.dir === 'string' ? raw.dir : '',
    version: typeof raw.version === 'number' && Number.isFinite(raw.version) ? raw.version : 0,
    libraryId: typeof raw.libraryId === 'string' && raw.libraryId ? raw.libraryId : null,
    revision: typeof raw.revision === 'number' && Number.isFinite(raw.revision) ? raw.revision : 0,
  }
}
