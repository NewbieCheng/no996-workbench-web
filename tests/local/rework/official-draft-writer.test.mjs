import assert from 'node:assert/strict'
import test from 'node:test'
import {
  attachOfficialDraftImage,
  resolveDraftImageTarget,
  sanitizeDraftAttachmentName,
  writeOfficialDraft,
} from '../../../plugins/workbench-brand/src/client/chat/draft-writer.ts'

test('prefers public append transaction, rechecks binding and restores focus', () => {
  let focused = 0
  let legacyCalled = 0
  const calls = []
  const services = {
    sessions: {
      binding: (id) => ({ id, generation: 2 }),
      scope: (id) => ({ id }),
    },
    conversation: {
      input: {
        requestDraftInitialization(binding, options) {
          calls.push([binding, options])
          return 'applied'
        },
        for: () => ({ focus: () => { focused += 1 } }),
        shell: () => ({ setDraft: () => { legacyCalled += 1 } }),
      },
    },
  }
  assert.equal(writeOfficialDraft(services, 's-1', '〔指哪改｜标题〕请只修改这里：'), true)
  assert.deepEqual(calls, [[{ id: 's-1', generation: 2 }, {
    prompt: '〔指哪改｜标题〕请只修改这里：',
    whenDraftExists: 'append',
  }]])
  assert.equal(focused, 1)
  assert.equal(legacyCalled, 0)
})

test('preserved or blocked public transaction refuses fallback overwrite', () => {
  for (const result of ['preserved', 'blocked', 'unexpected']) {
    let fallback = 0
    const services = {
      sessions: { binding: () => ({ id: 's-1' }) },
      conversation: {
        input: {
          requestDraftInitialization: () => result,
          shell: () => ({ setDraft: () => { fallback += 1 } }),
        },
      },
    }
    assert.equal(writeOfficialDraft(services, 's-1', '选区说明'), false)
    assert.equal(fallback, 0)
  }
})

test('legacy fallback only fills a plain empty draft and preserves attachments', () => {
  for (const [state, expected] of [
    [{ draft: '', phase: 'plain' }, true],
    [{ draft: '', phase: 'plain', attachmentIds: [] }, true],
    [{ draft: '已有字', phase: 'plain' }, false],
    [{ draft: '', phase: 'composing' }, false],
    [{ draft: '', phase: 'plain', attachmentIds: ['a-1'] }, false],
    [undefined, false],
  ]) {
    let writes = 0
    const services = {
      conversation: {
        input: {
          shell: () => ({
            state: { get: () => state },
            setDraft: () => { writes += 1 },
          }),
        },
      },
    }
    assert.equal(writeOfficialDraft(services, 's-1', '选区说明'), expected)
    assert.equal(writes, expected ? 1 : 0)
  }
})

test('empty input, unavailable service and thrown errors never report a draft placed', () => {
  assert.equal(writeOfficialDraft({}, 's-1', '选区说明'), false)
  assert.equal(writeOfficialDraft({}, '', '选区说明'), false)
  assert.equal(writeOfficialDraft({}, 's-1', '   '), false)
  assert.equal(writeOfficialDraft({
    conversation: { input: { shell: () => { throw new Error('offline') } } },
  }, 's-1', '选区说明'), false)
})

function attachmentFixture(options = {}) {
  const calls = {
    created: [],
    added: [],
    releasedBulk: [],
    releasedOne: [],
    forScopes: [],
    textRequests: 0,
    submits: 0,
    sends: 0,
  }
  const draft = options.draft ?? { id: 'draft-1', kind: 'image', previewUrl: 'blob:synthetic' }
  const conversation = {
    input: {
      requestDraftInitialization() {
        calls.textRequests += 1
        return 'applied'
      },
      for(scope) {
        calls.forScopes.push(scope)
        if (options.missingFacade) return undefined
        return {
          addAttachments(ids) {
            calls.added.push(ids)
            if (options.addThrows) throw new Error('busy')
            return options.addResult ?? true
          },
        }
      },
    },
    createDrafts(sessionId, files, uploadImages) {
      calls.created.push({ sessionId, files, uploadImages })
      if (options.createThrows) throw new Error('refused')
      return options.createResult ?? [draft]
    },
    releaseDraftAttachments(drafts) {
      calls.releasedBulk.push(drafts)
    },
    releaseDraftAttachment(id) {
      calls.releasedOne.push(id)
    },
    sendSession() {
      calls.sends += 1
      throw new Error('must never send')
    },
  }
  if (options.individualRelease) delete conversation.releaseDraftAttachments
  const sessions = {
    binding(sessionId) {
      return options.noBinding ? undefined : {
        session: {
          getSnapshot: () => ({ subagent: options.subagent ?? null }),
        },
      }
    },
    scope(sessionId) {
      return options.noScope ? undefined : { scopedSession: sessionId }
    },
  }
  return { services: { conversation, sessions }, calls }
}

const PNG = () => new Blob(['synthetic-png-bytes'], { type: 'image/png' })

test('explicit attach stages only one image draft on the retained ordinary session and never sends', () => {
  const fixture = attachmentFixture()
  const result = attachOfficialDraftImage(fixture.services, 'session-1', {
    blob: PNG(),
    fileName: 'product-images-局部选区.png',
  })
  assert.deepEqual(result, { ok: true, mode: 'upload' })
  assert.equal(fixture.calls.created.length, 1)
  assert.equal(fixture.calls.created[0].sessionId, 'session-1')
  assert.equal(fixture.calls.created[0].uploadImages, true)
  const file = fixture.calls.created[0].files[0]
  assert.equal(file instanceof File, true)
  assert.equal(file.name, 'product-images-局部选区.png')
  assert.equal(file.type, 'image/png')
  assert.deepEqual(fixture.calls.added, [['draft-1']])
  assert.deepEqual(fixture.calls.forScopes, [{ scopedSession: 'session-1' }])
  assert.equal(fixture.calls.releasedBulk.length, 0)
  assert.equal(fixture.calls.releasedOne.length, 0)
  assert.equal(fixture.calls.textRequests, 0)
  assert.equal(fixture.calls.submits, 0)
  assert.equal(fixture.calls.sends, 0)
})

test('subagent continuations keep the image inline instead of starting an upload', () => {
  const fixture = attachmentFixture({ subagent: { address: { mode: 'continuable' } } })
  assert.deepEqual(attachOfficialDraftImage(fixture.services, 'session-child', {
    blob: PNG(),
    fileName: 'detail-page-crop.png',
  }), { ok: true, mode: 'inline' })
  assert.equal(fixture.calls.created[0].uploadImages, false)
  assert.deepEqual(fixture.calls.added, [['draft-1']])
  assert.equal(fixture.calls.sends, 0)
})

test('a blocked or throwing admission releases the created draft and reports no attachment', () => {
  for (const [options, code] of [
    [{ addResult: false }, 'blocked'],
    [{ addThrows: true }, 'blocked'],
    [{ createThrows: true }, 'failed'],
  ]) {
    const fixture = attachmentFixture(options)
    const result = attachOfficialDraftImage(fixture.services, 'session-1', {
      blob: PNG(),
      fileName: 'crop.png',
    })
    assert.equal(result.ok, false)
    assert.equal(result.code, code)
    if (options.createThrows) {
      assert.equal(fixture.calls.releasedBulk.length, 0)
    } else {
      assert.equal(fixture.calls.releasedBulk.length, 1)
      assert.equal(fixture.calls.releasedBulk[0][0].id, 'draft-1')
    }
    assert.equal(fixture.calls.sends, 0)
  }
})

test('invalid returned drafts are cleaned up through the single-id fallback', () => {
  const fixture = attachmentFixture({
    createResult: [{ id: 'draft-file', kind: 'file' }],
    individualRelease: true,
  })
  const result = attachOfficialDraftImage(fixture.services, 'session-1', {
    blob: PNG(),
    fileName: 'crop.png',
  })
  assert.equal(result.ok, false)
  assert.equal(result.code, 'failed')
  assert.deepEqual(fixture.calls.releasedOne, ['draft-file'])
  assert.equal(fixture.calls.added.length, 0)
})

test('unbound, unavailable and invalid local images return honest failure without creating drafts', () => {
  for (const [fixture, code] of [
    [attachmentFixture({ noBinding: true }), 'session-unbound'],
    [attachmentFixture({ noScope: true }), 'session-unbound'],
    [attachmentFixture({ missingFacade: true }), 'session-unbound'],
  ]) {
    const result = attachOfficialDraftImage(fixture.services, 'session-1', {
      blob: PNG(),
      fileName: 'crop.png',
    })
    assert.equal(result.ok, false)
    assert.equal(result.code, code)
    assert.equal(fixture.calls.created.length, 0)
  }
  const unavailable = attachmentFixture()
  delete unavailable.services.conversation.createDrafts
  assert.equal(attachOfficialDraftImage(unavailable.services, 'session-1', {
    blob: PNG(),
    fileName: 'crop.png',
  }).code, 'unavailable')
  assert.equal(attachOfficialDraftImage({}, 'session-1', { blob: PNG(), fileName: 'crop.png' }).code, 'unavailable')
  assert.equal(attachOfficialDraftImage(attachmentFixture().services, '  ', {
    blob: PNG(),
    fileName: 'crop.png',
  }).code, 'unavailable')
  for (const input of [
    null,
    {},
    { blob: new Blob([], { type: 'image/png' }), fileName: 'crop.png' },
    { blob: new Blob(['jpeg'], { type: 'image/jpeg' }), fileName: 'crop.png' },
    { blob: new Blob(['text'], { type: 'text/plain' }), fileName: 'crop.png' },
  ]) {
    const fixture = attachmentFixture()
    const result = attachOfficialDraftImage(fixture.services, 'session-1', input)
    assert.equal(result.ok, false)
    assert.equal(result.code, 'invalid-input')
    assert.equal(fixture.calls.created.length, 0)
  }
})

test('attachment filenames are flattened to one safe display name', () => {
  assert.equal(sanitizeDraftAttachmentName('..\\..\\page-局部选区.png'), 'page-局部选区.png')
  assert.equal(sanitizeDraftAttachmentName('folder/crop.png'), 'crop.png')
  assert.equal(sanitizeDraftAttachmentName('bad\u0000name:*?.png'), 'bad-name---.png')
  assert.equal(sanitizeDraftAttachmentName('   '), 'draft-image.png')
  assert.equal(sanitizeDraftAttachmentName(null), 'draft-image.png')
  assert.equal(sanitizeDraftAttachmentName('x'.repeat(200)).length, 80)
  const fixture = attachmentFixture()
  attachOfficialDraftImage(fixture.services, 'session-1', {
    blob: PNG(),
    fileName: '../../escape/../作品-选区.png',
  })
  assert.equal(fixture.calls.created[0].files[0].name, '作品-选区.png')
})

test('attachment routing requires the open session to match the verified source session', () => {
  assert.deepEqual(resolveDraftImageTarget({ kind: 'session', sessionId: 's-1' }, 's-1'), {
    ok: true,
    sessionId: 's-1',
  })
  assert.equal(resolveDraftImageTarget({ kind: 'session', sessionId: 's-1' }).ok, true)
  for (const [target, expected, pattern] of [
    [null, 's-1', /请先打开/],
    [{ kind: 'new' }, 's-1', /请先打开/],
    [{ kind: 'session', sessionId: '' }, 's-1', /请先打开/],
    [{ kind: 'session', sessionId: 's-other' }, 's-1', /不是这张作品/],
    [{ kind: 'session', sessionId: 's-1' }, '', /不是这张作品/],
  ]) {
    const result = resolveDraftImageTarget(target, expected)
    assert.equal(result.ok, false)
    assert.match(result.message, pattern)
  }
})
