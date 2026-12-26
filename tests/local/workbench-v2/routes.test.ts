import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createWorkbenchV2Service } from '../../../server/workbench-v2/service.ts'
import { handleV2Route } from '../../../server/workbench-v2/routes.ts'

function bodyOf(result: any): any {
  assert.ok(result, 'route should be handled')
  assert.equal(result.status, 200)
  return result.body
}

test('V2 project, grant, material and session routes work on one isolated space', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'no996-v2-routes-'))
  const spaceDir = join(root, 'spaces', 'space-a')
  const workspace = join(spaceDir, 'workspace')
  const business = join(spaceDir, 'workbench')
  mkdirSync(workspace, { recursive: true })
  mkdirSync(join(workspace, '资料'), { recursive: true })
  writeFileSync(join(workspace, '资料', '产品手册.md'), '青杯 500ml 产品手册。MIDDLE_SECRET_731 只在正文中段。杯盖可拆洗。\n')
  const service = createWorkbenchV2Service({ businessRoot: business, spaceId: 'space-a' })
  t.after(() => {
    service.close()
    rmSync(root, { recursive: true, force: true })
  })
  const oldVerified = process.env.NO996_WORKBENCH_ISOLATION_VERIFIED
  process.env.NO996_WORKBENCH_ISOLATION_VERIFIED = 'true'
  t.after(() => {
    if (oldVerified === undefined) delete process.env.NO996_WORKBENCH_ISOLATION_VERIFIED
    else process.env.NO996_WORKBENCH_ISOLATION_VERIFIED = oldVerified
  })
  const call = async (path: string, body?: unknown) => handleV2Route({
    method: body === undefined ? 'GET' : 'POST', path, body, service,
  })

  const status = bodyOf(await call('/local/v1/v2/catalog/status'))
  assert.equal(status.spaceId, 'space-a')
  assert.equal(status.catalog.schemaVersion, 1)

  const preview = bodyOf(await call('/local/v1/v2/projects/preview', {
    kind: 'create-new', requestId: 'req-1', name: '春季新品发布', parentPath: workspace, inbox: true,
  }))
  assert.equal(preview.ok, true)
  assert.equal(preview.preview.directory.willCreate, true)
  const confirmed = bodyOf(await call('/local/v1/v2/projects/confirm', {
    previewId: preview.preview.previewId, requestId: 'req-1', previewVersion: preview.preview.previewVersion,
  }))
  assert.equal(confirmed.ok, true)
  const project = confirmed.project
  assert.equal(project.displayName, '春季新品发布')
  assert.equal(JSON.stringify(project).includes(root), false, 'browser view must not leak absolute paths')

  const added = bodyOf(await call('/local/v1/v2/grants/add', {
    projectId: project.projectId, kind: 'additional', path: join(workspace, '资料'),
  }))
  assert.equal(added.ok, true)
  const listed = bodyOf(await call('/local/v1/v2/grants/files', { projectId: project.projectId }))
  assert.equal(listed.ok, true)
  const manual = listed.files.find((file: any) => file.filename === '产品手册.md')
  assert.equal(manual.status, 'pending')
  assert.equal(JSON.stringify(listed).includes('MIDDLE_SECRET_731'), false, 'classification exposes only bounded first/last edges, not middle text')
  const confirmedFiles = bodyOf(await call('/local/v1/v2/grants/confirm', {
    projectId: project.projectId,
    selections: [{ sourceId: manual.sourceId, category: 'product' }],
    confirmed: true,
  }))
  assert.equal(confirmedFiles.ok, true)
  assert.equal(confirmedFiles.indexed, 1)
  const index = bodyOf(await call('/local/v1/v2/grants/index', { projectId: project.projectId }))
  assert.equal(index.ok, true)
  assert.equal(index.items.length, 1)
  assert.equal(index.items[0].category, 'product')

  const registered = bodyOf(await call('/local/v1/v2/sessions/register', {
    sessionId: 'sess-lead', use: 'project-lead', source: 'test', projectId: project.projectId,
  }))
  assert.equal(registered.ok, true)
  const resolved = bodyOf(await call('/local/v1/v2/sessions/resolve', { sessionId: 'sess-lead', expectedUse: 'project-lead' }))
  assert.equal(resolved.allowed, false, 'HTTP route has no native verifier, so it must not claim the session is usable')
  assert.equal(resolved.session?.sessionId, 'sess-lead')
  // Simulate a previously completed official native verification. The HTTP
  // route itself never upgrades this flag.
  service.catalog.run("UPDATE sessions SET verification = 'verified' WHERE space_id = ? AND session_id = ?", 'space-a', 'sess-lead')
  const bound = bodyOf(await call('/local/v1/v2/sessions/bind', {
    sessionId: 'sess-lead', use: 'project-lead', projectId: project.projectId, bindingVersion: 0,
  }))
  assert.equal(bound.ok, true)
  const location = bodyOf(await call('/local/v1/v2/sessions/location', {
    use: 'project-lead', projectId: project.projectId,
  }))
  assert.equal(location.ok, true)
  assert.equal(location.kind, 'cwd')
  assert.equal('cwdReal' in location, false, 'absolute execution path stays backend-only')
  assert.equal(typeof location.cwdRef, 'string')
  const ordinary = bodyOf(await call('/local/v1/v2/sessions/location', { use: 'ordinary' }))
  assert.equal(ordinary.ok, false)
  assert.equal(ordinary.code, 'DEFAULT_LOCATION_NOT_APPROVED')
})
