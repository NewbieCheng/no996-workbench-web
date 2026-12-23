/**
 * Pure input validation, receipt normalization and read-back verification for
 * the Knowledge client. No transport or mutable state is touched here.
 */
import {
  createKnowledgeError,
  isRecord,
} from './errors.ts'
import type {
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
