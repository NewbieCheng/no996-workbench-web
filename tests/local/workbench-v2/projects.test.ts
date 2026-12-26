import assert from 'node:assert/strict'
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync,
  rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, parse as parsePath, sep } from 'node:path'
import test from 'node:test'
import { openCatalog, type WorkbenchCatalog } from '../../../server/workbench-v2/catalog.ts'
import { checkProjectPath } from '../../../server/workbench-v2/project-paths.ts'
import {
  ProjectServiceError,
  createProjectService,
  type PreviewProjectInput,
  type ProjectService,
} from '../../../server/workbench-v2/projects.ts'

const NOW = new Date('2026-12-25T14:00:00.000Z')

interface SpaceFixture {
  readonly dataRoot: string
  readonly spaceRoot: string
  readonly businessRoot: string
  readonly workspaceRoot: string
  readonly catalog: WorkbenchCatalog
  readonly service: ProjectService
  readonly generatedIds: string[]
}

function makeDataRoot(): string {
  return mkdtempSync(join(tmpdir(), 'no996-projects-'))
}

function createSpace(dataRoot: string, spaceId: string): SpaceFixture {
  const spaceRoot = join(dataRoot, 'spaces', spaceId)
  const businessRoot = join(spaceRoot, 'workbench')
  const workspaceRoot = join(spaceRoot, 'workspace')
  mkdirSync(workspaceRoot, { recursive: true })
  mkdirSync(join(spaceRoot, 'dsh-home'), { recursive: true })
  mkdirSync(join(spaceRoot, 'state'), { recursive: true })
  const catalog = openCatalog({ businessRoot, spaceId, now: () => NOW })
  const generatedIds: string[] = []
  const service = createProjectService({
    catalog,
    spaceId,
    now: () => NOW,
    idFactory: () => {
      const id = `prj-${spaceId}-${generatedIds.length + 1}`
      generatedIds.push(id)
      return id
    },
  })
  return { dataRoot, spaceRoot, businessRoot, workspaceRoot, catalog, service, generatedIds }
}

function cleanup(t: { after(fn: () => void): void }, dataRoot: string, spaces: readonly SpaceFixture[]): void {
  t.after(() => {
    for (const space of spaces) space.catalog.close()
    rmSync(dataRoot, { recursive: true, force: true })
  })
}

function counts(catalog: WorkbenchCatalog): { projects: number; grants: number; previews: number } {
  const one = (table: string): number => catalog.get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)?.n ?? 0
  return { projects: one('projects'), grants: one('project_grants'), previews: one('project_previews') }
}

function previewAndConfirm(service: ProjectService, input: PreviewProjectInput) {
  const preview = service.previewProject(input)
  const confirmed = service.confirmProject({
    previewId: preview.previewId,
    requestId: preview.requestId,
    previewVersion: preview.previewVersion,
  })
  return { preview, confirmed }
}

function isCode(code: string) {
  return (error: unknown): boolean => error instanceof ProjectServiceError && error.code === code
}

test('consultation and cancel write no project/grant/directory; confirm is idempotent and read stays sanitized', (t) => {
  const dataRoot = makeDataRoot()
  const space = createSpace(dataRoot, 'space-a')
  cleanup(t, dataRoot, [space])
  const existing = join(space.workspaceRoot, 'existing')
  mkdirSync(existing)
  const canonical = realpathSync.native(existing)

  // Consultation: no service call, no rows, no filesystem change.
  assert.deepEqual(counts(space.catalog), { projects: 0, grants: 0, previews: 0 })
  assert.deepEqual(readdirSync(space.workspaceRoot), ['existing'])

  const input: PreviewProjectInput = {
    requestId: 'req-adopt-1',
    kind: 'adopt-existing',
    name: '春季新品发布',
    directoryPath: existing,
    nativeWorkspaceId: 'ws-north',
    knowledgeRef: 'lib-brand',
    externalRefs: [{ type: 'video-project', id: 'video-1' }],
  }
  const preview = space.service.previewProject(input)
  assert.equal(preview.status, 'pending')
  assert.equal(preview.directory.exists, true)
  assert.equal(preview.directory.willCreate, false)
  assert.match(preview.directory.ref, /^dir-/)
  assert.equal(preview.inbox.mode, 'none')
  assert.equal(JSON.stringify(preview).includes(existing), false)
  assert.equal(JSON.stringify(preview).includes(dataRoot), false)

  // Cancel means simply not confirming: only the preview snapshot exists.
  assert.deepEqual(counts(space.catalog), { projects: 0, grants: 0, previews: 1 })
  assert.deepEqual(readdirSync(space.workspaceRoot), ['existing'])

  assert.throws(
    () => space.service.confirmProject({ previewId: preview.previewId, requestId: 'wrong-request', previewVersion: 1 }),
    isCode('PREVIEW_REQUEST_MISMATCH'),
  )
  assert.throws(
    () => space.service.confirmProject({ previewId: preview.previewId, requestId: preview.requestId, previewVersion: 2 }),
    isCode('PREVIEW_VERSION_CONFLICT'),
  )
  assert.throws(
    () => space.service.confirmProject({ previewId: 'prv-missing', requestId: preview.requestId, previewVersion: 1 }),
    isCode('PREVIEW_NOT_FOUND'),
  )
  assert.equal(counts(space.catalog).projects, 0)

  const first = space.service.confirmProject({
    previewId: preview.previewId, requestId: preview.requestId, previewVersion: preview.previewVersion,
  })
  assert.equal(first.alreadyConfirmed, false)
  assert.deepEqual(first.created, { projectDirectory: false, inboxDirectory: false })
  assert.equal(first.project.projectId, 'prj-space-a-1')
  assert.equal(first.project.status, 'active')
  assert.equal(first.project.directoryStatus, 'available')
  assert.equal(first.project.directoryRef, preview.directory.ref)
  assert.equal(first.project.bindingVersion, 1)
  assert.equal(first.project.nativeWorkspaceId, 'ws-north')
  assert.equal(first.project.knowledgeRef, 'lib-brand')
  assert.deepEqual(first.project.externalRefs, [{ type: 'video-project', id: 'video-1' }])

  const read = space.service.readProject({ projectId: first.project.projectId })
  assert.equal(read.projectId, first.project.projectId)
  assert.equal(read.name, '春季新品发布')
  assert.equal(JSON.stringify(read).includes(existing), false)
  assert.equal(JSON.stringify(read).includes(dataRoot), false)

  const row = space.catalog.get<Record<string, unknown>>('SELECT * FROM projects WHERE project_id=?', read.projectId)
  assert.equal(row?.space_id, 'space-a')
  assert.equal(row?.directory_real, canonical)
  assert.equal(row?.directory_ref, preview.directory.ref)
  const grant = space.catalog.get<Record<string, unknown>>('SELECT * FROM project_grants WHERE project_id=?', read.projectId)
  assert.equal(grant?.kind, 'main')
  assert.equal(grant?.status, 'active')
  assert.equal(grant?.path_ref, preview.directory.ref)
  assert.equal(grant?.path_real, canonical)
  assert.equal(grant?.inbox_ref, null)

  const again = space.service.confirmProject({
    previewId: preview.previewId, requestId: preview.requestId, previewVersion: preview.previewVersion,
  })
  assert.equal(again.alreadyConfirmed, true)
  assert.equal(again.project.projectId, read.projectId)
  assert.equal(space.generatedIds.length, 1)
  assert.deepEqual(counts(space.catalog), { projects: 1, grants: 1, previews: 1 })
  assert.equal(space.service.listProjects().length, 1)
})

test('same requestId is idempotent for identical content and conflicts for different content', (t) => {
  const dataRoot = makeDataRoot()
  const space = createSpace(dataRoot, 'space-a')
  cleanup(t, dataRoot, [space])
  const dirA = join(space.workspaceRoot, 'a')
  const dirB = join(space.workspaceRoot, 'b')
  mkdirSync(dirA)
  mkdirSync(dirB)

  const input: PreviewProjectInput = { requestId: 'req-same', kind: 'adopt-existing', name: '项目甲', directoryPath: dirA }
  const first = space.service.previewProject(input)
  const repeated = space.service.previewProject({ ...input })
  assert.equal(repeated.previewId, first.previewId)
  assert.equal(repeated.previewVersion, 1)
  assert.equal(counts(space.catalog).previews, 1)

  assert.throws(
    () => space.service.previewProject({ ...input, name: '项目乙' }),
    isCode('REQUEST_CONFLICT'),
  )
  assert.throws(
    () => space.service.previewProject({ ...input, directoryPath: dirB }),
    isCode('REQUEST_CONFLICT'),
  )
  assert.equal(counts(space.catalog).previews, 1)

  const confirmed = space.service.confirmProject({
    previewId: first.previewId, requestId: first.requestId, previewVersion: first.previewVersion,
  })
  const afterConfirm = space.service.previewProject(input)
  assert.equal(afterConfirm.status, 'confirmed')
  assert.equal(afterConfirm.projectId, confirmed.project.projectId)
  assert.deepEqual(counts(space.catalog), { projects: 1, grants: 1, previews: 1 })
})

test('same project name in two spaces gets different IDs; rename keeps references and cross-space IDs are refused', (t) => {
  const dataRoot = makeDataRoot()
  const north = createSpace(dataRoot, 'space-north')
  const south = createSpace(dataRoot, 'space-south')
  cleanup(t, dataRoot, [north, south])
  const northDir = join(north.workspaceRoot, '春季新品发布')
  const southDir = join(south.workspaceRoot, '春季新品发布')
  mkdirSync(northDir)
  mkdirSync(southDir)

  const northProject = previewAndConfirm(north.service, {
    requestId: 'req-north', kind: 'adopt-existing', name: '春季新品发布', directoryPath: northDir,
  }).confirmed.project
  const southProject = previewAndConfirm(south.service, {
    requestId: 'req-south', kind: 'adopt-existing', name: '春季新品发布', directoryPath: southDir,
  }).confirmed.project
  assert.equal(northProject.name, southProject.name)
  assert.notEqual(northProject.projectId, southProject.projectId)
  assert.equal(north.service.listProjects().length, 1)
  assert.equal(south.service.listProjects().length, 1)
  assert.equal(south.service.listProjects()[0].projectId, southProject.projectId)

  // A foreign-space ID is indistinguishable from a missing ID and cannot be mutated.
  assert.throws(() => south.service.readProject({ projectId: northProject.projectId }), isCode('PROJECT_NOT_FOUND'))
  assert.throws(
    () => south.service.renameProject({ projectId: northProject.projectId, displayName: '越权改名' }),
    isCode('PROJECT_NOT_FOUND'),
  )
  assert.throws(
    () => south.service.relocateProject({ projectId: northProject.projectId, directoryPath: southDir }),
    isCode('PROJECT_NOT_FOUND'),
  )
  const forged = south.service.verifyProjectBinding({ projectId: northProject.projectId })
  assert.equal(forged.ok, false)
  if (!forged.ok) assert.equal(forged.code, 'PROJECT_NOT_FOUND')
  const wrongSpace = north.service.verifyProjectBinding({ projectId: northProject.projectId, spaceId: 'space-south' })
  assert.equal(wrongSpace.ok, false)
  if (!wrongSpace.ok) assert.equal(wrongSpace.code, 'SPACE_MISMATCH')

  // A directory belonging to another space cannot be adopted.
  assert.throws(
    () => north.service.previewProject({
      requestId: 'req-cross', kind: 'adopt-existing', name: '越界', directoryPath: southDir,
    }),
    isCode('PATH_CROSS_SPACE'),
  )
  assert.equal(counts(north.catalog).projects, 1)

  const renamed = north.service.renameProject({
    projectId: northProject.projectId, displayName: '北岸春季新品发布', expectedBindingVersion: 1,
  })
  assert.equal(renamed.projectId, northProject.projectId)
  assert.equal(renamed.name, '春季新品发布')
  assert.equal(renamed.displayName, '北岸春季新品发布')
  assert.equal(renamed.directoryRef, northProject.directoryRef)
  assert.equal(renamed.bindingVersion, 2)
  assert.equal(north.service.readProject({ projectId: northProject.projectId }).displayName, '北岸春季新品发布')
  assert.equal(south.service.readProject({ projectId: southProject.projectId }).displayName, '春季新品发布')
  const grant = north.catalog.get<Record<string, unknown>>(
    'SELECT * FROM project_grants WHERE project_id=?', northProject.projectId,
  )
  assert.equal(grant?.path_ref, northProject.directoryRef)
  assert.throws(
    () => north.service.renameProject({ projectId: northProject.projectId, displayName: '旧版本改名', expectedBindingVersion: 1 }),
    isCode('BINDING_VERSION_CONFLICT'),
  )
})

test('create-new writes only after confirm; inbox is created only when explicitly requested; existing targets are never overwritten', (t) => {
  const dataRoot = makeDataRoot()
  const space = createSpace(dataRoot, 'space-a')
  cleanup(t, dataRoot, [space])
  const target = join(space.workspaceRoot, '春季新品发布')

  const withoutInbox = space.service.previewProject({
    requestId: 'req-new-1', kind: 'create-new', name: '春季新品发布', parentPath: space.workspaceRoot, inbox: false,
  })
  assert.equal(withoutInbox.kind, 'create-new')
  assert.equal(withoutInbox.directory.exists, false)
  assert.equal(withoutInbox.directory.willCreate, true)
  assert.equal(withoutInbox.inbox.mode, 'none')
  assert.equal(existsSync(target), false)
  assert.equal(existsSync(join(target, '收集箱')), false)
  assert.deepEqual(counts(space.catalog), { projects: 0, grants: 0, previews: 1 })

  const first = space.service.confirmProject({
    previewId: withoutInbox.previewId, requestId: withoutInbox.requestId, previewVersion: 1,
  })
  assert.deepEqual(first.created, { projectDirectory: true, inboxDirectory: false })
  assert.equal(existsSync(target), true)
  assert.equal(existsSync(join(target, '收集箱')), false)
  assert.equal(first.project.inboxStatus, 'none')
  assert.equal(first.project.inboxRef, null)

  const targetWithInbox = join(space.workspaceRoot, '带收集箱')
  const withInbox = space.service.previewProject({
    requestId: 'req-new-2', kind: 'create-new', name: '带收集箱', parentPath: space.workspaceRoot, inbox: true,
  })
  assert.equal(withInbox.inbox.mode, 'create')
  assert.equal(withInbox.inbox.willCreate, true)
  assert.match(withInbox.inbox.ref ?? '', /^inb-/)
  assert.equal(existsSync(targetWithInbox), false)
  assert.equal(existsSync(join(targetWithInbox, '收集箱')), false)

  const second = space.service.confirmProject({
    previewId: withInbox.previewId, requestId: withInbox.requestId, previewVersion: 1,
  })
  assert.deepEqual(second.created, { projectDirectory: true, inboxDirectory: true })
  assert.equal(existsSync(targetWithInbox), true)
  assert.equal(existsSync(join(targetWithInbox, '收集箱')), true)
  assert.equal(second.project.inboxStatus, 'available')
  assert.equal(second.project.inboxRef, withInbox.inbox.ref)
  assert.equal(JSON.stringify(second.project).includes(targetWithInbox), false)
  const grant = space.catalog.get<Record<string, unknown>>(
    'SELECT * FROM project_grants WHERE project_id=?', second.project.projectId,
  )
  assert.equal(grant?.inbox_ref, withInbox.inbox.ref)
  assert.equal(grant?.path_real, realpathSync.native(targetWithInbox))
  assert.equal(grant?.path_ref, second.project.directoryRef)

  // An existing directory is refused, not adopted or overwritten.
  writeFileSync(join(target, 'keep.txt'), 'keep')
  assert.throws(
    () => space.service.previewProject({
      requestId: 'req-new-3', kind: 'create-new', name: '春季新品发布', parentPath: space.workspaceRoot,
    }),
    isCode('PATH_ALREADY_EXISTS'),
  )
  assert.equal(readFileSync(join(target, 'keep.txt'), 'utf8'), 'keep')

  // Existing inbox directory: implicit creation is refused, explicit reuse works.
  const existing = join(space.workspaceRoot, '已有输入')
  mkdirSync(existing)
  mkdirSync(join(existing, '收集箱'))
  assert.throws(
    () => space.service.previewProject({
      requestId: 'req-new-4', kind: 'adopt-existing', name: '已有输入', directoryPath: existing, inbox: true,
    }),
    isCode('INBOX_ALREADY_EXISTS'),
  )
  const reuse = previewAndConfirm(space.service, {
    requestId: 'req-new-5', kind: 'adopt-existing', name: '已有输入', directoryPath: existing,
    inboxPath: join(existing, '收集箱'),
  })
  assert.equal(reuse.preview.inbox.mode, 'existing')
  assert.equal(reuse.preview.inbox.willCreate, false)
  assert.equal(reuse.confirmed.project.inboxStatus, 'available')
})

test('replacing the previewed directory with a junction or a fresh same-name directory is refused on confirm', (t) => {
  const dataRoot = makeDataRoot()
  const north = createSpace(dataRoot, 'space-north')
  const south = createSpace(dataRoot, 'space-south')
  cleanup(t, dataRoot, [north, south])
  const other = join(north.workspaceRoot, 'other')
  mkdirSync(other)

  // Replace with a junction to another directory inside the workspace.
  const linked = join(north.workspaceRoot, 'linked')
  mkdirSync(linked)
  const linkPreview = north.service.previewProject({
    requestId: 'req-link', kind: 'adopt-existing', name: '联接替换', directoryPath: linked,
  })
  renameSync(linked, join(north.workspaceRoot, 'linked-old'))
  symlinkSync(other, linked, process.platform === 'win32' ? 'junction' : 'dir')
  assert.throws(
    () => north.service.confirmProject({
      previewId: linkPreview.previewId, requestId: linkPreview.requestId, previewVersion: 1,
    }),
    isCode('PATH_LINK'),
  )
  assert.equal(counts(north.catalog).projects, 0)

  // Replace with a real but different directory at the same path.
  const swapped = join(north.workspaceRoot, 'swapped')
  mkdirSync(swapped)
  const swapPreview = north.service.previewProject({
    requestId: 'req-swap', kind: 'adopt-existing', name: '目录替换', directoryPath: swapped,
  })
  renameSync(swapped, join(north.workspaceRoot, 'swapped-old'))
  mkdirSync(swapped)
  assert.throws(
    () => north.service.confirmProject({
      previewId: swapPreview.previewId, requestId: swapPreview.requestId, previewVersion: 1,
    }),
    isCode('DIRECTORY_REPLACED'),
  )
  assert.equal(counts(north.catalog).projects, 0)

  // A junction that leaves the space is refused at preview time.
  mkdirSync(join(south.workspaceRoot, 'elsewhere'))
  const escaped = join(north.workspaceRoot, 'escaped')
  symlinkSync(join(south.workspaceRoot, 'elsewhere'), escaped, process.platform === 'win32' ? 'junction' : 'dir')
  assert.throws(
    () => north.service.previewProject({
      requestId: 'req-escape', kind: 'adopt-existing', name: '越界联接', directoryPath: escaped,
    }),
    isCode('PATH_CROSS_SPACE'),
  )
})

test('moved directory is reported missing, a same-name substitute is not guessed, and relocation keeps the ID', (t) => {
  const dataRoot = makeDataRoot()
  const space = createSpace(dataRoot, 'space-a')
  cleanup(t, dataRoot, [space])
  const original = join(space.workspaceRoot, '春季新品发布')
  mkdirSync(original)
  writeFileSync(join(original, 'plan.txt'), 'v1')
  const project = previewAndConfirm(space.service, {
    requestId: 'req-move', kind: 'adopt-existing', name: '春季新品发布', directoryPath: original,
  }).confirmed.project

  const moved = join(space.workspaceRoot, '归档', '春季新品发布')
  mkdirSync(join(space.workspaceRoot, '归档'))
  renameSync(original, moved)

  const missing = space.service.readProject({ projectId: project.projectId })
  assert.equal(missing.status, 'missing')
  assert.equal(missing.directoryStatus, 'missing')
  assert.equal(missing.directoryRef, project.directoryRef)
  assert.equal(missing.bindingVersion, 1)
  const missingBinding = space.service.verifyProjectBinding({ projectId: project.projectId })
  assert.equal(missingBinding.ok, false)
  if (!missingBinding.ok) assert.equal(missingBinding.code, 'DIRECTORY_MISSING')

  // A new directory at the old path is not the original project directory.
  mkdirSync(original)
  const substituted = space.service.readProject({ projectId: project.projectId })
  assert.equal(substituted.status, 'replaced')
  assert.equal(substituted.directoryStatus, 'replaced')

  assert.throws(
    () => space.service.relocateProject({ projectId: project.projectId, directoryPath: join(space.workspaceRoot, 'not-there') }),
    isCode('PATH_NOT_FOUND'),
  )
  assert.equal(space.service.readProject({ projectId: project.projectId }).bindingVersion, 1)

  const relocated = space.service.relocateProject({
    projectId: project.projectId, directoryPath: moved, expectedBindingVersion: 1,
  })
  assert.equal(relocated.projectId, project.projectId)
  assert.equal(relocated.name, '春季新品发布')
  assert.equal(relocated.displayName, '春季新品发布')
  assert.notEqual(relocated.directoryRef, project.directoryRef)
  assert.equal(relocated.bindingVersion, 2)
  assert.equal(relocated.status, 'active')
  assert.equal(relocated.directoryStatus, 'available')
  assert.equal(readFileSync(join(moved, 'plan.txt'), 'utf8'), 'v1')

  const grants = space.catalog.all<Record<string, unknown>>(
    'SELECT * FROM project_grants WHERE project_id=? ORDER BY grant_version', project.projectId,
  )
  assert.equal(grants.length, 2)
  assert.equal(grants[0].status, 'revoked')
  assert.equal(grants[0].path_ref, project.directoryRef)
  assert.equal(grants[1].status, 'active')
  assert.equal(grants[1].path_ref, relocated.directoryRef)
  assert.equal(grants[1].path_real, realpathSync.native(moved))

  assert.equal(
    space.service.verifyProjectBinding({
      projectId: project.projectId, bindingVersion: 2, directoryRef: relocated.directoryRef,
    }).ok,
    true,
  )
  const stale = space.service.verifyProjectBinding({ projectId: project.projectId, bindingVersion: 1 })
  assert.equal(stale.ok, false)
  if (!stale.ok) assert.equal(stale.code, 'BINDING_VERSION_CONFLICT')

  const renamed = space.service.renameProject({ projectId: project.projectId, displayName: '春季新品发布·重定位' })
  assert.equal(renamed.projectId, project.projectId)
  assert.equal(renamed.directoryRef, relocated.directoryRef)
  assert.equal(renamed.bindingVersion, 3)

  // A directory already bound to another active project cannot be taken over.
  const second = join(space.workspaceRoot, '第二项目')
  mkdirSync(second)
  const secondProject = previewAndConfirm(space.service, {
    requestId: 'req-second', kind: 'adopt-existing', name: '第二项目', directoryPath: second,
  }).confirmed.project
  assert.throws(
    () => space.service.relocateProject({ projectId: secondProject.projectId, directoryPath: moved }),
    isCode('DIRECTORY_IN_USE'),
  )
})

test('path policy rejects traversal, internal data roots, other spaces, links and read-only writes; create check writes nothing', (t) => {
  const dataRoot = makeDataRoot()
  const north = createSpace(dataRoot, 'space-north')
  const south = createSpace(dataRoot, 'space-south')
  cleanup(t, dataRoot, [north, south])
  const options = { businessRoot: north.businessRoot, spaceId: 'space-north' }

  const expectFailure = (path: unknown, code: string, extra: { access?: 'read' | 'write'; mode?: 'existing' | 'create' } = {}) => {
    const result = checkProjectPath(path, { ...options, ...extra })
    assert.equal(result.ok, false, `expected ${code}`)
    if (!result.ok) {
      assert.equal(result.code, code)
      assert.equal(result.canonicalPath, null)
      assert.equal(result.message.includes(dataRoot), false)
    }
  }

  expectFailure('relative/dir', 'PATH_NOT_ABSOLUTE')
  expectFailure('\\\\server\\share\\dir', 'PATH_UNSAFE')
  expectFailure(join(north.workspaceRoot, 'a') + `${sep}..${sep}b`, 'PATH_TRAVERSAL')
  expectFailure(parsePath(homedir()).root, 'PATH_ROOT_FORBIDDEN')
  expectFailure(homedir(), 'PATH_HOME_FORBIDDEN')
  expectFailure(join(dataRoot, '.spaces-registry.json'), 'PATH_RESERVED')
  expectFailure(join(north.spaceRoot, 'dsh-home'), 'PATH_RESERVED')
  expectFailure(join(north.spaceRoot, 'workbench'), 'PATH_INTERNAL')
  expectFailure(join(north.spaceRoot, 'state'), 'PATH_INTERNAL')
  expectFailure(join(dataRoot, 'spaces'), 'PATH_INTERNAL')
  expectFailure(dataRoot, 'PATH_INTERNAL')
  expectFailure(join(south.spaceRoot, 'workspace', 'elsewhere'), 'PATH_CROSS_SPACE')

  const workspaceRootCheck = checkProjectPath(north.workspaceRoot, { ...options, access: 'write' })
  assert.equal(workspaceRootCheck.ok, true)
  if (workspaceRootCheck.ok) assert.equal(workspaceRootCheck.canonicalPath, realpathSync.native(north.workspaceRoot))

  const real = join(north.workspaceRoot, 'real')
  mkdirSync(real)
  const inside = checkProjectPath(real, { ...options, access: 'read' })
  assert.equal(inside.ok, true)
  if (inside.ok) {
    assert.equal(inside.canonicalPath, realpathSync.native(real))
    assert.equal(inside.writable, true)
  }

  const linkedInside = join(north.workspaceRoot, 'linked-inside')
  symlinkSync(real, linkedInside, process.platform === 'win32' ? 'junction' : 'dir')
  expectFailure(linkedInside, 'PATH_LINK')
  const linkedOutside = join(north.workspaceRoot, 'linked-outside')
  symlinkSync(join(south.spaceRoot, 'workspace'), linkedOutside, process.platform === 'win32' ? 'junction' : 'dir')
  expectFailure(linkedOutside, 'PATH_CROSS_SPACE')

  const planned = join(north.workspaceRoot, 'planned')
  const createdCheck = checkProjectPath(planned, { ...options, mode: 'create' })
  assert.equal(createdCheck.ok, true)
  if (createdCheck.ok) {
    assert.equal(createdCheck.exists, false)
    assert.equal(createdCheck.canonicalPath, join(realpathSync.native(north.workspaceRoot), 'planned'))
  }
  assert.equal(existsSync(planned), false)
  expectFailure(real, 'PATH_ALREADY_EXISTS', { mode: 'create' })

  const file = join(north.workspaceRoot, 'file.txt')
  writeFileSync(file, 'x')
  expectFailure(file, 'PATH_NOT_DIRECTORY')

  const readOnly = join(north.workspaceRoot, 'readonly')
  mkdirSync(readOnly)
  chmodSync(readOnly, 0o555)
  try {
    const readable = checkProjectPath(readOnly, { ...options, access: 'read' })
    assert.equal(readable.ok, true)
    if (readable.ok) assert.equal(readable.writable, false)
    expectFailure(readOnly, 'PATH_NOT_WRITABLE', { access: 'write' })
  } finally {
    chmodSync(readOnly, 0o755)
  }
})

test('explicitly selected external ordinary directories are allowed, while unsafe external paths and links are refused', (t) => {
  const dataRoot = makeDataRoot()
  const externalRoot = mkdtempSync(join(tmpdir(), 'no996-external-'))
  const space = createSpace(dataRoot, 'space-a')
  t.after(() => {
    space.catalog.close()
    rmSync(dataRoot, { recursive: true, force: true })
    rmSync(externalRoot, { recursive: true, force: true })
  })
  const options = { businessRoot: space.businessRoot, spaceId: 'space-a' }
  const externalProject = join(externalRoot, '客户外部项目')
  mkdirSync(externalProject)

  const checked = checkProjectPath(externalProject, { ...options, access: 'write' })
  assert.equal(checked.ok, true)
  if (checked.ok) {
    assert.equal(checked.canonicalPath, realpathSync.native(externalProject))
    assert.equal(checked.exists, true)
    assert.equal(checked.writable, true)
  }

  const adopted = previewAndConfirm(space.service, {
    requestId: 'req-external-adopt', kind: 'adopt-existing', name: '外部客户项目', directoryPath: externalProject,
  })
  assert.equal(adopted.confirmed.project.directoryStatus, 'available')
  assert.equal(adopted.confirmed.project.directoryWritable, true)
  const row = space.catalog.get<Record<string, unknown>>(
    'SELECT directory_real, directory_ref FROM projects WHERE project_id=?', adopted.confirmed.project.projectId,
  )
  assert.equal(row?.directory_real, realpathSync.native(externalProject))
  assert.equal(row?.directory_ref, adopted.confirmed.project.directoryRef)
  assert.equal(JSON.stringify(adopted.confirmed.project).includes(externalRoot), false)

  // Explicitly choosing an external parent may create a new project and inbox.
  const created = previewAndConfirm(space.service, {
    requestId: 'req-external-new', kind: 'create-new', name: '外部代建', parentPath: externalRoot, inbox: true,
  })
  assert.deepEqual(created.confirmed.created, { projectDirectory: true, inboxDirectory: true })
  assert.equal(existsSync(join(externalRoot, '外部代建', '收集箱')), true)
  assert.equal(created.confirmed.project.directoryStatus, 'available')

  const expectFailure = (path: unknown, code: string, access: 'read' | 'write' = 'write') => {
    const result = checkProjectPath(path, { ...options, access })
    assert.equal(result.ok, false, `expected ${code}`)
    if (!result.ok) assert.equal(result.code, code)
  }
  expectFailure(parsePath(externalRoot).root, 'PATH_ROOT_FORBIDDEN')
  expectFailure(homedir(), 'PATH_HOME_FORBIDDEN')
  expectFailure(realpathSync.native(join(dataRoot, '..')), 'PATH_UNSAFE')
  expectFailure(join(externalRoot, 'missing'), 'PATH_NOT_FOUND')
  const externalFile = join(externalRoot, 'notes.txt')
  writeFileSync(externalFile, 'x')
  expectFailure(externalFile, 'PATH_NOT_DIRECTORY')

  const externalLink = join(externalRoot, 'external-link')
  symlinkSync(externalProject, externalLink, process.platform === 'win32' ? 'junction' : 'dir')
  expectFailure(externalLink, 'PATH_LINK')
  expectFailure(join(externalLink, 'nested'), 'PATH_LINK')

  const linkToInternal = join(externalRoot, 'link-to-internal')
  symlinkSync(space.businessRoot, linkToInternal, process.platform === 'win32' ? 'junction' : 'dir')
  expectFailure(linkToInternal, 'PATH_INTERNAL')

  const externalReadOnly = join(externalRoot, 'readonly')
  mkdirSync(externalReadOnly)
  chmodSync(externalReadOnly, 0o555)
  try {
    const readable = checkProjectPath(externalReadOnly, { ...options, access: 'read' })
    assert.equal(readable.ok, true)
    if (readable.ok) assert.equal(readable.writable, false)
    expectFailure(externalReadOnly, 'PATH_NOT_WRITABLE')
  } finally {
    chmodSync(externalReadOnly, 0o755)
  }
})

test('injected inbox creation failure returns partial needs-review state and never registers a project', (t) => {
  const dataRoot = makeDataRoot()
  const space = createSpace(dataRoot, 'space-a')
  cleanup(t, dataRoot, [space])
  const target = join(space.workspaceRoot, '部分创建')
  const failing = createProjectService({
    catalog: space.catalog,
    spaceId: 'space-a',
    now: () => NOW,
    idFactory: () => 'prj-partial',
    fsOps: {
      mkdir: (path) => {
        if (path.endsWith('收集箱')) throw new Error('injected mkdir failure')
        mkdirSync(path)
      },
    },
  })
  const preview = failing.previewProject({
    requestId: 'req-partial', kind: 'create-new', name: '部分创建', parentPath: space.workspaceRoot, inbox: true,
  })
  assert.equal(existsSync(target), false)

  let error: unknown
  try {
    failing.confirmProject({ previewId: preview.previewId, requestId: preview.requestId, previewVersion: 1 })
  } catch (caught) {
    error = caught
  }
  assert.ok(error instanceof ProjectServiceError)
  assert.equal(error.code, 'PROJECT_CREATE_PARTIAL')
  assert.deepEqual(error.partial, {
    previewId: preview.previewId,
    projectDirectoryCreated: true,
    inboxDirectoryCreated: false,
    projectRegistered: false,
    needsReview: true,
  })
  assert.equal(existsSync(target), true)
  assert.equal(existsSync(join(target, '收集箱')), false)
  assert.deepEqual(counts(space.catalog), { projects: 0, grants: 0, previews: 1 })
  const row = space.catalog.get<Record<string, unknown>>(
    'SELECT status FROM project_previews WHERE preview_id=?', preview.previewId,
  )
  assert.equal(row?.status, 'needs-review')

  assert.throws(
    () => failing.confirmProject({ previewId: preview.previewId, requestId: preview.requestId, previewVersion: 1 }),
    (caught: unknown) => caught instanceof ProjectServiceError
      && caught.code === 'PROJECT_NEEDS_REVIEW'
      && caught.partial?.projectDirectoryCreated === true
      && caught.partial?.inboxDirectoryCreated === false,
  )
  assert.equal(counts(space.catalog).projects, 0)
})
