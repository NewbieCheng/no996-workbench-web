/**
 * Contract tests for the brand-side Knowledge / Memory same-origin clients.
 *
 * No real Host or network is used: every case injects a synthetic `request`
 * or replaces `globalThis.fetch` with a local stub. The tests cover route,
 * method and body shape; CAS `expectedHash` propagation; save read-back
 * verification; move conflict precheck; strict error-envelope mapping without
 * leaking raw response text; and the pure persona proposal helper.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { BrainProposalCreateRequestSchema } from '../../../shared/brain-contract.ts'
import {
  STUDIO_KNOWLEDGE_API_PREFIX,
  STUDIO_MEMORY_API_PREFIX,
  StudioKnowledgeError,
  StudioMemoryError,
  buildPersonaProposalInput,
  createStudioKnowledgeClient,
  createStudioMemoryClient,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge.ts'

function createSequenceRequest(steps) {
  const calls = []
  const request = async (...args) => {
    const [method, path, body] = args
    calls.push({ method, path, body, argCount: args.length })
    const step = steps[calls.length - 1]
    if (!step) throw new Error(`unexpected request ${method} ${path}`)
    assert.equal(method, step.method, `method for call ${calls.length}`)
    assert.equal(path, step.path, `path for call ${calls.length}`)
    if (step.body !== undefined) {
      assert.deepEqual(body, step.body)
      assert.equal(args.length, 3)
    } else if (method === 'GET') {
      assert.equal(args.length, 2)
    }
    return typeof step.response === 'function' ? step.response({ method, path, body }) : step.response
  }
  return { request, calls }
}

async function withStubFetch(handler, run) {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init })
    return handler(url, init)
  }
  try {
    return await run(calls)
  } finally {
    globalThis.fetch = original
  }
}

/* ------------------------------ knowledge -------------------------------- */

test('knowledge read routes use GET without bodies and search POSTs the documented fields', async () => {
  const { request, calls } = createSequenceRequest([
    { method: 'GET', path: `${STUDIO_KNOWLEDGE_API_PREFIX}/meta`, response: { libraryId: 'lib-1', revision: 3 } },
    { method: 'GET', path: `${STUDIO_KNOWLEDGE_API_PREFIX}/projects`, response: { projects: [], revision: 3 } },
    { method: 'GET', path: `${STUDIO_KNOWLEDGE_API_PREFIX}/tree`, response: { children: [], initialized: true } },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/search`,
      body: { query: '人设', limit: 5, includeArchive: true },
      response: { results: [] },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/search`,
      body: { query: '定位' },
      response: { results: [] },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/read`,
      body: { rel: '01-关于我/定位.md' },
      response: { rel: '01-关于我/定位.md', content: '# 定位', hash: 'hash-1', revision: 3 },
    },
  ])
  const client = createStudioKnowledgeClient({ request })

  assert.deepEqual(await client.meta(), { libraryId: 'lib-1', revision: 3 })
  assert.deepEqual(await client.projects(), { projects: [], revision: 3 })
  assert.deepEqual(await client.tree(), { children: [], initialized: true })
  assert.deepEqual(await client.search('人设', { limit: 5, includeArchive: true }), { results: [] })
  assert.deepEqual(await client.search('定位'), { results: [] })
  assert.deepEqual(await client.readDocument('01-关于我/定位.md'), {
    rel: '01-关于我/定位.md',
    content: '# 定位',
    hash: 'hash-1',
    revision: 3,
  })

  assert.equal(calls.length, 6)
  assert.equal(calls.filter((call) => call.method === 'GET').every((call) => call.argCount === 2), true)
  assert.equal(calls.filter((call) => call.method === 'POST').every((call) => call.argCount === 3), true)
})

test('knowledge create/save send exact bodies and save always requires expectedHash', async () => {
  const { request, calls } = createSequenceRequest([
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/create`,
      body: { dir: '01-关于我', name: '新人设.md', content: '# 新人设' },
      response: { rel: '01-关于我/新人设.md', hash: 'hash-created', revision: 4 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/create`,
      body: { name: '草稿', content: '' },
      response: { rel: '草稿.md', hash: 'hash-draft', revision: 5 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/save`,
      body: { rel: '01-关于我/新人设.md', content: '# 更新', expectedHash: 'hash-created' },
      response: { rel: '01-关于我/新人设.md', hash: 'hash-updated', revision: 6 },
    },
  ])
  const client = createStudioKnowledgeClient({ request })

  assert.deepEqual(await client.createDocument({ dir: '01-关于我', name: '新人设.md', content: '# 新人设' }), {
    rel: '01-关于我/新人设.md',
    hash: 'hash-created',
    revision: 4,
  })
  assert.deepEqual(await client.createDocument({ name: '草稿', content: '' }), {
    rel: '草稿.md',
    hash: 'hash-draft',
    revision: 5,
  })
  assert.deepEqual(
    await client.saveDocument({
      rel: '01-关于我/新人设.md',
      content: '# 更新',
      expectedHash: 'hash-created',
    }),
    { rel: '01-关于我/新人设.md', hash: 'hash-updated', revision: 6 },
  )

  const countBeforeInvalid = calls.length
  await assert.rejects(
    () => client.saveDocument({ rel: '01-关于我/新人设.md', content: '# no hash' }),
    (error) =>
      error instanceof StudioKnowledgeError &&
      error.status === 400 &&
      error.code === 'EXPECTED_HASH_REQUIRED',
  )
  await assert.rejects(
    () => client.saveDocument({ rel: '01-关于我/新人设.md', content: '# empty hash', expectedHash: '' }),
    (error) => error instanceof StudioKnowledgeError && error.code === 'EXPECTED_HASH_REQUIRED',
  )
  assert.equal(calls.length, countBeforeInvalid, 'missing/empty expectedHash must not call the Host')
  assert.equal(JSON.stringify(calls).includes('"content":"# no hash"'), false)
})

test('knowledge moveDocument prechecks the current hash and never calls move on conflict', async () => {
  const { request, calls } = createSequenceRequest([
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/read`,
      body: { rel: '01-关于我/定位.md' },
      response: { rel: '01-关于我/定位.md', content: '# 定位', hash: 'hash-current', revision: 7 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/move`,
      body: { rel: '01-关于我/定位.md', toDir: '02-用户与客户', newName: '定位-归档.md' },
      response: { rel: '02-用户与客户/定位-归档.md', previousRel: '01-关于我/定位.md', revision: 8 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/read`,
      body: { rel: '01-关于我/定位.md' },
      response: { rel: '01-关于我/定位.md', content: '# 定位', hash: 'hash-changed', revision: 9 },
    },
  ])
  const client = createStudioKnowledgeClient({ request })

  assert.deepEqual(
    await client.moveDocument({
      rel: '01-关于我/定位.md',
      toDir: '02-用户与客户',
      newName: '定位-归档.md',
      expectedHash: 'hash-current',
    }),
    { rel: '02-用户与客户/定位-归档.md', previousRel: '01-关于我/定位.md', revision: 8 },
  )
  assert.equal(calls.length, 2)
  assert.equal('expectedHash' in calls[1].body, false, 'move body only carries Host move fields')

  const countBeforeConflict = calls.length
  await assert.rejects(
    () =>
      client.moveDocument({
        rel: '01-关于我/定位.md',
        toDir: '02-用户与客户',
        newName: '定位-归档.md',
        expectedHash: 'hash-current',
      }),
    (error) =>
      error instanceof StudioKnowledgeError &&
      error.status === 409 &&
      error.code === 'HASH_CONFLICT',
  )
  assert.equal(calls.length, countBeforeConflict + 1, 'mismatch stops after the precheck read')
  assert.equal(calls.at(-1).path, `${STUDIO_KNOWLEDGE_API_PREFIX}/document/read`, 'no move call after conflict')

  const countBeforeMissing = calls.length
  await assert.rejects(
    () => client.moveDocument({ rel: '01-关于我/定位.md', toDir: '02-用户与客户' }),
    (error) => error instanceof StudioKnowledgeError && error.code === 'EXPECTED_HASH_REQUIRED',
  )
  assert.equal(calls.length, countBeforeMissing, 'missing expectedHash does not even read')
})

test('saveArchiveDocument update requires expectedHash, saves, re-reads and verifies the receipt', async () => {
  const verified = {
    rel: '01-关于我/人设定位.md',
    hash: 'hash-after',
    revision: 12,
    libraryId: 'lib-1',
    content: '## 定位\n清醒、长期主义、可验证。',
  }
  const { request, calls } = createSequenceRequest([
    {
      method: 'GET',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/meta`,
      response: { libraryId: 'lib-1', revision: 11 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/save`,
      body: {
        rel: '01-关于我/人设定位.md',
        content: verified.content,
        expectedHash: 'hash-before',
      },
      response: { rel: '01-关于我/人设定位.md', hash: 'hash-after', revision: 12 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/read`,
      body: { rel: '01-关于我/人设定位.md' },
      response: {
        rel: '01-关于我/人设定位.md',
        content: verified.content,
        hash: 'hash-after',
        revision: 12,
        editable: true,
        kind: 'document',
      },
    },
    {
      method: 'GET',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/meta`,
      response: { libraryId: 'lib-1', revision: 12 },
    },
  ])
  const client = createStudioKnowledgeClient({ request })

  const result = await client.saveArchiveDocument({
    mode: 'update',
    rel: '01-关于我/人设定位.md',
    content: verified.content,
    expectedHash: 'hash-before',
  })
  assert.deepEqual(result, verified)
  assert.deepEqual(Object.keys(result).sort(), ['content', 'hash', 'libraryId', 'rel', 'revision'])
  assert.deepEqual(
    calls.map((call) => `${call.method} ${call.path}`),
    [
      `GET ${STUDIO_KNOWLEDGE_API_PREFIX}/meta`,
      `POST ${STUDIO_KNOWLEDGE_API_PREFIX}/document/save`,
      `POST ${STUDIO_KNOWLEDGE_API_PREFIX}/document/read`,
      `GET ${STUDIO_KNOWLEDGE_API_PREFIX}/meta`,
    ],
  )
})

test('saveArchiveDocument create mode never sends an expectedHash and verifies the created document', async () => {
  const { request, calls } = createSequenceRequest([
    {
      method: 'GET',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/meta`,
      response: { libraryId: 'lib-1', revision: 20 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/create`,
      body: { dir: '07-内容资产/01-故事库', name: '新人设.md', content: '# 新人设' },
      response: { rel: '07-内容资产/01-故事库/新人设.md', hash: 'hash-new', revision: 21 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/read`,
      body: { rel: '07-内容资产/01-故事库/新人设.md' },
      response: {
        rel: '07-内容资产/01-故事库/新人设.md',
        content: '# 新人设',
        hash: 'hash-new',
        revision: 21,
      },
    },
    {
      method: 'GET',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/meta`,
      response: { libraryId: 'lib-1', revision: 21 },
    },
  ])
  const client = createStudioKnowledgeClient({ request })

  assert.deepEqual(
    await client.saveArchiveDocument({
      mode: 'create',
      dir: '07-内容资产/01-故事库',
      name: '新人设.md',
      content: '# 新人设',
    }),
    {
      rel: '07-内容资产/01-故事库/新人设.md',
      hash: 'hash-new',
      revision: 21,
      libraryId: 'lib-1',
      content: '# 新人设',
    },
  )
  assert.equal(calls[1].body.rel, undefined)
  assert.equal('rel' in calls[1].body, false)
  assert.equal('expectedHash' in calls[1].body, false)
})

test('saveArchiveDocument rejects missing update expectedHash before calling the Host', async () => {
  const { request, calls } = createSequenceRequest([])
  const client = createStudioKnowledgeClient({ request })
  await assert.rejects(
    () =>
      client.saveArchiveDocument({
        mode: 'update',
        rel: '01-关于我/人设定位.md',
        content: '正文',
      }),
    (error) => error instanceof StudioKnowledgeError && error.code === 'EXPECTED_HASH_REQUIRED',
  )
  assert.equal(calls.length, 0)
})

test('saveArchiveDocument fails verification when the read-back differs from the write receipt', async () => {
  const steps = [
    {
      method: 'GET',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/meta`,
      response: { libraryId: 'lib-1', revision: 30 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/save`,
      response: { rel: '01-关于我/人设定位.md', hash: 'hash-saved', revision: 31 },
    },
    {
      method: 'POST',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/document/read`,
      response: {
        rel: '01-关于我/人设定位.md',
        content: '被另一次写入覆盖的正文',
        hash: 'hash-other',
        revision: 32,
      },
    },
    {
      method: 'GET',
      path: `${STUDIO_KNOWLEDGE_API_PREFIX}/meta`,
      response: { libraryId: 'lib-1', revision: 32 },
    },
  ]
  const { request } = createSequenceRequest(steps)
  const client = createStudioKnowledgeClient({ request })
  await assert.rejects(
    () =>
      client.saveArchiveDocument({
        mode: 'update',
        rel: '01-关于我/人设定位.md',
        content: '本应保存的正文',
        expectedHash: 'hash-before',
      }),
    (error) =>
      error instanceof StudioKnowledgeError &&
      error.status === 409 &&
      error.code === 'VERIFY_FAILED',
  )
})

/* ------------------------------ transport -------------------------------- */

test('default fetch transport sends same-origin JSON credentials and maps error envelopes', async () => {
  await withStubFetch(
    async () =>
      new Response(
        JSON.stringify({
          error: { code: 'HASH_CONFLICT', message: '文件已被外部修改，请重新读取', action: 'reload' },
        }),
        { status: 409, headers: { 'content-type': 'application/json' } },
      ),
    async (calls) => {
      const client = createStudioKnowledgeClient()
      await assert.rejects(
        () =>
          client.saveDocument({
            rel: '01-关于我/人设定位.md',
            content: '新正文',
            expectedHash: 'hash-old',
          }),
        (error) => {
          assert.ok(error instanceof StudioKnowledgeError)
          assert.equal(error.status, 409)
          assert.equal(error.code, 'HASH_CONFLICT')
          assert.equal(error.message, '文件已被外部修改，请重新读取')
          assert.equal(error.action, 'reload')
          return true
        },
      )
      assert.equal(calls.length, 1)
      const call = calls[0]
      assert.equal(call.url, `${STUDIO_KNOWLEDGE_API_PREFIX}/document/save`)
      assert.equal(call.init.method, 'POST')
      assert.equal(call.init.credentials, 'same-origin')
      assert.equal(call.init.cache, 'no-store')
      assert.equal(call.init.headers.accept, 'application/json')
      assert.equal(call.init.headers['content-type'], 'application/json')
      assert.deepEqual(JSON.parse(call.init.body), {
        rel: '01-关于我/人设定位.md',
        content: '新正文',
        expectedHash: 'hash-old',
      })
    },
  )
})

test('default fetch transport GET omits body/content-type and keeps same-origin cache controls', async () => {
  await withStubFetch(
    async () =>
      new Response(JSON.stringify({ libraryId: 'lib-http', revision: 1 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    async (calls) => {
      const client = createStudioKnowledgeClient()
      assert.deepEqual(await client.meta(), { libraryId: 'lib-http', revision: 1 })
      assert.equal(calls.length, 1)
      assert.equal(calls[0].url, `${STUDIO_KNOWLEDGE_API_PREFIX}/meta`)
      assert.equal(calls[0].init.method, 'GET')
      assert.equal(calls[0].init.credentials, 'same-origin')
      assert.equal(calls[0].init.cache, 'no-store')
      assert.equal(calls[0].init.body, undefined)
      assert.equal(calls[0].init.headers['content-type'], undefined)
    },
  )
})

test('non-envelope HTTP errors and network failures never expose raw response or transport text', async () => {
  const secret = 'SECRET_RAW_RESPONSE_TOKEN_9f3a'
  await withStubFetch(
    async () => new Response(secret, { status: 500 }),
    async () => {
      const client = createStudioKnowledgeClient()
      await assert.rejects(
        () => client.meta(),
        (error) => {
          assert.ok(error instanceof StudioKnowledgeError)
          assert.equal(error.status, 500)
          assert.equal(error.code, 'HTTP_500')
          assert.equal(error.message, '请求失败（HTTP 500）')
          assert.equal(error.message.includes(secret), false)
          return true
        },
      )
    },
  )

  await withStubFetch(
    async () => {
      throw new Error('SECRET_SOCKET_DETAIL_7b21')
    },
    async () => {
      const client = createStudioKnowledgeClient()
      await assert.rejects(
        () => client.meta(),
        (error) => {
          assert.ok(error instanceof StudioKnowledgeError)
          assert.equal(error.status, 0)
          assert.equal(error.code, 'NETWORK_ERROR')
          assert.equal(error.message.includes('SECRET_SOCKET_DETAIL_7b21'), false)
          assert.match(error.message, /无法连接到当前空间的服务/)
          return true
        },
      )
    },
  )
})

test('clients refuse absolute/external base paths and non-prefix request paths', async () => {
  for (const basePath of [
    'https://evil.example/api/workbench-knowledge',
    'http://127.0.0.1:9999/api/workbench-knowledge',
    '//evil.example/api/workbench-knowledge',
    '/api/workbench-memory',
    '/api/workbench-knowledge/../other',
    '/api/workbench-knowledge//nested',
  ]) {
    assert.throws(
      () => createStudioKnowledgeClient({ basePath }),
      (error) => error instanceof StudioKnowledgeError && error.code === 'INVALID_BASE_PATH',
      `basePath should be rejected: ${basePath}`,
    )
  }

  const calls = []
  const request = async (...args) => {
    calls.push(args)
    return { ok: true }
  }
  const custom = createStudioKnowledgeClient({ basePath: '/api/workbench-knowledge/', request })
  await custom.meta()
  assert.equal(calls.length, 1)
  assert.equal(calls[0][1], '/api/workbench-knowledge/meta')
})

test('memory errors map to StudioMemoryError with envelope fields', async () => {
  await withStubFetch(
    async () =>
      new Response(
        JSON.stringify({
          error: { code: 'REQUEST_CONFLICT', message: '提案已审核，不能重复审核', action: 'review' },
        }),
        { status: 409, headers: { 'content-type': 'application/json' } },
      ),
    async (calls) => {
      const client = createStudioMemoryClient()
      await assert.rejects(
        () => client.reviewProposal({ proposalId: 'prop_abc123', decision: 'accept' }),
        (error) => {
          assert.ok(error instanceof StudioMemoryError)
          assert.equal(error.status, 409)
          assert.equal(error.code, 'REQUEST_CONFLICT')
          assert.equal(error.message, '提案已审核，不能重复审核')
          assert.equal(error.action, 'review')
          return true
        },
      )
      assert.equal(calls[0].url, `${STUDIO_MEMORY_API_PREFIX}/brain/proposal/review`)
      assert.equal(calls[0].init.method, 'POST')
      assert.equal(calls[0].init.credentials, 'same-origin')
      assert.deepEqual(JSON.parse(calls[0].init.body), { proposalId: 'prop_abc123', decision: 'accept' })
    },
  )
})

/* -------------------------------- memory --------------------------------- */

test('memory client routes status/snapshot/proposal/entity/overview and returns host receipts unchanged', async () => {
  const statusPayload = { state: 'ready', snapshotRevision: 4 }
  const snapshotPayload = { revision: 4, documents: [], templates: [], entities: [], proposals: [], activities: [] }
  const pendingProposal = { id: 'prop_pending1', status: 'pending', kind: 'new' }
  const createReceipt = { proposal: pendingProposal, created: true }
  const reviewReceipt = {
    outcome: 'accepted',
    proposal: { ...pendingProposal, status: 'accepted' },
    document: null,
    created: false,
    replacedRevision: null,
  }
  const entityReceipt = { entity: { id: 'per_1', type: 'persona', name: '长期主义者' }, entities: [] }
  const overviewPayload = {
    configured: true,
    native: true,
    nativeTurnInjection: true,
    paused: false,
    aggregateEnabled: false,
    knowledgeAvailable: true,
    turns: [],
    notes: [],
    receipts: [],
    degraded: false,
    lastErrorCode: null,
  }

  const calls = []
  const request = async (...args) => {
    calls.push(args)
    const [method, path, body] = args
    if (method === 'GET' && path === `${STUDIO_MEMORY_API_PREFIX}/brain/status`) return statusPayload
    if (method === 'POST' && path === `${STUDIO_MEMORY_API_PREFIX}/brain/snapshot`) {
      assert.deepEqual(body, {})
      assert.equal(args.length, 3)
      return snapshotPayload
    }
    if (method === 'POST' && path === `${STUDIO_MEMORY_API_PREFIX}/brain/proposal/create`) return createReceipt
    if (method === 'POST' && path === `${STUDIO_MEMORY_API_PREFIX}/brain/proposal/review`) return reviewReceipt
    if (method === 'POST' && path === `${STUDIO_MEMORY_API_PREFIX}/brain/entity`) return entityReceipt
    if (method === 'GET' && path.startsWith(`${STUDIO_MEMORY_API_PREFIX}/auto/overview`)) return overviewPayload
    return assert.fail(`unexpected request ${method} ${path}`)
  }
  const client = createStudioMemoryClient({ request })

  assert.equal(await client.brainStatus(), statusPayload)
  assert.equal(await client.brainSnapshot(), snapshotPayload)

  const proposalInput = {
    title: '人设定位',
    body: '长期主义、清醒表达',
    templateKey: 'persona',
    sourceKind: 'conversation',
    sourceText: '用户原话',
  }
  const created = await client.createProposal(proposalInput)
  assert.equal(created, createReceipt)
  assert.equal(created.proposal.status, 'pending')
  assert.deepEqual(calls.at(-1), ['POST', `${STUDIO_MEMORY_API_PREFIX}/brain/proposal/create`, proposalInput])
  assert.equal(calls.length, 3, 'createProposal must not trigger an automatic review/send')

  const reviewInput = {
    proposalId: 'prop_pending1',
    decision: 'accept',
    resolution: 'keep_both',
    overrides: { title: '修改后的标题' },
  }
  assert.equal(await client.reviewProposal(reviewInput), reviewReceipt)
  assert.deepEqual(calls.at(-1), ['POST', `${STUDIO_MEMORY_API_PREFIX}/brain/proposal/review`, reviewInput])

  const entityInput = { action: 'create', type: 'persona', name: '长期主义者', description: '人设主体' }
  assert.equal(await client.createEntity(entityInput), entityReceipt)
  assert.deepEqual(calls.at(-1), ['POST', `${STUDIO_MEMORY_API_PREFIX}/brain/entity`, entityInput])

  assert.equal(await client.autoOverview(), overviewPayload)
  assert.deepEqual(calls.at(-1), ['GET', `${STUDIO_MEMORY_API_PREFIX}/auto/overview`])

  assert.equal(await client.autoOverview({ sessionId: 'session/1 2', limit: 5 }), overviewPayload)
  assert.deepEqual(calls.at(-1), [
    'GET',
    `${STUDIO_MEMORY_API_PREFIX}/auto/overview?sessionId=session%2F1%202&limit=5`,
  ])

  assert.equal(await client.autoOverview('session-3'), overviewPayload)
  assert.deepEqual(calls.at(-1), [
    'GET',
    `${STUDIO_MEMORY_API_PREFIX}/auto/overview?sessionId=session-3`,
  ])
})

test('buildPersonaProposalInput is pure, sets templateKey explicitly, and invents no fields/ids', async () => {
  const calls = []
  const request = async (...args) => {
    calls.push(args)
    throw new Error('helper must not call the Host')
  }
  const client = createStudioMemoryClient({ request })

  const minimal = buildPersonaProposalInput({ title: '我的人设定位', body: '## 定位\n长期主义与清醒表达' })
  assert.deepEqual(minimal, {
    templateKey: 'persona',
    title: '我的人设定位',
    body: '## 定位\n长期主义与清醒表达',
  })
  assert.deepEqual(Object.keys(minimal).sort(), ['body', 'templateKey', 'title'])
  for (const absent of [
    'type',
    'scope',
    'projectId',
    'bindings',
    'privacy',
    'authority',
    'attribution',
    'confidence',
    'tags',
    'sources',
    'validFrom',
    'validTo',
    'rationale',
    'sourceKind',
    'sourceText',
    'requestId',
    'idempotencyKey',
    'proposalId',
    'targetId',
    'decision',
    'autoSuggest',
  ]) {
    assert.equal(absent in minimal, false, `helper must not invent ${absent}`)
  }

  const complete = buildPersonaProposalInput({
    title: '人设定位',
    body: '## 定位\n长期主义',
    bindings: { personaId: 'per_abc123', channel: 'xiaohongshu' },
    scope: 'workspace',
    projectId: null,
    privacy: 'internal',
    sourceKind: 'conversation',
    sourceText: '用户明确确认的原话',
    requestId: '11111111-1111-4111-8111-111111111111',
    idempotencyKey: 'persona-proposal-0001',
  })
  assert.equal(complete.templateKey, 'persona')
  assert.equal('projectId' in complete, true)
  assert.equal(complete.projectId, null)
  assert.deepEqual(
    BrainProposalCreateRequestSchema.parse(complete),
    complete,
    'helper output must satisfy the strict BrainProposalCreateRequest contract unchanged',
  )
  assert.equal(JSON.stringify(complete).includes('"type"'), false)
  assert.equal(JSON.stringify(complete).includes('"decision"'), false)

  const viaClient = client.buildPersonaProposalInput({ title: '标题', body: '正文' })
  assert.deepEqual(viaClient, { templateKey: 'persona', title: '标题', body: '正文' })
  assert.equal(calls.length, 0, 'constructing the client and using the helper make zero host calls')
})

test('persona proposal created via client keeps pending template/fields and is not auto-reviewed', async () => {
  const personaInput = buildPersonaProposalInput({
    title: '清醒长期主义者',
    body: '## 定位\n用长期验证替代短期情绪。',
    bindings: { personaId: 'per_abc123' },
    scope: 'personal',
    projectId: null,
    privacy: 'private',
    sourceKind: 'manual',
    sourceText: '本人明确写下的定位',
    idempotencyKey: 'persona-0001',
  })
  const parsedInput = BrainProposalCreateRequestSchema.parse(personaInput)
  const receipt = {
    proposal: { id: 'prop_created1', status: 'pending', templateKey: 'persona' },
    created: true,
  }
  const calls = []
  const request = async (...args) => {
    calls.push(args)
    const [method, path, body] = args
    assert.equal(method, 'POST')
    assert.equal(path, `${STUDIO_MEMORY_API_PREFIX}/brain/proposal/create`)
    assert.deepEqual(body, parsedInput)
    return receipt
  }
  const client = createStudioMemoryClient({ request })
  const result = await client.createProposal(personaInput)

  assert.equal(result, receipt)
  assert.equal(result.proposal.status, 'pending')
  assert.equal(calls.length, 1)
  assert.equal(calls.some((call) => call[1].includes('/proposal/review')), false)
  assert.equal('decision' in calls[0][2], false)
  assert.equal('reviewedAt' in calls[0][2], false)
  assert.equal(calls[0][2].templateKey, 'persona')
})
