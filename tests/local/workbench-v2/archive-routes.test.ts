import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createWorkbenchV2Service } from '../../../server/workbench-v2/service.ts'
import { handleV2Route } from '../../../server/workbench-v2/routes.ts'

test('archive routes stay disabled and preview conservatively without creating storage or native calls', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'no996-archive-routes-'))
  const business = join(root, 'spaces', 'space-a', 'workbench')
  const service = createWorkbenchV2Service({ businessRoot: business, spaceId: 'space-a' })
  t.after(() => {
    service.close()
    rmSync(root, { recursive: true, force: true })
  })
  const call = async (method: string, path: string, body?: unknown) => {
    const result = await handleV2Route({ method, path, body: body ?? {}, service })
    assert.ok(result)
    return result
  }
  const policy = await call('GET', '/local/v1/v2/archive/policy')
  assert.equal(policy.status, 200)
  assert.equal((policy.body as any).policy.enabled, false)
  assert.equal((policy.body as any).policy.retentionDays, 30)
  assert.equal((policy.body as any).policy.scope, 'archive-only')

  const preview = await call('POST', '/local/v1/v2/archive/preview', { timeZone: 'Asia/Shanghai' })
  assert.equal(preview.status, 200)
  const body = preview.body as any
  assert.equal(body.ok, true)
  assert.equal(body.total, 0)
  assert.equal(body.candidateCount, 0)

  const disabled = await call('POST', '/local/v1/v2/archive/policy/disable')
  assert.equal((disabled.body as any).ok, true)
  assert.equal((disabled.body as any).policy.enabled, false)
  assert.equal(service.catalog.get("SELECT name FROM sqlite_master WHERE type='table' AND name='archive_policy'"), undefined)
  assert.equal(service.catalog.get("SELECT name FROM sqlite_master WHERE type='table' AND name='archive_actions'"), undefined)
  const enable = await handleV2Route({ method: 'POST', path: '/local/v1/v2/archive/policy/enable', body: {}, service })
  assert.equal(enable, null, 'no native archive adapter exists, so no route can enable execution')
})
