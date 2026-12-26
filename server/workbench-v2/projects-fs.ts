import { basename, dirname, join } from 'node:path'
import { checkProjectPath, isStrictlyInside } from './project-paths.ts'
import {
  PROJECT_INBOX_DIRECTORY_NAME,
  ProjectServiceError,
  corruptPreview,
  directoryIdentity,
  invalid,
  mapPathFailure,
  parseProjectMetadata,
  pathError,
  pathKey,
  type NormalizedPreviewRequest,
  type PreviewContext,
  type PreviewRow,
  type ProjectDirectoryStatus,
  type ProjectInboxStatus,
  type ProjectMetadata,
  type ProjectPartialState,
  type ProjectPreviewStatus,
  type ProjectPreviewView,
  type ProjectRow,
  type ProjectStatus,
  type ProjectView,
  type StoredDirectory,
  type StoredInbox,
  type StoredPreviewPayload,
} from './projects-model.ts'

export * from './projects-model.ts'

/** Browser-safe preview view: only opaque refs and display names leave the Host. */
export function previewView(row: PreviewRow, payload: StoredPreviewPayload): ProjectPreviewView {
  return {
    previewId: row.preview_id,
    requestId: row.request_id,
    previewVersion: row.preview_version,
    kind: payload.kind,
    name: row.name,
    access: payload.access,
    status: row.status as ProjectPreviewStatus,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    directory: {
      ref: payload.directory.ref,
      displayName: payload.directory.displayName,
      exists: payload.directory.existedAtPreview,
      willCreate: payload.kind === 'create-new',
      writable: payload.directory.writableAtPreview,
    },
    inbox: payload.inbox === null
      ? { ref: null, displayName: null, mode: 'none', willCreate: false, writable: false }
      : {
          ref: payload.inbox.ref,
          displayName: payload.inbox.displayName,
          mode: payload.inbox.mode,
          willCreate: payload.inbox.mode === 'create',
          writable: payload.inbox.writableAtPreview,
        },
    warnings: payload.warnings,
    ...(payload.projectId === undefined ? {} : { projectId: payload.projectId }),
  }
}

/** Validates the requested directory/inbox and builds the Host-only preview snapshot. */
export function buildPreviewPayload(
  request: NormalizedPreviewRequest,
  directoryRef: string,
  inboxRef: string | null,
  context: PreviewContext,
): StoredPreviewPayload {
  const boundary = { businessRoot: context.businessRoot, spaceId: context.spaceId }
  let canonicalDirectory: string
  let directoryCheck
  let parent: StoredPreviewPayload['parent'] = null
  if (request.kind === 'adopt-existing') {
    const check = checkProjectPath(request.directoryInput, { ...boundary, access: request.access, mode: 'existing' })
    if (!check.ok) throw pathError(check)
    directoryCheck = check
    canonicalDirectory = check.canonicalPath
  } else {
    if (request.parentInput === null) invalid('代建新项目缺少父目录')
    const parentCheck = checkProjectPath(request.parentInput, { ...boundary, access: 'write', mode: 'existing' })
    if (!parentCheck.ok) throw pathError(parentCheck)
    const targetCheck = checkProjectPath(request.directoryInput, { ...boundary, access: 'write', mode: 'create' })
    if (!targetCheck.ok) throw pathError(targetCheck)
    if (!isStrictlyInside(parentCheck.canonicalPath, targetCheck.canonicalPath)
      || pathKey(dirname(targetCheck.canonicalPath)) !== pathKey(parentCheck.canonicalPath)) {
      invalid('新项目目录必须直接位于所选父目录下')
    }
    directoryCheck = targetCheck
    canonicalDirectory = targetCheck.canonicalPath
    parent = { requestedPath: request.parentInput, canonicalPath: parentCheck.canonicalPath }
  }
  const directory: StoredDirectory = {
    ref: directoryRef,
    requestedPath: request.directoryInput,
    canonicalPath: canonicalDirectory,
    existedAtPreview: directoryCheck.exists,
    identity: directoryCheck.exists ? directoryIdentity(canonicalDirectory) : null,
    writableAtPreview: directoryCheck.writable,
    displayName: basename(canonicalDirectory),
  }

  let inbox: StoredInbox | null = null
  if (request.inboxInput !== null) {
    const inboxCheck = checkProjectPath(request.inboxInput, { ...boundary, access: request.access, mode: 'existing' })
    if (!inboxCheck.ok) throw pathError(inboxCheck)
    if (!isStrictlyInside(canonicalDirectory, inboxCheck.canonicalPath)) {
      throw new ProjectServiceError('INBOX_OUTSIDE_PROJECT', 400, '收集箱必须是项目目录内的子目录')
    }
    inbox = {
      ref: inboxRef as string, mode: 'existing', requestedPath: request.inboxInput,
      canonicalPath: inboxCheck.canonicalPath, existedAtPreview: true,
      identity: directoryIdentity(inboxCheck.canonicalPath), writableAtPreview: inboxCheck.writable,
      displayName: basename(inboxCheck.canonicalPath),
    }
  } else if (request.inboxCreate) {
    const inboxTarget = join(canonicalDirectory, PROJECT_INBOX_DIRECTORY_NAME)
    const inboxCheck = checkProjectPath(inboxTarget, { ...boundary, access: 'write', mode: 'create' })
    if (!inboxCheck.ok) {
      if (inboxCheck.code === 'PATH_ALREADY_EXISTS') {
        throw new ProjectServiceError('INBOX_ALREADY_EXISTS', 409, '收集箱目录已存在；如要复用，请显式选择已有收集箱')
      }
      throw pathError(inboxCheck)
    }
    if (pathKey(dirname(inboxCheck.canonicalPath)) !== pathKey(canonicalDirectory)) {
      throw new ProjectServiceError('INBOX_OUTSIDE_PROJECT', 400, '收集箱必须是项目目录的直接子目录')
    }
    inbox = {
      ref: inboxRef as string, mode: 'create', requestedPath: null,
      canonicalPath: inboxCheck.canonicalPath, existedAtPreview: false, identity: null,
      writableAtPreview: inboxCheck.writable, displayName: PROJECT_INBOX_DIRECTORY_NAME,
    }
  }

  const warnings: string[] = []
  warnings.push(request.kind === 'adopt-existing'
    ? '仅关联现有目录，不会复制、清空或覆盖其中的文件。'
    : '确认前不会创建目录；确认时才会创建项目目录。')
  if (inbox?.mode === 'create') warnings.push('确认时将新建收集箱目录。')
  if (inbox?.mode === 'existing') warnings.push('收集箱仅关联现有目录，不会移动其中的文件。')
  if (request.access === 'read') warnings.push('该目录以只读方式关联。')

  return {
    version: 1, fingerprint: request.fingerprint, kind: request.kind, name: request.name, access: request.access,
    directory, parent, inbox, nativeWorkspaceId: request.nativeWorkspaceId, knowledgeRef: request.knowledgeRef,
    externalRefs: request.externalRefs, warnings,
  }
}

/** Confirm-time TOCTOU check: the stored preview must still match the live path. */
export function revalidatePreview(payload: StoredPreviewPayload, context: PreviewContext): void {
  const boundary = { businessRoot: context.businessRoot, spaceId: context.spaceId }
  if (payload.kind === 'create-new') {
    if (payload.parent === null) throw corruptPreview()
    const parentCheck = checkProjectPath(payload.parent.requestedPath, { ...boundary, access: 'write', mode: 'existing' })
    if (!parentCheck.ok) throw pathError(parentCheck)
    if (pathKey(parentCheck.canonicalPath) !== pathKey(payload.parent.canonicalPath)) {
      throw new ProjectServiceError('DIRECTORY_CHANGED', 409, '父目录在预览后发生变化，请重新预览')
    }
    const targetCheck = checkProjectPath(payload.directory.requestedPath, { ...boundary, access: 'write', mode: 'create' })
    if (!targetCheck.ok) {
      if (targetCheck.code === 'PATH_ALREADY_EXISTS') {
        throw new ProjectServiceError('DIRECTORY_ALREADY_EXISTS', 409, '项目目录在确认前已出现，未覆盖，请重新预览')
      }
      throw pathError(targetCheck)
    }
    if (pathKey(targetCheck.canonicalPath) !== pathKey(payload.directory.canonicalPath)) {
      throw new ProjectServiceError('DIRECTORY_CHANGED', 409, '目标目录在预览后发生变化，请重新预览')
    }
  } else {
    const check = checkProjectPath(payload.directory.requestedPath, { ...boundary, access: payload.access, mode: 'existing' })
    if (!check.ok) throw pathError(check)
    if (pathKey(check.canonicalPath) !== pathKey(payload.directory.canonicalPath)) {
      throw new ProjectServiceError('DIRECTORY_CHANGED', 409, '目录在预览后发生变化，请重新预览')
    }
    if (payload.directory.identity !== null) {
      const identity = directoryIdentity(check.canonicalPath)
      if (identity !== null && identity !== payload.directory.identity) {
        throw new ProjectServiceError('DIRECTORY_REPLACED', 409, '目录在预览后被另一个同名目录替换，请重新核对')
      }
    }
  }
  if (payload.inbox === null) return
  if (payload.inbox.mode === 'existing') {
    const inboxCheck = checkProjectPath(payload.inbox.requestedPath ?? '', { ...boundary, access: payload.access, mode: 'existing' })
    if (!inboxCheck.ok) throw pathError(inboxCheck)
    if (pathKey(inboxCheck.canonicalPath) !== pathKey(payload.inbox.canonicalPath)) {
      throw new ProjectServiceError('INBOX_CHANGED', 409, '收集箱目录在预览后发生变化，请重新预览')
    }
    if (payload.inbox.identity !== null) {
      const identity = directoryIdentity(inboxCheck.canonicalPath)
      if (identity !== null && identity !== payload.inbox.identity) {
        throw new ProjectServiceError('INBOX_CHANGED', 409, '收集箱目录在预览后被替换，请重新预览')
      }
    }
    if (!isStrictlyInside(payload.directory.canonicalPath, inboxCheck.canonicalPath)) {
      throw new ProjectServiceError('INBOX_OUTSIDE_PROJECT', 409, '收集箱不再位于项目目录内，请重新预览')
    }
  } else {
    const inboxCheck = checkProjectPath(payload.inbox.canonicalPath, { ...boundary, access: 'write', mode: 'create' })
    if (!inboxCheck.ok) {
      if (inboxCheck.code === 'PATH_ALREADY_EXISTS') {
        throw new ProjectServiceError('INBOX_ALREADY_EXISTS', 409, '收集箱目录在确认前已存在，未覆盖，请重新预览')
      }
      throw pathError(inboxCheck)
    }
    if (pathKey(inboxCheck.canonicalPath) !== pathKey(payload.inbox.canonicalPath)) {
      throw new ProjectServiceError('INBOX_CHANGED', 409, '收集箱位置在预览后发生变化，请重新预览')
    }
  }
}

export function buildProjectMetadata(
  payload: StoredPreviewPayload,
  identity: string | null,
  inboxIdentity: string | null,
): ProjectMetadata {
  return {
    version: 1,
    externalRefs: payload.externalRefs,
    directoryName: payload.directory.displayName,
    directoryIdentity: identity,
    access: payload.access,
    inboxName: payload.inbox?.displayName ?? null,
    inboxReal: payload.inbox?.canonicalPath ?? null,
    inboxIdentity,
    inboxMode: payload.inbox?.mode ?? null,
  }
}

export function partialState(
  previewId: string,
  created: { readonly projectDirectory: boolean; readonly inboxDirectory: boolean },
): ProjectPartialState {
  return {
    previewId,
    projectDirectoryCreated: created.projectDirectory,
    inboxDirectoryCreated: created.inboxDirectory,
    projectRegistered: false as const,
    needsReview: true as const,
  }
}

/** Read-side probe: missing/replaced/denied directories never report active. */
export function projectView(row: ProjectRow, context: PreviewContext): ProjectView {
  const metadata = parseProjectMetadata(row.external_refs_json)
  const boundary = { businessRoot: context.businessRoot, spaceId: context.spaceId }
  let directoryStatus: ProjectDirectoryStatus = 'unbound'
  let directoryWritable = false
  if (row.directory_real !== null) {
    const check = checkProjectPath(row.directory_real, { ...boundary, access: 'read', mode: 'existing' })
    if (!check.ok) directoryStatus = mapPathFailure(check.code)
    else if (pathKey(check.canonicalPath) !== pathKey(row.directory_real)) directoryStatus = 'replaced'
    else {
      const identity = directoryIdentity(check.canonicalPath)
      if (metadata.directoryIdentity !== null && identity !== null && identity !== metadata.directoryIdentity) {
        directoryStatus = 'replaced'
      } else {
        directoryStatus = 'available'
        directoryWritable = check.writable
      }
    }
  }
  let inboxStatus: ProjectInboxStatus = 'none'
  if (row.inbox_ref !== null) {
    if (metadata.inboxReal === null) inboxStatus = 'unverified'
    else {
      const inboxCheck = checkProjectPath(metadata.inboxReal, { ...boundary, access: 'read', mode: 'existing' })
      if (!inboxCheck.ok) inboxStatus = mapPathFailure(inboxCheck.code)
      else if (row.directory_real !== null && !isStrictlyInside(row.directory_real, inboxCheck.canonicalPath)) inboxStatus = 'denied'
      else if (pathKey(inboxCheck.canonicalPath) !== pathKey(metadata.inboxReal)) inboxStatus = 'replaced'
      else {
        const identity = directoryIdentity(inboxCheck.canonicalPath)
        if (metadata.inboxIdentity !== null && identity !== null && identity !== metadata.inboxIdentity) inboxStatus = 'replaced'
        else inboxStatus = 'available'
      }
    }
  }
  const status: ProjectStatus = row.status !== 'active'
    ? row.status as ProjectStatus
    : directoryStatus === 'available' ? 'active' : directoryStatus
  return {
    projectId: row.project_id,
    spaceId: row.space_id,
    name: row.name,
    displayName: row.display_name,
    status,
    directoryRef: row.directory_ref,
    directoryName: metadata.directoryName ?? (row.directory_real === null ? null : basename(row.directory_real)),
    directoryStatus,
    directoryAccess: metadata.access,
    directoryWritable,
    inboxRef: row.inbox_ref,
    inboxName: metadata.inboxName ?? (metadata.inboxReal === null ? null : basename(metadata.inboxReal)),
    inboxStatus,
    bindingVersion: row.binding_version,
    nativeWorkspaceId: row.native_workspace_id,
    knowledgeRef: row.knowledge_ref,
    externalRefs: metadata.externalRefs,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
