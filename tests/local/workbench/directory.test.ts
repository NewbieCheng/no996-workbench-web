import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createHarness,
  expectRejects,
  newConversation,
  scope,
  uuid,
  waitForSnapshot,
} from './helpers.ts'
import { okEnd, waitFor } from './fake-runtime.ts'

test('conversation directory lists real titles, renames with CAS, selects, archives and reads committed transcript', async () => {
  const h = await createHarness()
  try {
    const first = await newConversation(h)
    let listed = await h.workbench.listConversations!(scope)
    assert.equal(listed.currentConversationId, first)
    assert.equal(listed.items.length, 1)
    assert.equal(listed.items[0]!.title, '新对话')
    assert.equal(listed.items[0]!.metadataVersion, 1)

    const requestId = uuid()
    h.runtime.runHandler = async () => okEnd('已收到。')
    await h.workbench.submit(scope, first, { requestId, text: '把第二句改得克制一点' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'first dispatch')
    h.runtime.runCalls[0]!.end.resolve(okEnd('已收到。'))
    const completed = await waitForSnapshot(
      h.workbench,
      first,
      (snap) => snap.latestRun?.state === 'completed',
      'first completion',
    )
    const runId = completed.latestRun!.runId
    listed = await h.workbench.listConversations!(scope, { includeArchived: true })
    assert.equal(listed.items[0]!.title, '把第二句改得克制一点')
    assert.equal(listed.items[0]!.activeRunId, null)

    const renameRequest = uuid()
    await expectRejects(
      h.workbench.renameConversation!(scope, first, {
        requestId: renameRequest,
        expectedVersion: 999,
        title: '新标题',
      }),
      { code: 'REQUEST_CONFLICT', status: 409 },
    )
    const renamed = await h.workbench.renameConversation!(scope, first, {
      requestId: renameRequest,
      expectedVersion: listed.items[0]!.metadataVersion,
      title: '上新文案 · 改第二句',
    })
    assert.equal(renamed.item.title, '上新文案 · 改第二句')
    assert.equal(renamed.item.metadataVersion, listed.items[0]!.metadataVersion + 1)

    const second = await newConversation(h)
    const selected = await h.workbench.selectConversation!(scope, first, {
      requestId: uuid(),
      expectedVersion: renamed.item.metadataVersion,
    })
    assert.equal(selected.currentConversationId, first)
    assert.equal((await h.workbench.status(scope)).currentConversationId, first)
    await h.workbench.selectConversation!(scope, second, {
      requestId: uuid(),
      expectedVersion: 1,
    })
    const archived = await h.workbench.archiveConversation!(scope, second, {
      requestId: uuid(),
      expectedVersion: 1,
      archived: true,
    })
    assert.equal(archived.currentConversationId, null)
    assert.equal(archived.item.archived, true)
    await expectRejects(
      h.workbench.selectConversation!(scope, second, {
        requestId: uuid(),
        expectedVersion: archived.item.metadataVersion,
      }),
      { code: 'INVALID_INPUT', status: 400 },
    )

    const transcript = await h.workbench.getTranscript!(scope, {
      conversationId: first,
      runId,
      role: 'assistant',
    })
    assert.equal(transcript.available, true)
    assert.equal(transcript.text, '已收到。')
    const userTranscript = await h.workbench.getTranscript!(scope, {
      conversationId: first,
      runId,
      role: 'user',
    })
    assert.equal(userTranscript.text, '把第二句改得克制一点')
    assert.equal(await h.workbench.getNativeSession!(scope, first), 'native-session-1')
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})
