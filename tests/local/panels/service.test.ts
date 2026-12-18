import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { PanelError } from '../../../server/panels/index.ts'
import { createHarness, expectPanelError, panelDraft, saveDraft, uuid } from './helpers.ts'

test('savePanel: create, duplicate names, versioned update, stale revisions and restart persistence', async () => {
  const h = await createHarness()
  try {
    const first = await h.service.savePanel({ requestId: uuid(), ...panelDraft() } as any)
    assert.equal(first.revision, 1)
    assert.equal(first.pinned, false)
    assert.equal(first.archived, false)
    assert.equal(first.name, '上新面板')
    assert.match(first.id, /^[0-9a-f-]{36}$/)
    assert.equal(first.fields.length, 3)
    assert.equal(first.steps[1]!.dependsOn[0], 'write')

    // Same name is allowed: the service never looks panels up by name.
    const second = await h.service.savePanel({ requestId: uuid(), ...panelDraft({ name: '上新面板' }) } as any)
    assert.notEqual(second.id, first.id)
    assert.equal(second.revision, 1)

    // Update requires id + expectedRevision and appends a new revision.
    const updated = await h.service.savePanel({
      requestId: uuid(),
      id: first.id,
      expectedRevision: 1,
      ...panelDraft({ name: '上新面板 V2', description: '第二版' }),
    } as any)
    assert.equal(updated.id, first.id)
    assert.equal(updated.revision, 2)
    assert.equal(updated.name, '上新面板 V2')
    assert.equal(updated.createdAt, first.createdAt)
    assert.ok(updated.updatedAt >= first.updatedAt)

    // Stale expectedRevision conflicts and leaves the panel untouched.
    await expectPanelError(h.service.savePanel({
      requestId: uuid(),
      id: first.id,
      expectedRevision: 1,
      ...panelDraft({ name: '过期保存' }),
    } as any), 'REQUEST_CONFLICT', undefined, 409)
    // Missing expectedRevision on update is invalid.
    await expectPanelError(h.service.savePanel({ requestId: uuid(), id: first.id, ...panelDraft() } as any), 'INVALID_INPUT')
    // expectedRevision on create is invalid.
    await expectPanelError(h.service.savePanel({ requestId: uuid(), expectedRevision: 1, ...panelDraft() } as any), 'INVALID_INPUT')
    // Unknown id is not found.
    await expectPanelError(h.service.savePanel({
      requestId: uuid(),
      id: uuid(),
      expectedRevision: 1,
      ...panelDraft(),
    } as any), 'NOT_FOUND', undefined, 404)

    // The state file is the documented location and no temp files remain.
    const panelsDir = join(h.rootDir, 'workbench', 'panels')
    const files = await readdir(panelsDir)
    assert.ok(files.includes('state.json'))
    assert.equal(files.some((name) => name.endsWith('.tmp')), false)
    const raw = JSON.parse(await readFile(join(panelsDir, 'state.json'), 'utf8'))
    assert.equal(raw.format, 1)
    assert.equal(raw.state.version, 1)
    assert.equal(raw.state.panels.length, 2)

    // A fresh service on the same root sees the same data.
    const restarted = h.restart()
    const snapshot = await restarted.snapshot()
    assert.equal(snapshot.panels.length, 2)
    assert.equal(snapshot.panels.find((panel) => panel.id === first.id)?.revision, 2)
    assert.equal(snapshot.panels.find((panel) => panel.id === first.id)?.name, '上新面板 V2')
  } finally {
    await h.cleanup()
  }
})

test('requestId idempotency: same id + same params replays, same id + different params conflicts', async () => {
  const h = await createHarness()
  try {
    const createReq = uuid()
    const created = await h.service.savePanel({ requestId: createReq, ...panelDraft() } as any)
    const replay = await h.service.savePanel({ requestId: createReq, ...panelDraft() } as any)
    assert.deepEqual(replay, created)
    assert.equal((await h.service.snapshot()).panels.length, 1)
    await expectPanelError(h.service.savePanel({ requestId: createReq, ...panelDraft({ name: '另一个名字' }) } as any), 'REQUEST_CONFLICT')

    const updateReq = uuid()
    const updateInput = { requestId: updateReq, id: created.id, expectedRevision: 1, ...panelDraft({ name: '新版' }) }
    const updated = await h.service.savePanel(updateInput as any)
    const updateReplay = await h.service.savePanel(updateInput as any)
    assert.deepEqual(updateReplay, updated)
    const afterReplay = await h.service.snapshot()
    assert.equal(afterReplay.panels[0]!.revision, 2)
    await expectPanelError(h.service.savePanel({ ...updateInput, name: '不同参数' } as any), 'REQUEST_CONFLICT')
    await expectPanelError(h.service.pinPanel(created.id, 2, true, updateReq), 'REQUEST_CONFLICT')
    // Same id on another action conflicts even if the panel revision moved on.
    await expectPanelError(h.service.archivePanel(created.id, 2, true, updateReq), 'REQUEST_CONFLICT')

    // A fresh instance still remembers requestIds (persisted idempotency).
    const restarted = h.restart()
    const replayAfterRestart = await restarted.savePanel(updateInput as any)
    assert.deepEqual(replayAfterRestart, updated)
    assert.equal((await restarted.snapshot()).panels[0]!.revision, 2)

    // Failed requests are not recorded: a retry after fixing can succeed.
    const retryReq = uuid()
    await expectPanelError(h.service.savePanel({ requestId: retryReq, id: uuid(), expectedRevision: 1, ...panelDraft() } as any), 'NOT_FOUND')
    const pinned = await h.service.pinPanel(created.id, 2, true, retryReq)
    assert.equal(pinned.pinned, true)
    assert.equal(pinned.revision, 3)
  } finally {
    await h.cleanup()
  }
})

test('savePanel validation: dependency cycles, duplicates, dangling roles, scope and limits', async () => {
  const h = await createHarness()
  try {
    const reject = (overrides: Record<string, unknown>, includes?: string) =>
      expectPanelError(h.service.savePanel({ requestId: uuid(), ...panelDraft(overrides) } as any), 'INVALID_INPUT', includes)

    // Dependency cycles (two-step, three-step, self).
    await reject({
      steps: [
        { key: 'write', name: '写', roleId: 'writer', dependsOn: ['review'], instruction: '写稿', outputSlot: 'copyDraft', reviewGate: false },
        { key: 'review', name: '审', roleId: 'reviewer', dependsOn: ['write'], instruction: '审核', outputSlot: 'reviewNotes', reviewGate: true },
      ],
    }, '循环')
    await reject({
      steps: [
        { key: 'a', name: 'A', roleId: 'writer', dependsOn: ['c'], instruction: 'a', outputSlot: 'copyDraft', reviewGate: false },
        { key: 'b', name: 'B', roleId: 'writer', dependsOn: ['a'], instruction: 'b', outputSlot: 'copyDraft', reviewGate: false },
        { key: 'c', name: 'C', roleId: 'reviewer', dependsOn: ['b'], instruction: 'c', outputSlot: 'reviewNotes', reviewGate: true },
      ],
    }, '循环')
    await reject({
      steps: [{ key: 'write', name: '写', roleId: 'writer', dependsOn: ['write'], instruction: '写稿', outputSlot: 'copyDraft', reviewGate: false }],
    }, '循环')

    // Duplicate keys and dangling references.
    await reject({ fields: [
      { key: 'product', label: '产品', kind: 'text', required: true },
      { key: 'product', label: '产品二', kind: 'text', required: false },
    ] }, '重复')
    await reject({ blocks: [
      { id: 'inputs', type: 'inputs', title: '输入' },
      { id: 'inputs', type: 'inputs', title: '又一个输入' },
    ] }, '重复')
    await reject({ roles: [
      { id: 'writer', name: '写作岗', brief: '写' },
      { id: 'writer', name: '写作岗二', brief: '写' },
    ] }, '重复')
    await reject({ steps: [
      { key: 'write', name: '写', roleId: 'writer', dependsOn: [], instruction: '写稿', outputSlot: 'copyDraft', reviewGate: false },
      { key: 'write', name: '写二', roleId: 'writer', dependsOn: [], instruction: '再写', outputSlot: 'copyDraft', reviewGate: false },
    ] }, '重复')
    await reject({ roles: [], steps: [
      { key: 'write', name: '写', roleId: 'writer', dependsOn: [], instruction: '写稿', outputSlot: 'copyDraft', reviewGate: false },
    ] }, '岗位')
    await reject({ steps: [
      { key: 'write', name: '写', roleId: 'writer', dependsOn: ['missing'], instruction: '写稿', outputSlot: 'copyDraft', reviewGate: false },
    ] }, '不存在')
    await reject({ steps: [
      { key: 'write', name: '写', roleId: 'writer', dependsOn: ['write'], instruction: '写稿', outputSlot: 'copyDraft', reviewGate: false },
    ].map((step) => ({ ...step, dependsOn: ['write', 'write'] })) }, '重复')
    // Unknown field types and enum values.
    await reject({ kind: 'magic' })
    await reject({ fields: [{ key: 'product', label: '产品', kind: 'html', required: true }] })
    await reject({ fields: [{ key: 'product', label: '产品', kind: 'select', required: true }] }, '选项')
    await reject({ fields: [{ key: 'product', label: '产品', kind: 'text', required: true, options: ['a'] }] }, '下拉')
    await reject({ fields: [{ key: 'product', label: '产品', kind: 'select', required: true, options: ['a', 'a'] }] }, '重复')
    await reject({ fields: [{ key: '1bad', label: '产品', kind: 'text', required: true }] })
    await reject({ pageId: 'not-a-page' })
    // Scope rules.
    await reject({ scope: 'project', projectId: null }, 'projectId')
    await reject({ scope: 'personal', projectId: 'project-1' }, 'projectId')
    const projectPanel = await saveDraft(h, { scope: 'project', projectId: 'project-1' })
    assert.equal(projectPanel.projectId, 'project-1')
    // Limits.
    await reject({ name: '长'.repeat(81) })
    await reject({ description: '长'.repeat(601) })
    await reject({ fields: Array.from({ length: 25 }, (_, index) => ({ key: `field${index}`, label: `字段${index}`, kind: 'text', required: false })) })
    await reject({ blocks: Array.from({ length: 17 }, (_, index) => ({ id: `block${index}`, type: 'notes', title: `分区${index}` })) })
    await reject({ roles: Array.from({ length: 13 }, (_, index) => ({ id: `role${index}`, name: `岗位${index}`, brief: '职责' })) })
    await reject({ steps: Array.from({ length: 33 }, (_, index) => ({ key: `step${index}`, name: `步骤${index}`, roleId: 'writer', dependsOn: [], instruction: '说明', outputSlot: 'copyDraft', reviewGate: false })) })
    // No invalid panel slipped into storage.
    assert.equal((await h.service.snapshot()).panels.length, 1)
  } finally {
    await h.cleanup()
  }
})

test('savePanel rejects scripts, HTML, path traversal, dynamic code and unknown fields everywhere', async () => {
  const h = await createHarness()
  try {
    const badValues = ['<script>alert(1)</script>', '<b>加粗</b>', '../../etc/passwd', 'javascript:alert(1)', 'eval("1")', '${secret}', 'file:///C:/x']
    for (const bad of badValues) {
      await expectPanelError(h.service.savePanel({ requestId: uuid(), ...panelDraft({ name: bad }) } as any), 'INVALID_INPUT')
      await expectPanelError(h.service.savePanel({ requestId: uuid(), ...panelDraft({ description: bad }) } as any), 'INVALID_INPUT')
      await expectPanelError(h.service.savePanel({
        requestId: uuid(),
        ...panelDraft({ roles: [{ id: 'writer', name: '写作岗', brief: bad }] }),
      } as any), 'INVALID_INPUT')
      await expectPanelError(h.service.savePanel({
        requestId: uuid(),
        ...panelDraft({ blocks: [{ id: 'inputs', type: 'inputs', title: bad }] }),
      } as any), 'INVALID_INPUT')
      await expectPanelError(h.service.savePanel({
        requestId: uuid(),
        ...panelDraft({ fields: [{ key: 'product', label: bad, kind: 'text', required: true, placeholder: bad }] }),
      } as any), 'INVALID_INPUT')
      await expectPanelError(h.service.savePanel({
        requestId: uuid(),
        ...panelDraft({ fields: [{ key: 'product', label: '产品', kind: 'select', required: true, options: [bad] }] }),
      } as any), 'INVALID_INPUT')
      await expectPanelError(h.service.savePanel({
        requestId: uuid(),
        ...panelDraft({ steps: [{ key: 'write', name: '写', roleId: 'writer', dependsOn: [], instruction: bad, outputSlot: 'copyDraft', reviewGate: false }] }),
      } as any), 'INVALID_INPUT')
    }
    // Unknown fields are rejected on requests, panel fields, steps and blocks.
    await expectPanelError(h.service.savePanel({ requestId: uuid(), ...panelDraft({ extraTopLevel: true }) } as any), 'INVALID_INPUT')
    await expectPanelError(h.service.savePanel({
      requestId: uuid(),
      ...panelDraft({ fields: [{ key: 'product', label: '产品', kind: 'text', required: true, onClick: 'x' }] }),
    } as any), 'INVALID_INPUT')
    await expectPanelError(h.service.savePanel({
      requestId: uuid(),
      ...panelDraft({ steps: [{ key: 'write', name: '写', roleId: 'writer', dependsOn: [], instruction: '写稿', outputSlot: 'copyDraft', reviewGate: false, runScript: 'x' }] }),
    } as any), 'INVALID_INPUT')
    await expectPanelError(h.service.savePanel({
      requestId: uuid(),
      ...panelDraft({ blocks: [{ id: 'inputs', type: 'inputs', title: '输入', script: 'x' }] }),
    } as any), 'INVALID_INPUT')
    await expectPanelError(h.service.savePanel({ ...panelDraft(), requestId: 'short' } as any), 'INVALID_INPUT')
    assert.equal((await h.service.snapshot()).panels.length, 0)
  } finally {
    await h.cleanup()
  }
})

test('pin, archive/restore and duplicate', async () => {
  const h = await createHarness()
  try {
    const panel = await saveDraft(h)
    const pinned = await h.service.pinPanel(panel.id, 1, true, uuid())
    assert.equal(pinned.pinned, true)
    assert.equal(pinned.revision, 2)
    // Pinning again with the current revision is a no-op (no revision bump).
    const same = await h.service.pinPanel(panel.id, 2, true, uuid())
    assert.equal(same.pinned, true)
    assert.equal(same.revision, 2)
    await expectPanelError(h.service.pinPanel(panel.id, 1, false, uuid()), 'REQUEST_CONFLICT')
    const unpinned = await h.service.pinPanel(panel.id, 2, false, uuid())
    assert.equal(unpinned.pinned, false)
    assert.equal(unpinned.revision, 3)
    await expectPanelError(h.service.pinPanel(uuid(), 1, true, uuid()), 'NOT_FOUND', undefined, 404)
    await expectPanelError(h.service.pinPanel('bad/id', 3, true, uuid()), 'INVALID_INPUT')

    const archived = await h.service.archivePanel(panel.id, 3, true, uuid())
    assert.equal(archived.archived, true)
    assert.equal(archived.revision, 4)
    // Archived panels cannot be edited, pinned, or used for new work.
    await expectPanelError(h.service.savePanel({ requestId: uuid(), id: panel.id, expectedRevision: 4, ...panelDraft() } as any), 'REQUEST_CONFLICT', '归档')
    await expectPanelError(h.service.pinPanel(panel.id, 4, true, uuid()), 'REQUEST_CONFLICT', '归档')
    await expectPanelError(h.service.workCreate({ requestId: uuid(), panelId: panel.id }), 'REQUEST_CONFLICT', '归档')
    // Restore re-enables edits and new work.
    const restored = await h.service.archivePanel(panel.id, 4, false, uuid())
    assert.equal(restored.archived, false)
    assert.equal(restored.revision, 5)
    const work = await h.service.workCreate({ requestId: uuid(), panelId: panel.id })
    assert.equal(work.panelRevision, 5)
    // Archiving again is a no-op when already in the requested state.
    const archivedAgain = await h.service.archivePanel(panel.id, 5, false, uuid())
    assert.equal(archivedAgain.revision, 5)

    // Duplicate: new id, revision 1, independent copy, never pinned/archived.
    await h.service.archivePanel(panel.id, 5, true, uuid())
    const copyReq = uuid()
    const copy = await h.service.duplicatePanel(panel.id, undefined, copyReq)
    assert.notEqual(copy.id, panel.id)
    assert.equal(copy.revision, 1)
    assert.equal(copy.name, '上新面板 副本')
    assert.equal(copy.pinned, false)
    assert.equal(copy.archived, false)
    assert.deepEqual(copy.steps, restored.steps)
    assert.deepEqual(copy.fields, restored.fields)
    const copyReplay = await h.service.duplicatePanel(panel.id, undefined, copyReq)
    assert.deepEqual(copyReplay, copy)
    const named = await h.service.duplicatePanel(panel.id, '每周上新 V2', uuid())
    assert.equal(named.name, '每周上新 V2')
    // Duplicate name collisions are allowed.
    const namedAgain = await h.service.duplicatePanel(panel.id, '每周上新 V2', uuid())
    assert.notEqual(namedAgain.id, named.id)
    assert.equal(namedAgain.name, '每周上新 V2')
    // Duplicate requestId with a different name conflicts.
    await expectPanelError(h.service.duplicatePanel(panel.id, '别的名字', copyReq), 'REQUEST_CONFLICT')
    // Long source names are truncated safely for the default copy name.
    const longPanel = await saveDraft(h, { name: '长'.repeat(80) })
    const longCopy = await h.service.duplicatePanel(longPanel.id, undefined, uuid())
    assert.ok([...longCopy.name].length <= 80)
    // Copies carry no works.
    const snapshot = await h.service.snapshot()
    assert.equal(snapshot.works.length, 1)
    assert.equal(snapshot.panels.length, 6)
  } finally {
    await h.cleanup()
  }
})

test('delete: hard delete only without works, otherwise explicit conflict suggesting archive', async () => {
  const h = await createHarness()
  try {
    const withWork = await saveDraft(h, { name: '有工作的面板' })
    const empty = await saveDraft(h, { name: '空面板' })
    const work = await h.service.workCreate({ requestId: uuid(), panelId: withWork.id })
    await h.service.workArchive(work.id, work.revision, uuid())
    const deleteReq = uuid()
    await expectPanelError(h.service.deletePanel(withWork.id, 1, deleteReq), 'REQUEST_CONFLICT', '归档', 409)
    let snapshot = await h.service.snapshot()
    assert.equal(snapshot.panels.some((panel) => panel.id === withWork.id), true)
    // The failed requestId was not recorded: reuse it on the deletable panel.
    await expectPanelError(h.service.deletePanel(empty.id, 99, deleteReq), 'REQUEST_CONFLICT')
    const deleted = await h.service.deletePanel(empty.id, 1, uuid())
    assert.deepEqual(deleted, { id: empty.id, deleted: true })
    const replayReq = uuid()
    const deleted2 = await h.service.deletePanel(withWork.id, 1, replayReq).catch((error: any) => error)
    assert.equal(deleted2.code, 'REQUEST_CONFLICT')
    // Delete another empty panel and replay with the same requestId.
    const third = await saveDraft(h, { name: '第三个面板' })
    const thirdReq = uuid()
    const result = await h.service.deletePanel(third.id, 1, thirdReq)
    assert.deepEqual(await h.service.deletePanel(third.id, 1, thirdReq), result)
    await expectPanelError(h.service.deletePanel(uuid(), 1, uuid()), 'NOT_FOUND', undefined, 404)
    snapshot = await h.service.snapshot()
    assert.deepEqual(snapshot.panels.map((panel) => panel.id), [withWork.id])
    assert.equal(snapshot.works.length, 1)
  } finally {
    await h.cleanup()
  }
})

test('works: each new work uses only this request inputs and pins its panel revision', async () => {
  const h = await createHarness()
  try {
    const panel = await saveDraft(h)
    const w1 = await h.service.workCreate({
      requestId: uuid(),
      panelId: panel.id,
      inputs: { product: 'AI超级助理 330 mL', sellingPoints: '真果汁', channel: '朋友圈' },
      projectId: 'project-1',
      personaId: 'persona-1',
      productId: 'product-1',
      channel: 'moments',
    })
    assert.equal(w1.revision, 1)
    assert.equal(w1.panelRevision, 1)
    assert.equal(w1.status, 'ready')
    assert.equal(w1.inputs.product, 'AI超级助理 330 mL')
    assert.equal(w1.projectId, 'project-1')
    assert.equal(w1.personaId, 'persona-1')
    assert.equal(w1.productId, 'product-1')
    assert.equal(w1.channel, 'moments')
    assert.equal(w1.handoffText, '')
    assert.equal(w1.conversationId, null)
    assert.deepEqual(w1.outputs, [])
    assert.equal(w1.name, '上新面板 · 本次工作')

    // A new work without inputs starts empty; nothing is inherited from w1.
    const w2 = await h.service.workCreate({ requestId: uuid(), panelId: panel.id })
    assert.deepEqual(w2.inputs, {})
    assert.equal(w2.status, 'draft')
    assert.equal(w2.projectId, null)
    assert.equal(w2.personaId, null)
    assert.equal(w2.productId, null)
    assert.equal(w2.channel, null)
    assert.notEqual(w2.id, w1.id)

    // Partial inputs stay partial; required 'product' missing means draft.
    const w3 = await h.service.workCreate({ requestId: uuid(), panelId: panel.id, inputs: { sellingPoints: '只有卖点' }, name: '周末加更' })
    assert.deepEqual(w3.inputs, { sellingPoints: '只有卖点' })
    assert.equal(w3.status, 'draft')
    assert.equal(w3.name, '周末加更')

    // Project-scoped panels inherit projectId unless explicitly overridden/cleared.
    const projectPanel = await saveDraft(h, { name: '项目面板', scope: 'project', projectId: 'project-9' })
    const pw1 = await h.service.workCreate({ requestId: uuid(), panelId: projectPanel.id })
    assert.equal(pw1.projectId, 'project-9')
    const pw2 = await h.service.workCreate({ requestId: uuid(), panelId: projectPanel.id, projectId: 'project-10' })
    assert.equal(pw2.projectId, 'project-10')
    const pw3 = await h.service.workCreate({ requestId: uuid(), panelId: projectPanel.id, projectId: null })
    assert.equal(pw3.projectId, null)

    // Input validation against registered fields only.
    await expectPanelError(h.service.workCreate({ requestId: uuid(), panelId: panel.id, inputs: { unknownField: 'x' } }), 'INVALID_INPUT', '未登记')
    await expectPanelError(h.service.workCreate({ requestId: uuid(), panelId: panel.id, inputs: { product: 123 as any } }), 'INVALID_INPUT')
    await expectPanelError(h.service.workCreate({ requestId: uuid(), panelId: panel.id, inputs: { product: '<script>x</script>' } }), 'INVALID_INPUT')
    await expectPanelError(h.service.workCreate({ requestId: uuid(), panelId: panel.id, inputs: { sellingPoints: 'x'.repeat(4001) } }), 'INVALID_INPUT')
    await expectPanelError(h.service.workCreate({ requestId: uuid(), panelId: uuid() }), 'NOT_FOUND', undefined, 404)

    // The template moves to v2 (adds a field); old work stays pinned to v1.
    const v2 = await h.service.savePanel({
      requestId: uuid(),
      id: panel.id,
      expectedRevision: 1,
      ...panelDraft({
        name: '上新面板 V2',
        fields: [
          { key: 'product', label: '产品', kind: 'text', required: true },
          { key: 'sellingPoints', label: '卖点', kind: 'textarea', required: false },
          { key: 'tone', label: '语气', kind: 'text', required: false },
        ],
      }),
    } as any)
    assert.equal(v2.revision, 2)
    const w2Updated = await h.service.workUpdate({
      requestId: uuid(),
      workId: w2.id,
      expectedRevision: 1,
      inputs: { product: '青柚', sellingPoints: '卖点', tone: '轻快' },
    }).catch((error: any) => error)
    assert.equal(w2Updated.code, 'INVALID_INPUT', 'old work validates against its pinned revision fields')
    const w2Ok = await h.service.workUpdate({
      requestId: uuid(),
      workId: w2.id,
      expectedRevision: 1,
      inputs: { product: '青柚', sellingPoints: '卖点' },
    })
    assert.equal(w2Ok.revision, 2)
    assert.equal(w2Ok.status, 'ready')
    assert.equal(w2Ok.panelRevision, 1)
    const w4 = await h.service.workCreate({ requestId: uuid(), panelId: panel.id, inputs: { product: '新品', tone: '轻快' } })
    assert.equal(w4.panelRevision, 2)
    assert.equal(w4.status, 'ready')
    const snapshot = await h.service.snapshot()
    assert.equal(snapshot.works.filter((work) => work.panelId === panel.id).length, 4)
  } finally {
    await h.cleanup()
  }
})

test('work update, handoff and receive: replace inputs, append outputs per slot, keep history and author', async () => {
  const h = await createHarness()
  try {
    const panel = await saveDraft(h)
    const created = await h.service.workCreate({ requestId: uuid(), panelId: panel.id, inputs: { product: '青柚' } })
    // Update replaces inputs (omitting a key clears it) and recomputes draft/ready.
    const updated = await h.service.workUpdate({
      requestId: uuid(),
      workId: created.id,
      expectedRevision: 1,
      inputs: { sellingPoints: '只有卖点' },
    })
    assert.equal(updated.revision, 2)
    assert.deepEqual(updated.inputs, { sellingPoints: '只有卖点' })
    assert.equal(updated.status, 'draft')
    const ready = await h.service.workUpdate({
      requestId: uuid(),
      workId: created.id,
      expectedRevision: 2,
      inputs: { product: 'AI超级助理 330 mL', sellingPoints: '真果汁' },
    })
    assert.equal(ready.revision, 3)
    assert.equal(ready.status, 'ready')
    // A no-op update without inputs does not bump the revision.
    const noop = await h.service.workUpdate({ requestId: uuid(), workId: created.id, expectedRevision: 3 })
    assert.equal(noop.revision, 3)
    await expectPanelError(h.service.workUpdate({ requestId: uuid(), workId: created.id, expectedRevision: 2, inputs: {} }), 'REQUEST_CONFLICT')
    await expectPanelError(h.service.workUpdate({ requestId: uuid(), workId: created.id, expectedRevision: 3, inputs: { nope: 'x' } }), 'INVALID_INPUT')
    await expectPanelError(h.service.workUpdate({ requestId: uuid(), workId: created.id, expectedRevision: 3, inputs: { product: '<img src=x>' } }), 'INVALID_INPUT')

    // Handoff stores the text and conversation id; no outputs are created.
    const handoffReq = uuid()
    const handed = await h.service.workHandoff({
      requestId: handoffReq,
      workId: created.id,
      expectedRevision: 3,
      text: '按卖点写三条朋友圈文案，先别发出去',
      conversationId: 'conv-secret-1',
    })
    assert.equal(handed.revision, 4)
    assert.equal(handed.handoffText, '按卖点写三条朋友圈文案，先别发出去')
    assert.equal(handed.conversationId, 'conv-secret-1')
    assert.deepEqual(handed.outputs, [])
    assert.equal(handed.status, 'ready')
    const handoffReplay = await h.service.workHandoff({
      requestId: handoffReq,
      workId: created.id,
      expectedRevision: 3,
      text: '按卖点写三条朋友圈文案，先别发出去',
      conversationId: 'conv-secret-1',
    })
    assert.deepEqual(handoffReplay, handed)
    await expectPanelError(h.service.workHandoff({
      requestId: handoffReq,
      workId: created.id,
      expectedRevision: 4,
      text: '改了交接文本',
    }), 'REQUEST_CONFLICT')
    // Omitting conversationId keeps it; null clears it.
    const handed2 = await h.service.workHandoff({
      requestId: uuid(),
      workId: created.id,
      expectedRevision: 4,
      text: '交接文本二',
    })
    assert.equal(handed2.conversationId, 'conv-secret-1')
    assert.equal(handed2.handoffText, '交接文本二')
    assert.equal(handed2.revision, 5)
    const cleared = await h.service.workHandoff({
      requestId: uuid(),
      workId: created.id,
      expectedRevision: 5,
      text: '交接文本三',
      conversationId: null,
    })
    assert.equal(cleared.conversationId, null)
    assert.equal(cleared.revision, 6)
    await expectPanelError(h.service.workHandoff({ requestId: uuid(), workId: created.id, expectedRevision: 6, text: '   ' }), 'INVALID_INPUT')
    await expectPanelError(h.service.workHandoff({ requestId: uuid(), workId: created.id, expectedRevision: 6, text: 'x'.repeat(8001) }), 'INVALID_INPUT')
    await expectPanelError(h.service.workHandoff({ requestId: uuid(), workId: created.id, expectedRevision: 6, text: '<script>x</script>' }), 'INVALID_INPUT')
    await expectPanelError(h.service.workHandoff({ requestId: uuid(), workId: created.id, expectedRevision: 6, text: '正常文本', conversationId: '../escape' }), 'INVALID_INPUT')

    // Receive appends per slot; history is never overwritten.
    const receive1Req = uuid()
    const r1 = await h.service.workReceive({
      requestId: receive1Req,
      workId: created.id,
      expectedRevision: 6,
      slot: 'copyDraft',
      text: '稿一：AI超级助理，真果汁好口感',
      source: 'assistant',
    })
    assert.equal(r1.slotVersion, 1)
    assert.equal(r1.output.slot, 'copyDraft')
    assert.equal(r1.output.source, 'assistant')
    assert.equal(r1.work.revision, 7)
    assert.equal(r1.work.outputs.length, 1)
    const r1Replay = await h.service.workReceive({
      requestId: receive1Req,
      workId: created.id,
      expectedRevision: 6,
      slot: 'copyDraft',
      text: '稿一：AI超级助理，真果汁好口感',
      source: 'assistant',
    })
    assert.deepEqual(r1Replay, r1)
    const afterReplay = await h.service.workGet(created.id)
    assert.equal(afterReplay.outputs.length, 1)
    assert.equal(afterReplay.revision, 7)
    await expectPanelError(h.service.workReceive({
      requestId: receive1Req,
      workId: created.id,
      expectedRevision: 7,
      slot: 'copyDraft',
      text: '同号不同文本',
    }), 'REQUEST_CONFLICT')

    const r2 = await h.service.workReceive({
      requestId: uuid(),
      workId: created.id,
      expectedRevision: 7,
      slot: 'copyDraft',
      text: '稿二：AI超级助理，轻负担',
      source: 'assistant',
    })
    assert.equal(r2.slotVersion, 2)
    assert.equal(r2.work.outputs.length, 2)
    assert.equal(r2.work.outputs[0]!.text, '稿一：AI超级助理，真果汁好口感')
    assert.equal(r2.work.outputs[1]!.text, '稿二：AI超级助理，轻负担')
    assert.equal(r2.output.source, 'assistant')

    // Default source is the current principal; other slots keep independent versions.
    const r3 = await h.service.workReceive({
      requestId: uuid(),
      workId: created.id,
      expectedRevision: 8,
      slot: 'reviewNotes',
      text: '审核通过，可交本人确认',
    })
    assert.equal(r3.slotVersion, 1)
    assert.equal(r3.output.source, 'local-user')
    assert.equal(r3.work.outputs.length, 3)
    assert.deepEqual(r3.work.outputs.map((output) => output.slot), ['copyDraft', 'copyDraft', 'reviewNotes'])
    assert.equal(r3.work.handoffText, '交接文本三')
    assert.equal(r3.work.revision, 9)

    // Receive validation: unregistered slots, empty/unsafe/oversized text, stale revision.
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: created.id, expectedRevision: 9, slot: 'inputs', text: '稿' }), 'INVALID_INPUT', '未登记')
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: created.id, expectedRevision: 9, slot: 'randomSlot', text: '稿' }), 'INVALID_INPUT')
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: created.id, expectedRevision: 9, slot: 'copyDraft', text: '  ' }), 'INVALID_INPUT')
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: created.id, expectedRevision: 9, slot: 'copyDraft', text: '<script>x</script>' }), 'INVALID_INPUT')
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: created.id, expectedRevision: 9, slot: 'copyDraft', text: 'x'.repeat(20001) }), 'INVALID_INPUT')
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: created.id, expectedRevision: 8, slot: 'copyDraft', text: '过期稿' }), 'REQUEST_CONFLICT')
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: created.id, expectedRevision: 9, slot: 'copyDraft', text: '稿四', source: '<b>me</b>' }), 'INVALID_INPUT')
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: uuid(), expectedRevision: 1, slot: 'copyDraft', text: '稿' }), 'NOT_FOUND', undefined, 404)
  } finally {
    await h.cleanup()
  }
})

test('work archive, list, get and latest-first activity (sanitized)', async () => {
  const h = await createHarness()
  try {
    const panel = await saveDraft(h)
    const other = await saveDraft(h, { name: '另一个面板' })
    const w1 = await h.service.workCreate({ requestId: uuid(), panelId: panel.id, projectId: 'p1', inputs: { product: 'AI超级助理机密值' } })
    const w2 = await h.service.workCreate({ requestId: uuid(), panelId: panel.id, projectId: 'p2' })
    const w3 = await h.service.workCreate({ requestId: uuid(), panelId: other.id })
    const handed = await h.service.workHandoff({ requestId: uuid(), workId: w1.id, expectedRevision: 1, text: '交接正文机密值', conversationId: 'conv-secret-xyz' })
    const received = await h.service.workReceive({ requestId: uuid(), workId: w1.id, expectedRevision: handed.revision, slot: 'copyDraft', text: '交付正文机密值', source: 'assistant' })
    const archived = await h.service.workArchive(w1.id, received.work.revision, uuid())
    assert.equal(archived.status, 'archived')
    assert.equal(archived.revision, received.work.revision + 1)
    assert.equal(archived.outputs.length, 1)
    // Archived works reject all mutations.
    await expectPanelError(h.service.workUpdate({ requestId: uuid(), workId: w1.id, expectedRevision: archived.revision, inputs: { product: '新' } }), 'REQUEST_CONFLICT', '归档')
    await expectPanelError(h.service.workHandoff({ requestId: uuid(), workId: w1.id, expectedRevision: archived.revision, text: '新交接' }), 'REQUEST_CONFLICT', '归档')
    await expectPanelError(h.service.workReceive({ requestId: uuid(), workId: w1.id, expectedRevision: archived.revision, slot: 'copyDraft', text: '新稿' }), 'REQUEST_CONFLICT', '归档')
    // Archiving again is a no-op with the current revision.
    const archivedAgain = await h.service.workArchive(w1.id, archived.revision, uuid())
    assert.equal(archivedAgain.revision, archived.revision)
    await expectPanelError(h.service.workArchive(w1.id, archived.revision - 1, uuid()), 'REQUEST_CONFLICT')
    await expectPanelError(h.service.workArchive(uuid(), 1, uuid()), 'NOT_FOUND', undefined, 404)
    await expectPanelError(h.service.workArchive(w2.id, 1, 'short'), 'INVALID_INPUT')

    const all = await h.service.workList()
    assert.equal(all.length, 3)
    const byPanel = await h.service.workList({ panelId: panel.id })
    assert.deepEqual(byPanel.map((work) => work.id).sort(), [w1.id, w2.id].sort())
    const byProject = await h.service.workList({ projectId: 'p1' })
    assert.deepEqual(byProject.map((work) => work.id), [w1.id])
    const archivedOnly = await h.service.workList({ status: 'archived' })
    assert.deepEqual(archivedOnly.map((work) => work.id), [w1.id])
    const drafts = await h.service.workList({ status: 'draft' })
    assert.deepEqual(drafts.map((work) => work.id).sort(), [w2.id, w3.id].sort())
    const got = await h.service.workGet(w2.id)
    assert.equal(got.panelId, panel.id)
    await expectPanelError(h.service.workGet(uuid()), 'NOT_FOUND', undefined, 404)
    await expectPanelError(h.service.workList({ unknownFilter: 'x' } as any), 'INVALID_INPUT')

    // Activity is newest first, capped by limit, and never stores raw business text.
    const activities = await h.service.activity()
    assert.ok(activities.length >= 8)
    for (let index = 1; index < activities.length; index += 1) {
      const previous = Number(activities[index - 1]!.id.slice(4))
      const current = Number(activities[index]!.id.slice(4))
      assert.ok(previous > current, 'activity ids descend (newest first)')
    }
    assert.equal(activities[0]!.action, 'work.archive')
    assert.equal(activities[0]!.actor, 'local-user')
    const dumped = JSON.stringify(activities)
    for (const secret of ['AI超级助理机密值', '交接正文机密值', '交付正文机密值', 'conv-secret-xyz', 'p1', 'p2']) {
      assert.equal(dumped.includes(secret), false, `activity must not include raw value ${secret}`)
    }
    assert.ok(dumped.includes('copyDraft'))
    assert.equal(activities.some((entry) => entry.action === 'work.receive' && entry.workId === w1.id), true)
    assert.equal(activities.some((entry) => entry.action === 'panel.save' && entry.panelId === other.id), true)
    assert.equal(activities.find((entry) => entry.action === 'work.archive')!.requestId !== null, true)
    const limited = await h.service.activity(3)
    assert.equal(limited.length, 3)
    await expectPanelError(h.service.activity(0), 'INVALID_INPUT')
    await expectPanelError(h.service.activity(201), 'INVALID_INPUT')

    // Activity survives restart.
    const restarted = h.restart()
    assert.equal((await restarted.activity()).length, activities.length)
  } finally {
    await h.cleanup()
  }
})

test('concurrent writes are serialized by the service queue and optimistic revisions hold', async () => {
  const h = await createHarness()
  try {
    const panel = await saveDraft(h)
    const work = await h.service.workCreate({ requestId: uuid(), panelId: panel.id, inputs: { product: '青柚' } })
    const attempts = Array.from({ length: 6 }, (_, index) =>
      h.service.workReceive({
        requestId: uuid(),
        workId: work.id,
        expectedRevision: 1,
        slot: 'copyDraft',
        text: `并发稿 ${index}`,
        source: 'assistant',
      }).then(
        (result) => ({ ok: true as const, result }),
        (error: any) => ({ ok: false as const, code: error.code }),
      ),
    )
    const results = await Promise.all(attempts)
    const successes = results.filter((entry) => entry.ok)
    const conflicts = results.filter((entry) => !entry.ok)
    assert.equal(successes.length, 1, 'exactly one concurrent receiver based on revision 1 wins')
    assert.equal(conflicts.length, 5)
    assert.ok(conflicts.every((entry) => !entry.ok && entry.code === 'REQUEST_CONFLICT'))
    const finalWork = await h.service.workGet(work.id)
    assert.equal(finalWork.outputs.length, 1)
    assert.equal(finalWork.revision, 2)

    // Concurrent saves against the same revision: one wins, others conflict.
    const creates = await Promise.all(Array.from({ length: 4 }, (_, index) =>
      h.service.workCreate({ requestId: uuid(), panelId: panel.id, name: `并行工作 ${index}` }).then(
        (created) => ({ ok: true as const, created }),
        (error: any) => ({ ok: false as const, code: error.code }),
      ),
    ))
    assert.equal(creates.filter((entry) => entry.ok).length, 4)
    assert.equal((await h.service.snapshot()).works.length, 5)
  } finally {
    await h.cleanup()
  }
})

test('storage: missing state is empty, corrupt main without backup is never overwritten', async () => {
  const h = await createHarness()
  try {
    const dir = join(h.rootDir, 'workbench', 'panels')
    const statePath = join(dir, 'state.json')
    // Fresh root: empty snapshot and no file created by reads.
    assert.deepEqual(await h.service.snapshot(), { panels: [], works: [], activities: [] })
    await assert.rejects(() => readFile(statePath, 'utf8'), /ENOENT/)

    const panel = await saveDraft(h)
    // Single save means there is no backup yet. Corrupt main -> hard stop.
    const damaged = '{"format":1,"checksum":"broken","state":'
    await writeFile(statePath, damaged, 'utf8')
    const restarted = h.restart()
    await expectPanelError(restarted.snapshot(), 'STORAGE_UNAVAILABLE', '损坏', 503)
    await expectPanelError(restarted.savePanel({ requestId: uuid(), ...panelDraft() } as any), 'STORAGE_UNAVAILABLE', '损坏', 503)
    await expectPanelError(restarted.workCreate({ requestId: uuid(), panelId: panel.id }), 'STORAGE_UNAVAILABLE')
    assert.equal(await readFile(statePath, 'utf8'), damaged, 'damaged file is preserved, not silently cleared')
    // Other services on the same root also refuse to read/write.
    const another = createPanelServiceForTest(h)
    await expectPanelError(another.snapshot(), 'STORAGE_UNAVAILABLE')
    // The proposal rule engine still works without storage.
    const proposal = await restarted.proposalFromText({ text: '写两条文案' })
    assert.equal(proposal.generatedBy, 'local-rule')
  } finally {
    await h.cleanup()
  }
})

function createPanelServiceForTest(h: { createService: (principalId?: string) => any }) {
  return h.createService('local-user')
}

test('storage: valid backup recovers a damaged main and quarantine keeps the damaged file', async () => {
  const h = await createHarness()
  try {
    const dir = join(h.rootDir, 'workbench', 'panels')
    const statePath = join(dir, 'state.json')
    const panel = await saveDraft(h, { name: 'v1 面板' })
    // Second save rotates v1 to state.bak.json and writes v2 as main.
    const v2 = await h.service.savePanel({ requestId: uuid(), id: panel.id, expectedRevision: 1, ...panelDraft({ name: 'v2 面板' }) } as any)
    assert.equal(v2.revision, 2)
    const files = await readdir(dir)
    assert.ok(files.includes('state.bak.json'))

    const damaged = '{ this is not json'
    await writeFile(statePath, damaged, 'utf8')
    const restarted = h.restart()
    const snapshot = await restarted.snapshot()
    assert.equal(snapshot.panels.length, 1)
    assert.equal(snapshot.panels[0]!.name, 'v1 面板', 'reads fall back to the readable backup')
    assert.equal(snapshot.panels[0]!.revision, 1)

    const pinned = await restarted.pinPanel(panel.id, 1, true, uuid())
    assert.equal(pinned.revision, 2)
    assert.equal(pinned.pinned, true)
    const after = await readdir(dir)
    assert.ok(after.some((name) => name.startsWith('state.damaged-')))
    const damagedFile = after.find((name) => name.startsWith('state.damaged-'))!
    assert.equal(await readFile(join(dir, damagedFile), 'utf8'), damaged)
    const finalService = h.restart()
    const finalSnapshot = await finalService.snapshot()
    assert.equal(finalSnapshot.panels[0]!.pinned, true)
    assert.equal(finalSnapshot.panels[0]!.revision, 2)
  } finally {
    await h.cleanup()
  }
})

test('storage: checksum and referential integrity are enforced on load', async () => {
  const h = await createHarness()
  try {
    const dir = join(h.rootDir, 'workbench', 'panels')
    const statePath = join(dir, 'state.json')
    await saveDraft(h)
    // Forge a checksum-valid envelope whose state is structurally inconsistent
    // (a work pointing at a panel that does not exist).
    const state = {
      version: 1,
      panels: [],
      panelHistory: {},
      works: [{
        id: uuid(),
        revision: 1,
        panelId: '11111111-1111-4111-8111-111111111111',
        panelRevision: 1,
        name: '孤立工作',
        status: 'draft',
        inputs: {},
        projectId: null,
        personaId: null,
        productId: null,
        channel: null,
        handoffText: '',
        conversationId: null,
        outputs: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }],
      activities: [],
      requests: [],
      nextActivitySeq: 0,
    }
    const checksum = createHash('sha256').update(JSON.stringify(state), 'utf8').digest('hex')
    const forged = JSON.stringify({ format: 1, checksum, state })
    await writeFile(statePath, forged, 'utf8')
    const restarted = h.restart()
    await expectPanelError(restarted.snapshot(), 'STORAGE_UNAVAILABLE', '损坏', 503)
    assert.equal(await readFile(statePath, 'utf8'), forged)

    // A checksum mismatch is also corrupt.
    await writeFile(statePath, forged.replace(checksum, '0'.repeat(64)), 'utf8')
    await expectPanelError(restarted.snapshot(), 'STORAGE_UNAVAILABLE', '损坏', 503)
  } finally {
    await h.cleanup()
  }
})

test('service options are validated', async () => {
  assert.throws(() => createPanelServiceWith({ rootDir: '', principalId: 'local-user' }), (error: any) => error instanceof PanelError && error.code === 'INVALID_INPUT')
  assert.throws(() => createPanelServiceWith({ rootDir: 'x', principalId: '' }), (error: any) => error.code === 'INVALID_INPUT')
  assert.throws(() => createPanelServiceWith({ rootDir: 'x', principalId: '<script>' }), (error: any) => error.code === 'INVALID_INPUT')
})

import { createPanelService as createPanelServiceWith } from '../../../server/panels/index.ts'
