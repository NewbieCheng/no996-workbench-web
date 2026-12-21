import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createStudioService, STUDIO_MAX_DATA_BYTES } from '../../../server/panels/studio.ts'
import { handlePanelRoute } from '../../../server/panels/routes.ts'
import { STUDIO_SKILLS } from '../../../shared/studio-skill-manifest.ts'

async function tempRoot(t: { after(fn: () => void): void }): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'no996-studio-'))
  t.after(() => { void rm(dir, { recursive: true, force: true }) })
  return dir
}

test('studio drafts, versions and runs survive restart with CAS and idempotency', async (t) => {
  const root = await tempRoot(t)
  const service = createStudioService({ rootDir: root })
  const empty = await service.snapshot({ pageId: 'titles', projectId: null })
  assert.equal(empty.revision, 0)
  assert.equal(empty.draft, null)
  assert.equal(empty.available, true)

  const saveInput = {
    pageId: 'titles', projectId: null, draftId: 'restored-titles', mutationId: 'm1',
    expectedRevision: 0, title: '通勤杯标题', summary: '5 条草稿',
    data: { audience: '通勤人群', topic: '保温杯', count: '5', items: [{ id: 'a', text: '标题一' }] },
  }
  const saved = await service.saveDraft(saveInput)
  assert.equal(saved.revision, 1)
  assert.equal(saved.draft?.title, '通勤杯标题')
  assert.equal((saved.draft?.data as { count?: string }).count, '5')
  const replay = await service.saveDraft(saveInput)
  assert.equal(replay.revision, 1)
  assert.equal(replay.draft?.id, saved.draft?.id)
  await assert.rejects(
    () => service.saveDraft({ ...saveInput, title: '不同内容' }),
    (error: any) => error.code === 'REQUEST_CONFLICT',
  )

  const restarted = createStudioService({ rootDir: root })
  const reloaded = await restarted.snapshot({ pageId: 'titles', projectId: null })
  assert.deepEqual(reloaded.draft, saved.draft)
  await assert.rejects(
    () => restarted.saveDraft({ ...saveInput, mutationId: 'm2', expectedRevision: 0, title: '覆盖' }),
    (error: any) => error.code === 'REQUEST_CONFLICT',
  )

  const version = await restarted.saveVersion({
    pageId: 'titles', projectId: null, mutationId: 'm3', title: 'AI 结果',
    summary: '第 1 版', data: { output: '标题一\n标题二' },
    source: { kind: 'ai', sessionId: 'session-1', runId: 'run-1', turn: 1, seq: 7 },
  })
  assert.equal(version.revision, 2)
  assert.equal(version.history.length, 1)
  assert.equal(version.draft?.title, '通勤杯标题')
  assert.equal(version.history[0]?.source?.sessionId, 'session-1')

  const run = await restarted.saveRun({
    pageId: 'titles', projectId: null, mutationId: 'm4',
    run: { runId: 'run-1', status: 'completed', sessionId: 'session-1', turn: 1, seq: 7 },
  })
  assert.equal(run.runs.length, 1)
  assert.equal(run.runs[0]?.runId, 'run-1')
  assert.equal(run.draft?.title, '通勤杯标题')
  const next = await restarted.saveDraft({ ...saveInput, mutationId:'m5', expectedRevision:saved.revision, title:'采用标题' })
  assert.equal(next.draft?.title, '采用标题')
  for (const expectedRevision of [run.revision, next.revision + 1]) {
    await assert.rejects(restarted.saveDraft({ ...saveInput, mutationId:'m6', expectedRevision }),
      (error: any) => error.code === 'REQUEST_CONFLICT')
  }
})

test('verified runs link only matching drafts and history, regardless of write order',async t=>{
  const rootDir=await tempRoot(t)
  const service=createStudioService({rootDir})
  for(const late of [false,true]) {
    const scope={pageId:'titles',projectId:late?'late':'early'}
    const source={kind:'ai',runId:'r1',sessionId:'s1',seq:18,turn:1}
    const skill=STUDIO_SKILLS.find(s=>s.actionId==='titles:rewrite')!
    const run={...source,status:'completed',validation:'passed',actionId:skill.actionId,skill,presetId:'no996-text',
      adoption:'adopted',versionId:'forged',invocation:{sourceKind:'skill-invocation',seq:12}}
    const complete=()=>service.saveRun({...scope,mutationId:'finish',run})
    if(!late){
      const first=await complete()
      assert.equal(first.runs[0].adoption,'candidate')
      assert.equal(first.runs[0].versionId,undefined)
    }
    const doc={...scope,title:'更新标题',data:{items:['测试']},source}
    await service.saveVersion({...doc,mutationId:'other',source:{...source,sessionId:'other'}})
    await service.saveVersion({...doc,mutationId:'candidate',data:{items:['未选']}})
    await service.saveDraft({...doc,draftId:'current',mutationId:'draft'})
    const version=await service.saveVersion({...doc,mutationId:'version'})
    if(late) await complete()
    await service.saveRun({...scope,mutationId:'delayed',run:{runId:'r1',status:'running'}})
    const state=await createStudioService({rootDir}).snapshot(scope)
    assert.equal(state.runs[0].status,'completed')
    assert.equal(state.runs[0].adoption,'adopted')
    assert.equal(state.runs[0].versionId,version.history[0].id)
    assert.equal(state.runs[0].draftRevision,state.draft?.revision)
    assert.equal(state.history[0].source?.execution?.skill,skill.name)
    assert.equal(state.history[1].source?.execution?.adoption,'candidate')
    assert.equal(state.history[2].source?.execution,undefined)
  }
})

test('studio scopes isolate projects/pages and validate bounded data', async (t) => {
  const root = await tempRoot(t)
  const service = createStudioService({ rootDir: root })
  await service.saveDraft({
    pageId: 'titles', projectId: 'project-a', draftId: 'a', mutationId: 'a1',
    title: 'A', data: { topic: 'A项目' },
  })
  await service.saveDraft({
    pageId: 'titles', projectId: 'project-b', draftId: 'b', mutationId: 'b1',
    title: 'B', data: { topic: 'B项目' },
  })
  assert.equal((await service.snapshot({ pageId: 'titles', projectId: 'project-a' })).draft?.title, 'A')
  assert.equal((await service.snapshot({ pageId: 'titles', projectId: 'project-b' })).draft?.title, 'B')
  assert.equal((await service.snapshot({ pageId: 'titles', projectId: null })).draft, null)
  assert.equal((await service.snapshot({ pageId: 'moments', projectId: 'project-a' })).draft, null)
  await assert.rejects(
    () => service.saveDraft({ pageId: 'nope', projectId: null, draftId: 'x', mutationId: 'x1', title: 'x', data: {} }),
    (error: any) => error.code === 'INVALID_INPUT',
  )
  await assert.rejects(
    () => service.saveDraft({
      pageId: 'titles', projectId: null, draftId: 'big', mutationId: 'big1', title: 'big',
      data: { text: 'x'.repeat(STUDIO_MAX_DATA_BYTES + 1) },
    }),
    (error: any) => error.code === 'INVALID_INPUT',
  )
  await assert.rejects(
    () => service.saveDraft({
      pageId: 'titles', projectId: null, draftId: 'image', mutationId: 'img1', title: 'img',
      data: { preview: 'data:image/png;base64,AAAA' },
    }),
    (error: any) => error.code === 'INVALID_INPUT',
  )
})

test('studio history deletion is explicit and corrupt state is never overwritten', async (t) => {
  const root = await tempRoot(t)
  const service = createStudioService({ rootDir: root })
  const saved = await service.saveVersion({
    pageId: 'copy', projectId: null, mutationId: 'save', title: '手写文案',
    data: { output: '晒晒太阳，喝口热水。' }, source: { kind: 'manual' },
  })
  const id = saved.history[0]!.id
  const removed = await service.deleteVersion({ pageId: 'copy', projectId: null, id, mutationId: 'del' })
  assert.equal(removed.history.length, 0)
  const cleared = await service.clearHistory({ pageId: 'copy', projectId: null, mutationId: 'clear' })
  assert.equal(cleared.history.length, 0)

  const stateFile = join(root, 'workbench', 'studio', 'state.json')
  const raw = await readFile(stateFile, 'utf8')
  const corrupt = raw.replace('"version":1', '"version":99')
  await writeFile(stateFile, corrupt, 'utf8')
  const restarted = createStudioService({ rootDir: root })
  await assert.rejects(
    () => restarted.snapshot({ pageId: 'copy', projectId: null }),
    (error: any) => error.code === 'STORAGE_UNAVAILABLE',
  )
  await assert.rejects(
    () => restarted.saveDraft({ pageId: 'copy', projectId: null, draftId: 'new', mutationId: 'new', title: 'new', data: {} }),
    (error: any) => error.code === 'STORAGE_UNAVAILABLE',
  )
  assert.equal(await readFile(stateFile, 'utf8'), corrupt)
})

test('studio routes stay under the owned panel prefix and map CAS conflicts', async (t) => {
  const root = await tempRoot(t)
  const studioService = createStudioService({ rootDir: root })
  const service = {} as never
  const snapshot = await handlePanelRoute({
    method: 'POST',
    path: '/local/v1/panels/studio/snapshot',
    body: { pageId: 'titles', projectId: null },
    service,
    studioService,
  })
  assert.equal(snapshot?.status, 200)
  assert.equal((snapshot?.body as { available: boolean }).available, true)
  const saved = await handlePanelRoute({
    method: 'POST',
    path: '/local/v1/panels/studio/draft/save',
    body: {
      pageId: 'titles', projectId: null, draftId: 'x', mutationId: 'save-1',
      expectedRevision: 0, title: '手写标题', data: { topic: '写法' },
    },
    service,
    studioService,
  })
  assert.equal(saved?.status, 200)
  const conflict = await handlePanelRoute({
    method: 'POST',
    path: '/local/v1/panels/studio/draft/save',
    body: {
      pageId: 'titles', projectId: null, draftId: 'x', mutationId: 'save-2',
      expectedRevision: 0, title: '覆盖', data: { topic: '其他' },
    },
    service,
    studioService,
  })
  assert.equal(conflict?.status, 409)
  assert.equal((conflict?.body as { error: { code: string } }).error.code, 'REQUEST_CONFLICT')
  const missing = await handlePanelRoute({
    method: 'POST',
    path: '/local/v1/panels/studio/snapshot',
    body: { pageId: 'titles', projectId: null },
    service,
  })
  assert.equal(missing?.status, 503)
  const wrongMethod = await handlePanelRoute({
    method: 'GET',
    path: '/local/v1/panels/studio/snapshot',
    body: {},
    service,
    studioService,
  })
  assert.equal(wrongMethod, null)
})
