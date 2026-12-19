import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as A from '../../../shared/memory-auto-contract.ts'
import * as BC from '../../../shared/brain-contract.ts'
import { createBrainService } from '../../../server/brain/index.ts'
import type { BrainService } from '../../../server/brain/index.ts'
import { createMemoryAutomation } from '../../../server/memory-engine/auto.ts'
import type { MemoryAutomation } from '../../../server/memory-engine/auto.ts'

const BINDING = { personaId: 'persona_lin', channel: 'moments' } as const
const SPACE_ID = 'space_a'
const WORKSPACE_DIR = '/workspace/project-a'

function hashText(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

interface MockDoc {
  rel: string
  title: string
  excerpt: string
  text: string
  hash: string
  revision: number
}

function createMockKnowledge() {
  const docs = new Map<string, MockDoc>()
  const offerCalls: A.MemoryAutoKnowledgeOfferInput[] = []
  const offers = new Map<string, { rel: string; revision: number }>()
  const state = {
    available: true,
    searchReason: 'LIBRARY_LOCKED',
    lastSearchQuery: null as string | null,
    lastSearchLimit: null as number | null,
    offerFailCode: null as string | null,
    offerThrows: false,
    offerThrowsOnce: false,
    forceDuplicate: false,
    forceDuplicateRel: '03-收集箱/03-聊天记录/previous.md',
    forceDuplicateRevision: 9,
    resolveCalls: 0,
  }
  function add(rel: string, title: string, text: string): MockDoc {
    const doc: MockDoc = {
      rel,
      title,
      excerpt: text.slice(0, 120),
      text,
      hash: hashText(text),
      revision: 1,
    }
    docs.set(rel, doc)
    return doc
  }
  function update(rel: string, text: string): MockDoc {
    const doc = docs.get(rel)
    assert.ok(doc, `missing mock doc ${rel}`)
    doc.text = text
    doc.excerpt = text.slice(0, 120)
    doc.hash = hashText(text)
    doc.revision += 1
    return doc
  }
  function remove(rel: string): void {
    docs.delete(rel)
  }
  const provider: A.MemoryAutoKnowledgeProvider = {
    search(query, options) {
      state.lastSearchQuery = query
      state.lastSearchLimit = options.limit
      if (!state.available) return { available: false, items: [], reason: state.searchReason }
      const tokens = new Set<string>()
      for (const run of query.toLowerCase().match(/[\u3400-\u9fff]+|[a-z0-9]+/g) ?? []) {
        if (/^[a-z0-9]+$/.test(run)) {
          if (run.length >= 2) tokens.add(run)
        } else {
          for (let i = 0; i < run.length - 1; i += 1) tokens.add(run.slice(i, i + 2))
        }
      }
      const matches = [...docs.values()]
        .filter((doc) => {
          const hay = `${doc.title}\n${doc.excerpt}\n${doc.text}`.toLowerCase()
          if (tokens.size === 0) return true
          for (const token of tokens) if (hay.includes(token)) return true
          return false
        })
        .sort((a, b) => a.rel.localeCompare(b.rel))
        .slice(0, options.limit)
        .map((doc) => ({
          id: `kb:${doc.rel}`,
          rel: doc.rel,
          title: doc.title,
          excerpt: doc.excerpt,
          hash: doc.hash,
          revision: doc.revision,
        }))
      return { available: true, items: matches, reason: undefined }
    },
    resolve(ref) {
      state.resolveCalls += 1
      if (!state.available) return { available: false, reason: state.searchReason }
      const key = typeof ref === 'string' ? ref : (ref.rel ?? ref.id)
      let doc: MockDoc | undefined
      for (const candidate of docs.values()) {
        if (candidate.rel === key || `kb:${candidate.rel}` === key) {
          doc = candidate
          break
        }
      }
      if (!doc) return { available: false, reason: 'NOT_INDEXED' }
      return {
        available: true,
        id: `kb:${doc.rel}`,
        rel: doc.rel,
        title: doc.title,
        hash: doc.hash,
        revision: doc.revision,
      }
    },
    offerCollection(input) {
      offerCalls.push(input)
      if (state.offerThrows || state.offerThrowsOnce) {
        if (state.offerThrowsOnce) state.offerThrows = true
        throw new Error('mock offer failure')
      }
      if (state.offerFailCode) {
        return { ok: false, duplicate: false, status: 'rejected', error: { code: state.offerFailCode, message: 'mock reject' } }
      }
      if (state.forceDuplicate) {
        return {
          ok: true,
          duplicate: true,
          rel: state.forceDuplicateRel,
          revision: state.forceDuplicateRevision,
          status: 'pending',
        }
      }
      const existing = offers.get(input.turnKey)
      if (existing) {
        return { ok: true, duplicate: true, rel: existing.rel, revision: existing.revision, status: 'pending' }
      }
      const rel = `03-收集箱/03-聊天记录/${input.turnKey}.md`
      const revision = offers.size + 1
      offers.set(input.turnKey, { rel, revision })
      return { ok: true, duplicate: false, rel, revision, status: 'pending' }
    },
  }
  return { provider, state, docs, add, update, remove, offerCalls, offers }
}

interface Fixture {
  root: string
  brain: BrainService
  auto: MemoryAutomation
  clock: { now: Date }
  mock: ReturnType<typeof createMockKnowledge>
  providerEnabled: { value: boolean }
}

async function setup(
  t: { after: (fn: () => unknown) => void },
  withProvider = true,
): Promise<Fixture> {
  const root = await mkdtemp(join(tmpdir(), 'no996-memory-auto-kb-'))
  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  const clock = { now: new Date(Date.now() + 60_000) }
  const mock = createMockKnowledge()
  const providerEnabled = { value: withProvider }
  const auto = createMemoryAutomation({
    rootDir: root,
    brain,
    spaceId: SPACE_ID,
    workspaceDir: WORKSPACE_DIR,
    now: () => clock.now.toISOString(),
    knowledge: () => (providerEnabled.value ? mock.provider : null),
  })
  t.after(async () => {
    auto.close()
    await rm(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 })
  })
  return { root, brain, auto, clock, mock, providerEnabled }
}

function claimInput(overrides: Partial<A.MemoryAutoClaimInput> = {}): A.MemoryAutoClaimInput {
  return {
    sessionId: 'sess-kb',
    turn: '1',
    userMessageId: 'msg-kb',
    spaceId: SPACE_ID,
    workspaceDir: WORKSPACE_DIR,
    binding: { ...BINDING },
    text: '项目A主图浅色背景规范是什么？',
    ...overrides,
  }
}

async function saveRule(brain: BrainService, title: string, body: string): Promise<BC.BrainDocument> {
  const saved = await brain.saveDocument({
    title,
    body,
    type: 'rule',
    scope: 'workspace',
    bindings: { personaId: BINDING.personaId, channel: BINDING.channel },
    privacy: 'internal',
    tags: ['writing'],
  })
  return saved.document
}

async function claimAssembleCarry(
  fx: Fixture,
  input: A.MemoryAutoClaimInput,
): Promise<{ turnKey: string; assemble: A.MemoryAutoAssembleResult }> {
  const claim = await fx.auto.beginClaim(input)
  const assemble = await fx.auto.assemble({
    turnKey: claim.turnKey,
    sessionId: input.sessionId,
    text: input.text,
    binding: input.binding ?? { ...BINDING },
  })
  if (assemble.block) {
    await fx.auto.markCarried({
      turnKey: claim.turnKey,
      sessionId: input.sessionId,
      runtimeContextText: `runtime context\n${assemble.block}\n`,
    })
  }
  return { turnKey: claim.turnKey, assemble }
}

test('single install without knowledge provider recalls memory normally; provider unavailable/throw never blocks memory recall', async (t) => {
  const fx = await setup(t, false)
  const rule = await saveRule(fx.brain, '主图浅色规范', '主图统一使用浅色背景，保留品牌留白。')
  const { assemble } = await claimAssembleCarry(fx, claimInput({ sessionId: 'sess-no-provider' }))
  assert.equal(assemble.outcome, 'assembled')
  assert.ok(assemble.items.some((item) => item.kind === 'memory' && item.id === rule.id))
  assert.ok(assemble.items.every((item) => item.kind !== 'knowledge'))
  assert.equal((await fx.auto.listState()).sources.length, 0)
  const reval = await fx.auto.revalidateSources()
  assert.equal(reval.checked, 0)
  assert.equal(reval.changed, false)

  // Provider available=false for search (locked/uninitialized): memory still recalled, no throw.
  const fx2 = await setup(t, true)
  const rule2 = await saveRule(fx2.brain, '主图浅色规范', '主图统一使用浅色背景，保留品牌留白。')
  fx2.mock.state.available = false
  const { assemble: out2 } = await claimAssembleCarry(fx2, claimInput({ sessionId: 'sess-kb-unavailable' }))
  assert.equal(out2.outcome, 'assembled')
  assert.ok(out2.items.some((item) => item.kind === 'memory' && item.id === rule2.id))
  assert.ok(out2.items.every((item) => item.kind !== 'knowledge'))
  assert.equal((await fx2.auto.listState()).sources.length, 0)

  // Provider search throws: still memory-only, no throw.
  const fx3 = await setup(t, false)
  const rule3 = await saveRule(fx3.brain, '主图浅色规范', '主图统一使用浅色背景，保留品牌留白。')
  const throwing: A.MemoryAutoKnowledgeProvider = {
    search() {
      throw new Error('search boom')
    },
    resolve() {
      throw new Error('resolve boom')
    },
    offerCollection() {
      throw new Error('offer boom')
    },
  }
  const auto3 = createMemoryAutomation({
    rootDir: fx3.root,
    brain: fx3.brain,
    spaceId: SPACE_ID,
    workspaceDir: WORKSPACE_DIR,
    now: () => fx3.clock.now.toISOString(),
    knowledge: () => throwing,
  })
  t.after(() => auto3.close())
  const c3 = await auto3.beginClaim(claimInput({ sessionId: 'sess-throw' }))
  const a3 = await auto3.assemble({
    turnKey: c3.turnKey,
    sessionId: 'sess-throw',
    text: '项目A主图浅色背景规范是什么？',
    binding: { ...BINDING },
  })
  assert.equal(a3.outcome, 'assembled')
  assert.ok(a3.items.some((item) => item.kind === 'memory' && item.id === rule3.id))
})

test('knowledge recall merges limited results, records hash/revision sources, and supports dedupe/budget', async (t) => {
  const fx = await setup(t, true)
  const rule = await saveRule(fx.brain, '主图规范（记忆）', '主图统一使用浅色背景，搭配暖色文字。')
  const kbRel = '04-业务项目/项目A/主图规范.md'
  const kbDoc = fx.mock.add(kbRel, '项目A 主图规范', '项目A主图统一采用浅色背景，并保留品牌留白。')
  for (let i = 0; i < 7; i += 1) {
    fx.mock.add(`05-学习与情报/主图资料-${i}.md`, `主图资料 ${i}`, `主图浅色背景参考资料 ${i}`)
  }

  const input = claimInput({ sessionId: 'sess-kb-merge', text: '项目A主图浅色背景规范是什么？' })
  const claim = await fx.auto.beginClaim(input)
  const out = await fx.auto.assemble({
    turnKey: claim.turnKey,
    sessionId: input.sessionId,
    text: input.text,
    binding: { ...BINDING },
  })
  assert.equal(out.outcome, 'assembled')
  assert.ok(out.items.some((item) => item.kind === 'memory' && item.id === rule.id))
  const kbItem = out.items.find((item) => item.kind === 'knowledge')
  assert.ok(kbItem, 'knowledge item should be assembled')
  assert.equal(kbItem?.id, `kb:${kbRel}`)
  assert.equal(kbItem?.rel, kbRel)
  assert.equal(kbItem?.hash, kbDoc.hash)
  assert.equal(kbItem?.revision, kbDoc.revision)
  assert.equal(kbItem?.sourceKey, `knowledge:kb:${kbRel}`)
  assert.ok(out.items.filter((item) => item.kind === 'knowledge').length <= 5)
  assert.ok(out.block.includes(`[知识 ${kbRel} r1]`))
  assert.ok(out.block.includes(kbDoc.excerpt))
  assert.equal(fx.mock.state.lastSearchQuery, input.text)
  assert.equal(fx.mock.state.lastSearchLimit, 5)
  // Default maxRecallItems=4 limits the placed items as well.
  assert.ok(out.items.length <= 4)

  // Retrieve candidates and sources state recorded; carry promotes knowledge and memory together.
  const turn = await fx.auto.getTurn(claim.turnKey)
  assert.ok((turn?.retrieved ?? []).some((item) => item.kind === 'knowledge' && item.stage === 'retrieved'))
  assert.ok((turn?.items ?? []).every((item) => ['memory', 'knowledge', 'note'].includes(item.kind)))
  const sources = (await fx.auto.listState()).sources
  const rec = sources.find((s) => s.id === `kb:${kbRel}`)
  assert.ok(rec)
  assert.equal(rec?.state, 'valid')
  assert.equal(rec?.hash, kbDoc.hash)
  assert.equal(rec?.revision, 1)
  assert.equal(rec?.stale, false)
  assert.equal(rec?.needsReview, false)

  const carried = await fx.auto.markCarried({
    turnKey: claim.turnKey,
    sessionId: input.sessionId,
    runtimeContextText: out.block,
  })
  assert.equal(carried.carried, true)
  assert.ok(carried.promoted.some((item) => item.kind === 'knowledge'))

  const done = await fx.auto.completeTurn({
    turnKey: claim.turnKey,
    sessionId: input.sessionId,
    turn: '1',
    reasonKind: 'completed',
    userText: input.text,
    assistantText: '已确认：主图浅色背景并保留品牌留白。',
  })
  assert.equal(done.outcome, 'completed')
  const note = done.note!
  assert.ok(note.sources.some((s) => s.kind === 'memory' && s.id === rule.id && s.version === 1))
  const noteKb = note.sources.find((s) => s.kind === 'knowledge')
  assert.ok(noteKb && noteKb.kind === 'knowledge')
  assert.equal(noteKb.rel, kbRel)
  assert.equal(noteKb.hash, kbDoc.hash)
  assert.equal(noteKb.revision, 1)

  // Content dedupe across memory and knowledge: identical text is included once in the block.
  const fx2 = await setup(t, true)
  const dupText = 'DEDUPE_SHARED_TEXT 主图浅色背景完全一致'
  await saveRule(fx2.brain, '重复主图规范', dupText)
  fx2.mock.add('04-业务项目/项目A/重复主图规范.md', '重复主图规范 KB', dupText)
  const c2 = await fx2.auto.beginClaim(claimInput({ sessionId: 'sess-dedupe', text: '主图浅色背景规范' }))
  const a2 = await fx2.auto.assemble({
    turnKey: c2.turnKey,
    sessionId: 'sess-dedupe',
    text: '主图浅色背景规范',
    binding: { ...BINDING },
  })
  assert.equal(a2.outcome, 'assembled')
  assert.equal(a2.block.split(dupText).length - 1, 1, 'shared text must appear only once')
  assert.equal(a2.items.filter((item) => item.id === rule.id || item.kind === 'knowledge' || item.title.includes('重复主图')).length, 1)
})

test('source guard: hash change / missing / unavailable marks source, turn items and notes stale; restoreSource confirms then restores', async (t) => {
  const fx = await setup(t, true)
  const rule = await saveRule(fx.brain, '主图规范（记忆）', '主图统一使用浅色背景，搭配暖色文字。')
  const kbRel = '04-业务项目/项目A/主图规范.md'
  const kbDoc = fx.mock.add(kbRel, '项目A 主图规范', '项目A主图统一采用浅色背景，并保留品牌留白。')
  const oldHash = kbDoc.hash
  const input = claimInput({ sessionId: 'sess-guard', text: '项目A主图浅色背景规范是什么？' })
  const { turnKey, assemble } = await claimAssembleCarry(fx, input)
  assert.equal(assemble.outcome, 'assembled')
  assert.ok(assemble.items.some((item) => item.kind === 'knowledge'))
  const done = await fx.auto.completeTurn({
    turnKey,
    sessionId: input.sessionId,
    turn: '1',
    reasonKind: 'completed',
    userText: input.text,
    assistantText: '已确认主图浅色背景。',
  })
  const note = done.note!
  assert.ok(note.sources.some((s) => s.kind === 'knowledge' && s.rel === kbRel))

  // 1. Hash changes externally.
  const newText = '项目A主图改为深色背景，取消浅色方案。'
  const updated = fx.mock.update(kbRel, newText)
  assert.notEqual(updated.hash, oldHash)
  const reval = await fx.auto.revalidateSources()
  assert.equal(reval.checked, 1)
  assert.equal(reval.valid, 0)
  assert.equal(reval.stale.length, 1)
  assert.equal(reval.stale[0]?.id, `kb:${kbRel}`)
  assert.equal(reval.stale[0]?.state, 'stale')
  assert.equal(reval.stale[0]?.hash, oldHash)
  assert.equal(reval.stale[0]?.needsReview, true)
  assert.ok(reval.notesMarkedStale >= 1)
  assert.ok(reval.itemsMarkedStale >= 1)
  assert.equal(reval.changed, true)
  const turnAfter = await fx.auto.getTurn(turnKey)
  const staleItem = turnAfter?.items.find((item) => item.kind === 'knowledge')
  assert.equal(staleItem?.stage, 'carried', 'historical carried stage is preserved')
  assert.equal(staleItem?.stale, true)
  assert.equal(staleItem?.needsReview, true)
  assert.equal(turnAfter?.retrieved.find((item) => item.id === `kb:${kbRel}`)?.stale, true)
  const noteAfter = (await fx.auto.listNotes()).find((n) => n.id === note.id)
  assert.equal(noteAfter?.state, 'stale')
  assert.equal(noteAfter?.needsReview, true)

  // Subsequent recall excludes the stale knowledge source and the stale note; memory still works.
  const c2 = await fx.auto.beginClaim(claimInput({ sessionId: 'sess-guard-2', turn: '1', userMessageId: 'g2', text: '主图深色背景规范是什么？' }))
  const a2 = await fx.auto.assemble({
    turnKey: c2.turnKey,
    sessionId: 'sess-guard-2',
    text: '主图深色背景规范是什么？',
    binding: { ...BINDING },
  })
  assert.equal(a2.outcome, 'assembled')
  assert.ok(a2.items.some((item) => item.kind === 'memory' && item.id === rule.id))
  assert.ok(a2.items.every((item) => item.kind !== 'knowledge'), 'stale knowledge source must be excluded from recall')
  assert.ok(a2.items.every((item) => item.kind !== 'note'), 'stale note must be excluded from recall')
  assert.ok(!a2.block.includes(newText))
  assert.ok(!a2.block.includes(kbRel))
  assert.ok(!a2.block.includes(note.id))

  // restoreSource without confirmation is not implicit: even if revalidateSources runs again it stays stale.
  const revalAgain = await fx.auto.revalidateSources()
  assert.equal(revalAgain.checked, 0, 'stale sources stay quarantined until restoreSource')
  assert.equal((await fx.auto.listState()).sources.find((s) => s.id === `kb:${kbRel}`)?.state, 'stale')

  // Unknown ref cannot be restored.
  assert.equal((await fx.auto.restoreSource('kb:unknown.md')).restored, false)
  assert.equal((await fx.auto.restoreSource('kb:unknown.md')).reason, 'not_found')

  // 2. Explicit restoreSource confirms the current version and restores items/notes.
  const restored = await fx.auto.restoreSource(`kb:${kbRel}`)
  assert.equal(restored.restored, true)
  assert.equal(restored.previousHash, oldHash)
  assert.equal(restored.hash, updated.hash)
  const restoredSource = restored.source as A.MemoryAutoSourceRecord
  assert.equal(restoredSource.state, 'valid')
  assert.equal(restoredSource.stale, false)
  assert.equal(restoredSource.needsReview, false)
  assert.equal(restoredSource.revision, 2)
  assert.equal(restoredSource.hash, updated.hash)
  assert.ok(Number(restored.itemsRestored) >= 1)
  assert.ok(Number(restored.notesRestored) >= 1)
  const turnRestored = await fx.auto.getTurn(turnKey)
  const restoredItem = turnRestored?.items.find((item) => item.kind === 'knowledge')
  assert.equal(restoredItem?.stale, false)
  assert.equal(restoredItem?.needsReview, false)
  assert.equal(restoredItem?.hash, updated.hash)
  assert.equal(restoredItem?.revision, 2)
  const noteRestored = (await fx.auto.listNotes()).find((n) => n.id === note.id)
  assert.equal(noteRestored?.state, 'active')
  assert.equal(noteRestored?.needsReview, false)
  const restoredNoteSource = noteRestored?.sources.find((s) => s.kind === 'knowledge')
  assert.equal(restoredNoteSource?.kind, 'knowledge')
  assert.equal(restoredNoteSource?.hash, updated.hash)
  assert.equal(restoredNoteSource?.revision, 2)

  // Next recall serves the confirmed current version.
  const c3 = await fx.auto.beginClaim(claimInput({ sessionId: 'sess-guard-3', turn: '1', userMessageId: 'g3', text: '项目A主图深色背景规范是什么？' }))
  const a3 = await fx.auto.assemble({
    turnKey: c3.turnKey,
    sessionId: 'sess-guard-3',
    text: '项目A主图深色背景规范是什么？',
    binding: { ...BINDING },
  })
  assert.equal(a3.outcome, 'assembled')
  const resumedKb = a3.items.find((item) => item.kind === 'knowledge')
  assert.ok(resumedKb)
  assert.equal(resumedKb?.hash, updated.hash)
  assert.equal(resumedKb?.revision, 2)
  assert.ok(a3.block.includes(newText))

  // 3. Provider unavailable: previously valid source becomes unavailable, notes/items stale, restore fails while down.
  fx.mock.state.available = false
  const revalDown = await fx.auto.revalidateSources()
  assert.equal(revalDown.checked, 1)
  assert.equal(revalDown.unavailable.length, 1)
  assert.equal(revalDown.unavailable[0]?.state, 'unavailable')
  assert.equal(revalDown.unavailable[0]?.needsReview, true)
  assert.ok(revalDown.notesMarkedStale >= 1)
  assert.equal((await fx.auto.listNotes()).find((n) => n.id === note.id)?.state, 'stale')
  const failedRestore = await fx.auto.restoreSource({ rel: kbRel })
  assert.equal(failedRestore.restored, false)
  assert.equal(failedRestore.reason, 'LIBRARY_LOCKED')

  // 4. Provider removed entirely (single-install fallback): valid source marked unavailable and quarantined.
  fx.mock.state.available = true
  const restoredAgain = await fx.auto.restoreSource({ rel: kbRel })
  assert.equal(restoredAgain.restored, true)
  assert.equal((await fx.auto.listNotes()).find((n) => n.id === note.id)?.state, 'active')
  fx.providerEnabled.value = false
  const revalNoProvider = await fx.auto.revalidateSources()
  assert.equal(revalNoProvider.unavailable.length, 1)
  assert.equal(revalNoProvider.unavailable[0]?.reason, 'PROVIDER_UNAVAILABLE')
  assert.equal(revalNoProvider.unavailable[0]?.state, 'unavailable')
  const restoreNoProvider = await fx.auto.restoreSource(`kb:${kbRel}`)
  assert.equal(restoreNoProvider.restored, false)
  assert.equal(restoreNoProvider.reason, 'provider_unavailable')
  const c4 = await fx.auto.beginClaim(claimInput({ sessionId: 'sess-guard-4', turn: '1', userMessageId: 'g4', text: '项目A主图深色背景规范是什么？' }))
  const a4 = await fx.auto.assemble({
    turnKey: c4.turnKey,
    sessionId: 'sess-guard-4',
    text: '项目A主图深色背景规范是什么？',
    binding: { ...BINDING },
  })
  assert.equal(a4.outcome, 'assembled')
  assert.ok(a4.items.every((item) => item.kind !== 'knowledge'))
  assert.ok(a4.items.every((item) => item.kind !== 'note'))
})

test('source guard: removed/missing knowledge file is marked missing and quarantined until restoreSource succeeds', async (t) => {
  const fx = await setup(t, true)
  const rel = '04-业务项目/项目A/交付规范.md'
  fx.mock.add(rel, '交付规范', '交付物必须包含封面图与源文件清单。')
  const input = claimInput({ sessionId: 'sess-missing', text: '交付规范要求包含什么？' })
  const { turnKey, assemble } = await claimAssembleCarry(fx, input)
  assert.ok(assemble.items.some((item) => item.kind === 'knowledge'))
  const done = await fx.auto.completeTurn({
    turnKey,
    sessionId: input.sessionId,
    turn: '1',
    reasonKind: 'completed',
    userText: input.text,
    assistantText: '交付物包含封面图与源文件清单。',
  })
  const note = done.note!
  assert.ok(note.sources.some((s) => s.kind === 'knowledge' && s.rel === rel))

  // remove file → resolve returns NOT_INDEXED
  fx.mock.remove(rel)
  const reval = await fx.auto.revalidateSources()
  assert.equal(reval.checked, 1)
  assert.equal(reval.missing.length, 1)
  assert.equal(reval.missing[0]?.state, 'missing')
  assert.equal(reval.missing[0]?.reason, 'NOT_INDEXED')
  assert.equal((await fx.auto.listNotes()).find((n) => n.id === note.id)?.state, 'stale')
  assert.equal((await fx.auto.getTurn(turnKey))?.items.find((i) => i.kind === 'knowledge')?.stale, true)

  // restore fails while file missing
  const failRestore = await fx.auto.restoreSource(`kb:${rel}`)
  assert.equal(failRestore.restored, false)
  assert.equal(failRestore.reason, 'NOT_INDEXED')

  // Recreate file with updated content and confirm restore
  const recreated = fx.mock.add(rel, '交付规范 v2', '交付物必须包含封面图、源文件清单与验收截图。')
  const restored = await fx.auto.restoreSource({ sourceKey: `knowledge:kb:${rel}` })
  assert.equal(restored.restored, true)
  assert.equal((restored.source as A.MemoryAutoSourceRecord).hash, recreated.hash)
  assert.equal((restored.source as A.MemoryAutoSourceRecord).revision, 1)
  assert.equal((await fx.auto.listNotes()).find((n) => n.id === note.id)?.state, 'active')
})

test('aggregation: default off; requires autoAggregate + per-session enable; idempotent offer; no provider → not_available; provider errors are recorded, not thrown', async (t) => {
  const fx = await setup(t, true)
  const rule = await saveRule(fx.brain, '主图浅色规范', '主图统一使用浅色背景。')
  const kbRel = '04-业务项目/项目A/主图规范.md'
  const kbDoc = fx.mock.add(kbRel, '项目A主图规范', '项目A主图统一采用浅色背景。')

  async function completeTurnFor(sessionId: string, turn: string, userMessageId: string) {
    const input = claimInput({ sessionId, turn, userMessageId, text: '主图浅色背景要求' })
    const { turnKey, assemble } = await claimAssembleCarry(fx, input)
    const done = await fx.auto.completeTurn({
      turnKey,
      sessionId,
      turn,
      reasonKind: 'completed',
      userText: '确认主图浅色背景要求',
      assistantText: '已确认主图浅色背景。\n待确认：是否补充品牌标识。',
    })
    assert.equal(done.outcome, 'completed')
    return { turnKey, assemble, done }
  }

  // 1. autoAggregate defaults off: no provider call even with a completed carried turn with sources.
  const r1 = await completeTurnFor('sess-agg-default', '1', 'agg1')
  assert.equal(r1.done.note?.sources.length, 2)
  assert.equal(r1.done.aggregate?.state, 'not_requested')
  assert.equal(r1.done.aggregate?.reason, 'auto_aggregate_off')
  assert.equal(fx.mock.offerCalls.length, 0)

  // 2. autoAggregate on but session not explicitly enabled: still not called.
  await fx.auto.saveSettings({ autoAggregate: true, expectedRevision: 0 })
  const r2 = await completeTurnFor('sess-agg-off', '1', 'agg2')
  assert.equal(r2.done.aggregate?.state, 'not_requested')
  assert.equal(r2.done.aggregate?.reason, 'session_not_enabled')
  assert.equal(fx.mock.offerCalls.length, 0)

  // 3. Enable per-session aggregation: offerCollection called once with short note content and carried sources.
  await fx.auto.setSessionAggregate({ sessionId: 'sess-agg-on', aggregate: true })
  const r3 = await completeTurnFor('sess-agg-on', '1', 'agg3')
  assert.equal(r3.done.aggregate?.state, 'aggregated')
  assert.equal(r3.done.aggregate?.reason, null)
  assert.equal(r3.done.aggregate?.providerStatus, 'pending')
  assert.match(r3.done.aggregate?.rel ?? '', /^03-收集箱\/03-聊天记录\//)
  assert.equal(r3.done.aggregate?.revision, 1)
  assert.equal(fx.mock.offerCalls.length, 1)
  const offer = fx.mock.offerCalls[0]!
  assert.equal(offer.turnKey, r3.turnKey)
  assert.equal(offer.sessionId, 'sess-agg-on')
  assert.match(offer.title, /记忆摘记/)
  assert.ok(offer.content.includes('目标：确认主图浅色背景要求'))
  assert.ok(offer.content.includes('结果：已确认主图浅色背景'))
  assert.ok(offer.content.includes('未完成：'))
  assert.ok(offer.sources.some((s) => s.kind === 'memory' && s.id === rule.id && s.version === 1))
  const offerKb = offer.sources.find((s) => s.rel === kbRel)
  assert.ok(offerKb)
  assert.equal(offerKb?.hash, kbDoc.hash)
  assert.equal(offerKb?.revision, 1)
  assert.equal(offerKb?.id, `kb:${kbRel}`)

  // Retry completion: duplicate, provider not called again.
  const retryOffer = await fx.auto.completeTurn({
    turnKey: r3.turnKey,
    sessionId: 'sess-agg-on',
    turn: '1',
    reasonKind: 'completed',
    userText: '确认主图浅色背景要求',
    assistantText: '已确认主图浅色背景。',
  })
  assert.equal(retryOffer.outcome, 'duplicate')
  assert.equal(fx.mock.offerCalls.length, 1)

  // 4. Provider idempotent duplicate response is recorded as duplicate.
  fx.mock.state.forceDuplicate = true
  const r4 = await completeTurnFor('sess-agg-on', '2', 'agg4')
  assert.equal(r4.done.aggregate?.state, 'duplicate')
  assert.equal(r4.done.aggregate?.rel, fx.mock.state.forceDuplicateRel)
  assert.equal(r4.done.aggregate?.revision, 9)
  fx.mock.state.forceDuplicate = false

  // 5. Provider structured rejection: recorded failed, completeTurn still succeeds.
  fx.mock.state.offerFailCode = 'LIBRARY_LOCKED'
  const r5 = await completeTurnFor('sess-agg-on', '3', 'agg5')
  assert.equal(r5.done.outcome, 'completed')
  assert.equal(r5.done.aggregate?.state, 'failed')
  assert.equal(r5.done.aggregate?.reason, 'LIBRARY_LOCKED')
  assert.equal(r5.done.aggregate?.errorCode, 'LIBRARY_LOCKED')
  assert.ok(r5.done.note, 'note is still stored even when aggregation is rejected')
  fx.mock.state.offerFailCode = null

  // 6. Provider throws: recorded failed, not thrown.
  fx.mock.state.offerThrows = true
  const r6 = await completeTurnFor('sess-agg-on', '4', 'agg6')
  assert.equal(r6.done.outcome, 'completed')
  assert.equal(r6.done.aggregate?.state, 'failed')
  assert.equal(r6.done.aggregate?.reason, 'provider_error')
  fx.mock.state.offerThrows = false

  // 7. aggregate:true on claim explicitly enables the session.
  const claimAgg = await fx.auto.beginClaim({
    ...claimInput({ sessionId: 'sess-agg-claim', turn: '1', userMessageId: 'agg7', text: '主图浅色背景要求' }),
    aggregate: true,
  })
  const assembleAgg = await fx.auto.assemble({
    turnKey: claimAgg.turnKey,
    sessionId: 'sess-agg-claim',
    text: '主图浅色背景要求',
    binding: { ...BINDING },
  })
  assert.ok(assembleAgg.block)
  await fx.auto.markCarried({ turnKey: claimAgg.turnKey, sessionId: 'sess-agg-claim', runtimeContextText: assembleAgg.block })
  const callsBefore = fx.mock.offerCalls.length
  const doneAgg = await fx.auto.completeTurn({
    turnKey: claimAgg.turnKey,
    sessionId: 'sess-agg-claim',
    turn: '1',
    reasonKind: 'completed',
    userText: '确认主图浅色背景要求',
    assistantText: '已确认主图浅色背景。',
  })
  assert.equal(doneAgg.aggregate?.state, 'aggregated')
  assert.equal(fx.mock.offerCalls.length, callsBefore + 1)
  assert.equal((await fx.auto.listState()).sessions.find((s) => s.sessionId === 'sess-agg-claim')?.aggregate, true)

  // 8. autoAggregate off again → not_requested, no call.
  const rev = (await fx.auto.getSettings()).revision
  await fx.auto.saveSettings({ autoAggregate: false, expectedRevision: rev })
  const callsBeforeOff = fx.mock.offerCalls.length
  const r8 = await completeTurnFor('sess-agg-on', '5', 'agg8')
  assert.equal(r8.done.aggregate?.state, 'not_requested')
  assert.equal(r8.done.aggregate?.reason, 'auto_aggregate_off')
  assert.equal(fx.mock.offerCalls.length, callsBeforeOff)

  // 9. Enabled but provider absent: not_available, no throw, no secret write.
  await fx.auto.saveSettings({ autoAggregate: true, expectedRevision: rev + 1 })
  await fx.auto.setSessionAggregate({ sessionId: 'sess-agg-noprovider', aggregate: true })
  fx.providerEnabled.value = false
  const c9 = await fx.auto.beginClaim(claimInput({ sessionId: 'sess-agg-noprovider', turn: '1', userMessageId: 'agg9', text: '主图浅色背景要求' }))
  const a9 = await fx.auto.assemble({
    turnKey: c9.turnKey,
    sessionId: 'sess-agg-noprovider',
    text: '主图浅色背景要求',
    binding: { ...BINDING },
  })
  await fx.auto.markCarried({ turnKey: c9.turnKey, sessionId: 'sess-agg-noprovider', runtimeContextText: a9.block })
  const callsBeforeNoProvider = fx.mock.offerCalls.length
  const d9 = await fx.auto.completeTurn({
    turnKey: c9.turnKey,
    sessionId: 'sess-agg-noprovider',
    turn: '1',
    reasonKind: 'completed',
    userText: '确认主图浅色背景要求',
    assistantText: '已确认。',
  })
  assert.equal(d9.outcome, 'completed')
  assert.equal(d9.aggregate?.state, 'not_available')
  assert.equal(d9.aggregate?.reason, 'no_knowledge_provider')
  assert.equal(fx.mock.offerCalls.length, callsBeforeNoProvider)
  assert.ok(d9.note)

  // 10. Paused active turn skips note/candidate/aggregation entirely.
  fx.providerEnabled.value = true
  await fx.auto.setSessionAggregate({ sessionId: 'sess-agg-paused', aggregate: true })
  const c10 = await fx.auto.beginClaim(claimInput({ sessionId: 'sess-agg-paused', turn: '1', userMessageId: 'agg10', text: '主图浅色背景要求' }))
  const a10 = await fx.auto.assemble({
    turnKey: c10.turnKey,
    sessionId: 'sess-agg-paused',
    text: '主图浅色背景要求',
    binding: { ...BINDING },
  })
  assert.ok(a10.block)
  await fx.auto.pauseNext('sess-agg-paused')
  const callsBeforePaused = fx.mock.offerCalls.length
  const d10 = await fx.auto.completeTurn({
    turnKey: c10.turnKey,
    sessionId: 'sess-agg-paused',
    turn: '1',
    reasonKind: 'completed',
    userText: '以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。',
    assistantText: '收到。',
  })
  assert.equal(d10.outcome, 'skipped')
  assert.equal(d10.note, null)
  assert.equal(d10.aggregate?.state, 'skipped')
  assert.equal(d10.aggregate?.reason, 'paused')
  assert.equal(fx.mock.offerCalls.length, callsBeforePaused)
  assert.equal((await fx.brain.snapshot()).proposals.length, 0)
})
