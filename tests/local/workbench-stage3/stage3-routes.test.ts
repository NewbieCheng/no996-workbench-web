import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  createStage3Service,
  handleStage3Route,
  STAGE3_API,
} from '../../../server/business/stage3.ts'
import { STAGE3_TEAM_TEMPLATES, defaultTemplateId } from '../../../shared/stage3-contract.ts'

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'no996-stage3-routes-'))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('stage3 service exposes the five templates and persists an adopted team idempotently', async () => {
  await withRoot(async (root) => {
    const service = createStage3Service({ rootDir: root, now: () => 1_797_000_000_000 })
    const listed = service.listTemplates()
    assert.equal(listed.templates.length, 5)
    assert.equal(listed.templates.length, STAGE3_TEAM_TEMPLATES.length)
    assert.equal(listed.defaultTemplateId, defaultTemplateId)
    const initial = await service.getState()
    assert.equal(initial.adoptedTemplateId, null)
    assert.equal(initial.template, null)
    assert.deepEqual(initial.presetIds, [])

    const first = await service.adopt('brand-delivery')
    assert.equal(first.changed, true)
    assert.equal(first.state.adoptedTemplateId, 'brand-delivery')
    assert.equal(first.state.updatedAt, new Date(1_797_000_000_000).toISOString())
    assert.equal(first.state.presetIds.length, 7)
    assert.equal(new Set(first.state.presetIds).size, 7)
    assert.equal((first.state.template as { roles?: unknown[] }).roles?.length, 7)
    const stored = JSON.parse(await readFile(join(root, 'stage3', 'state.json'), 'utf8'))
    assert.deepEqual(stored, {
      version: 1,
      adoptedTemplateId: 'brand-delivery',
      updatedAt: new Date(1_797_000_000_000).toISOString(),
    })

    const again = await service.adopt('brand-delivery')
    assert.equal(again.changed, false)
    assert.equal(again.state.adoptedTemplateId, 'brand-delivery')
    const reopened = createStage3Service({ rootDir: root })
    assert.equal((await reopened.getState()).adoptedTemplateId, 'brand-delivery')

    await assert.rejects(() => service.adopt('not-a-template'), (error: any) => error.code === 'TEMPLATE_NOT_FOUND' && error.status === 404)
    await assert.rejects(() => service.adopt(''), (error: any) => error.code === 'INVALID_INPUT' && error.status === 400)
  })
})

test('stage3 corrupted state fails closed without overwriting the original bytes', async () => {
  await withRoot(async (root) => {
    const dir = join(root, 'stage3')
    await mkdir(dir, { recursive: true })
    const path = join(dir, 'state.json')
    const broken = '{"version":1,"adoptedTemplateId":"unknown-template"}\n'
    await writeFile(path, broken, 'utf8')
    const service = createStage3Service({ rootDir: root })
    await assert.rejects(() => service.getState(), (error: any) => error.code === 'STORAGE_UNAVAILABLE' && error.status === 503)
    await assert.rejects(() => service.adopt('ecommerce-launch'), (error: any) => error.code === 'STORAGE_UNAVAILABLE')
    assert.equal(await readFile(path, 'utf8'), broken)
  })
})

test('stage3 routes validate method/path/body and return template payloads through the business dispatcher', async () => {
  await withRoot(async (root) => {
    const service = createStage3Service({ rootDir: root })
    assert.equal(await handleStage3Route({ method: 'GET', path: '/local/v1/other', body: undefined, service }), null)
    const templates = await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/templates`, body: undefined, service })
    assert.equal(templates?.status, 200)
    assert.equal((templates?.body as any).templates.length, 5)
    assert.equal(
      (await handleStage3Route({ method: 'POST', path: `${STAGE3_API}/templates`, body: {}, service }))?.status,
      405,
    )
    const adopted = await handleStage3Route({
      method: 'POST',
      path: `${STAGE3_API}/adopt`,
      body: { templateId: 'selfmedia-ops' },
      service,
    })
    assert.equal(adopted?.status, 200)
    assert.equal((adopted?.body as any).changed, true)
    assert.equal((adopted?.body as any).state.presetIds.length, 4)
    const state = await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/state`, body: undefined, service })
    assert.equal((state?.body as any).adoptedTemplateId, 'selfmedia-ops')
    assert.equal(
      (await handleStage3Route({ method: 'POST', path: `${STAGE3_API}/adopt`, body: { templateId: 'selfmedia-ops', extra: 1 }, service }))?.status,
      400,
    )
    assert.equal(
      (await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/adopt`, body: undefined, service }))?.status,
      405,
    )
  })
})
