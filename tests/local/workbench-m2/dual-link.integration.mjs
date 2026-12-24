/**
 * M2 QA · official DSH Web Host with BOTH no996-workbench-memory and
 * no996-workbench-knowledge (memory installed first, then knowledge).
 *
 * Real Host + offline probe + temp DSH_HOME/data root only. Covers:
 *  - knowledge 11-directory bootstrap preview/confirm through public HTTP;
 *  - default autoAggregate=false: completed turns never write 03 inbox;
 *  - global autoAggregate=true but per-session off: aggregate not_requested;
 *  - per-session aggregate enabled: knowledge + source metadata collected as
 *    one pending file under 03-收集箱/03-聊天记录, overview states aggregated;
 *  - external source edit -> revalidate marks stale/needsReview, the stale
 *    turn's final request carries no old/new source text;
 *  - explicit POST /auto/restore {ref} is the only way back; then the next
 *    turn recalls the re-confirmed new version (after Host restart);
 *  - deleting the source file marks it missing/unavailable; restore fails
 *    (409), a new turn and a Host restart never revive the deleted content;
 *  - memory-only install degrades aggregation honestly (no provider);
 *  - knowledge-only install boots and serves its routes without memory.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/dual-link.integration.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import {
  Checks,
  archiveEvidence,
  askTurn,
  cleanupRunRoot,
  createRunRoot,
  createSession,
  extractMemoryBlock,
  installPlugins,
  knowledgePluginDir,
  knowledgePluginName,
  launchHost,
  memoryPluginDir,
  memoryPluginName,
  readAutoState,
  sha256Hex,
  sleep,
  waitFor,
} from './harness.mjs'

const TOP11 = [
  '00-总控台',
  '01-关于我',
  '02-用户与客户',
  '03-收集箱',
  '04-业务项目',
  '05-学习与情报',
  '06-知识与方法论',
  '07-内容资产',
  '08-AI工具与工作流',
  '09-复盘与成长',
  '10-历史归档',
]
const DOC_REL = '06-知识与方法论/主图规范.md'
const DOC_V1_BODY = '主图规范：主图使用浅色背景，产品居中，不添加大段促销文字。'
const DOC_V2_BODY = '主图规范：主图使用深色背景，产品居中，不添加大段促销文字。'
const DOC_V1_CONTENT = `# 主图规范\n\n${DOC_V1_BODY}\n`
const DOC_V2_CONTENT = `# 主图规范\n\n${DOC_V2_BODY}\n`
const OLD_BODY_PROBES = ['主图使用浅色背景，产品居中', '浅色背景，产品居中', '大段促销文字']
const NEW_BODY_PROBES = ['主图使用深色背景，产品居中', '深色背景，产品居中', '大段促销文字']
const Q_KB = '主图规范对主图背景和产品位置有什么要求？主图使用浅色背景吗？'
// Replies deliberately avoid repeating the document body probes so absence
// checks on later final requests are meaningful (history still has replies).
const REPLY1 = '已收到主图规范，按规范处理。'
const REPLY2 = '收到，主图规范已确认。'
const REPLY3 = '主图规范已归档到记忆摘记。'
const REPLY4 = '源文档已变化，本轮不引用旧规范。'
const REPLY5 = '收到，已按最新版规范处理。'
const REPLY6 = '源文档已删除，本轮不引用已撤权资料。'
const REPLY7 = '重启后仍不引用已删除资料。'

const sha256Buf = (buf) => createHash('sha256').update(buf).digest('hex')
const sha256File = async (path) => sha256Buf(await readFile(path))

async function listFiles(root, base = root) {
  const out = []
  let entries = []
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry.name === '.no996') continue
    const full = join(root, entry.name)
    if (entry.isDirectory()) out.push(...(await listFiles(full, base)))
    else if (entry.isFile()) out.push(relative(base, full).replace(/\\/g, '/'))
  }
  return out.sort()
}

async function inboxFiles(dirs) {
  return (await listFiles(join(dirs.knowledgeRoot, '03-收集箱'))).map((rel) => `03-收集箱/${rel}`)
}

test('M2 dual-link: knowledge recall, aggregation gate, source stale/restore/delete guard across restart', { timeout: 330_000 }, async (t) => {
  const dirs = await createRunRoot('dual-link')
  const checks = new Checks('dual-link', dirs.outputDir)
  const gens = []
  let ctx = null
  let fatal = null
  try {
    const profile = await installPlugins(dirs, [memoryPluginDir, knowledgePluginDir])
    const bundles = profile.dsh?.profile?.bundles ?? []
    checks.check('profile bundles include memory and knowledge', bundles.includes(memoryPluginName) && bundles.includes(knowledgePluginName), { bundles })
    checks.check('memory installed before knowledge', bundles.indexOf(memoryPluginName) < bundles.indexOf(knowledgePluginName), { bundles })
    checks.check('mem dependency registered', Boolean(profile.dependencies?.[memoryPluginName]), Object.keys(profile.dependencies ?? {}))
    checks.check('kb dependency registered', Boolean(profile.dependencies?.[knowledgePluginName]), Object.keys(profile.dependencies ?? {}))

    ctx = await launchHost(dirs, { generation: 1 })
    gens.push([ctx.probeOut, 'probe-gen1'])
    const docAbs = join(dirs.knowledgeRoot, ...DOC_REL.split('/'))

    // ---- meta of both plugins ---------------------------------------------
    const memMeta = await ctx.memory('/meta')
    checks.equal('memory /meta 200', memMeta.status, 200)
    checks.equal('memory configured', memMeta.json?.configured, true)
    checks.equal('memory nativeTurnInjection', memMeta.json?.nativeTurnInjection, true)
    checks.equal('memory capability knowledgeLink', memMeta.json?.capabilities?.knowledgeLink, true)

    const kbMeta0 = await ctx.knowledge('/meta')
    checks.equal('knowledge /meta 200', kbMeta0.status, 200)
    checks.equal('knowledge not initialized before bootstrap', kbMeta0.json?.initialized, false)
    checks.equal('knowledge readOnly false', kbMeta0.json?.readOnly, false)
    checks.equal('knowledge root path is isolated temp root', String(kbMeta0.json?.root ?? '').toLowerCase(), dirs.knowledgeRoot.toLowerCase())

    const ov0Res = await ctx.memory('/auto/overview')
    const ov0 = ov0Res.json
    checks.equal('overview 200 before turns', ov0Res.status, 200)
    checks.equal('overview nativeTurnInjection', ov0?.nativeTurnInjection, true)
    checks.equal('overview knowledgeAvailable true when knowledge plugin mounted', ov0?.knowledgeAvailable, true)
    checks.equal('overview autoAggregate default false', ov0?.settings?.autoAggregate, false)
    checks.equal('overview autoRecall default true', ov0?.settings?.autoRecall, true)
    checks.equal('overview shortNotes default true', ov0?.settings?.shortNotes, true)
    checks.equal('overview aggregateEnabled default false', ov0?.aggregateEnabled, false)
    checks.equal('overview no sources before any turn', (ov0?.sources ?? []).length, 0)

    // ---- knowledge bootstrap preview -> confirm (11 dirs) ------------------
    const preview = await ctx.knowledge('/bootstrap/preview', { method: 'POST', body: { dataRoot: dirs.knowledgeRoot } })
    checks.equal('bootstrap/preview 200', preview.status, 200, preview.text?.slice(0, 300))
    checks.equal('preview returns exact 11 top dirs', JSON.stringify((preview.json?.dirs ?? []).map((d) => d.name)), JSON.stringify(TOP11))
    checks.check('preview dirs all missing before confirm', (preview.json?.dirs ?? []).every((d) => d.status === 'missing'), preview.json?.dirs?.map((d) => [d.name, d.status]))
    const topBeforeConfirm = TOP11.filter((name) => existsSync(join(dirs.knowledgeRoot, name)))
    checks.equal('preview did not create any top dir', topBeforeConfirm.length, 0)
    const confirm = await ctx.knowledge('/bootstrap/confirm', {
      method: 'POST',
      body: { dataRoot: dirs.knowledgeRoot, subdirs: (preview.json?.dirs ?? []).map((d) => d.name) },
    })
    checks.equal('bootstrap/confirm 200', confirm.status, 200, confirm.text?.slice(0, 300))
    checks.equal('knowledge initialized after confirm', confirm.json?.initialized, true)
    checks.equal('bootstrap confirm has no conflicts', (confirm.json?.conflicts ?? []).length, 0)
    for (const name of TOP11) {
      checks.check(`top dir ${name} exists on disk`, (await stat(join(dirs.knowledgeRoot, name))).isDirectory())
    }

    // ---- write the formal knowledge document + sync ------------------------
    const created = await ctx.knowledge('/document/create', {
      method: 'POST',
      body: { dir: '06-知识与方法论', name: '主图规范', content: DOC_V1_CONTENT },
    })
    checks.equal('formal knowledge doc created', created.status, 200, created.text?.slice(0, 300))
    checks.equal('formal doc rel', created.json?.rel, DOC_REL)
    checks.check('formal doc exists on disk', existsSync(docAbs))
    const sync1 = await ctx.knowledge('/sync', { method: 'POST', body: {} })
    checks.equal('knowledge sync 200', sync1.status, 200)
    const search1 = await ctx.knowledge('/search', { method: 'POST', body: { query: '主图规范' } })
    checks.check('knowledge search finds formal doc', (search1.json?.results ?? []).some((r) => r.rel === DOC_REL), (search1.json?.results ?? []).map((r) => r.rel))
    const v1Hash = await sha256File(docAbs)
    checks.equal('disk sha256 of v1 matches expected content hash', v1Hash, sha256Hex(DOC_V1_CONTENT))

    // ---- settings: widen maxRecallItems so many notes cannot mask source guard
    const setRes1 = await ctx.memory('/auto/settings', { method: 'POST', body: { maxRecallItems: 8, expectedRevision: 0 } })
    checks.equal('settings maxRecallItems=8 saved', setRes1.status, 200, setRes1.text?.slice(0, 200))
    checks.equal('saved maxRecallItems', setRes1.json?.settings?.maxRecallItems, 8)
    const setRevision1 = setRes1.json?.settings?.revision
    checks.check('settings revision bumped to 1', setRevision1 === 1, setRevision1)

    // ---- R1: default aggregate off -> knowledge recalled, no inbox write ---
    const sessionS = await createSession(ctx, dirs.workspaceDir)
    const inbox0 = await inboxFiles(dirs)
    checks.equal('03 inbox empty before any completed turn', inbox0.length, 0)
    // A long polite opener must not consume every recall term before the
    // document-specific words later in the user question are searched.
    const Q_KB_WITH_OPENER = `请仅根据当前已授权的知识库资料与记忆回答，不要猜测或编造：${Q_KB}`
    const r1 = await askTurn(ctx, { sessionId: sessionS, text: Q_KB_WITH_OPENER, label: 'D1-recall', control: { reply: REPLY1, holdMs: 450 } })
    const row1 = r1.overviewRow
    checks.equal('R1 turn/end completed', r1.endReason?.kind, 'completed')
    checks.note('R1 observed statuses', r1.observedStatuses)
    checks.equal('R1 overview status completed', row1.status, 'completed')
    checks.equal('R1 recallOutcome assembled', row1.recallOutcome, 'assembled')
    checks.check('R1 carriedAt present', Boolean(row1.carriedAt))
    const kItem1 = (row1.items ?? []).find((item) => item.kind === 'knowledge')
    checks.check('R1 knowledge item carried', kItem1?.stage === 'carried', row1.items)
    checks.equal('R1 knowledge item rel', kItem1?.rel, DOC_REL)
    checks.equal('R1 knowledge item hash', kItem1?.hash, v1Hash)
    checks.equal('R1 knowledge item title', kItem1?.title, '主图规范')
    checks.equal('R1 aggregate not_requested', row1.aggregate?.state, 'not_requested')
    checks.equal('R1 aggregate reason auto_aggregate_off', row1.aggregate?.reason, 'auto_aggregate_off')
    checks.equal('R1 conversation adapter calls', r1.conversation.length, 1)
    const req1 = r1.conversation[0]
    checks.equal('R1 final text one memory tag', req1.openTags, 1)
    checks.equal('R1 final text one marker', req1.markers, 1)
    checks.equal('R1 marker belongs to R1', req1.markerTurnKey, row1.turnKey)
    checks.equal('R1 one memory recall section', req1.recallSectionsInSource, 1)
    const block1 = extractMemoryBlock(req1.text) ?? ''
    checks.check('R1 memory block carries knowledge source prefix', block1.includes(`[知识 ${DOC_REL} r`), block1.slice(0, 240))
    checks.check('R1 block includes v1 document excerpt', block1.includes('主图使用浅色背景，产品居中'), block1.slice(0, 400))
    checks.check('R1 replaced snapshot after turn', r1.replaced === true)
    const sources1 = r1.latestOverview?.sources ?? []
    const src1 = sources1.find((s) => s.rel === DOC_REL)
    checks.check('R1 overview source record present', Boolean(src1), sources1.map((s) => s.rel))
    checks.equal('R1 source kind knowledge', src1?.kind, 'knowledge')
    checks.equal('R1 source state valid', src1?.state, 'valid')
    checks.equal('R1 source hash is v1 hash', src1?.hash, v1Hash)
    checks.equal('R1 source stale false', src1?.stale, false)
    checks.equal('R1 source needsReview false', src1?.needsReview, false)
    const notes1 = r1.latestOverview?.notes ?? []
    checks.equal('R1 one short note generated', notes1.length, 1)
    checks.equal('R1 note id matches turn', notes1[0]?.id, row1.noteId)
    checks.check('R1 note source includes knowledge rel', (notes1[0]?.sources ?? []).some((s) => s.kind === 'knowledge' && s.rel === DOC_REL && s.hash === v1Hash), notes1[0]?.sources)
    checks.equal('R1 inbox still has no file (autoAggregate default off)', (await inboxFiles(dirs)).length, 0)

    // ---- R2: global autoAggregate on, session off -> still no inbox write ---
    const setRes2 = await ctx.memory('/auto/settings', { method: 'POST', body: { autoAggregate: true, expectedRevision: setRevision1 } })
    checks.equal('enable global autoAggregate 200', setRes2.status, 200, setRes2.text?.slice(0, 200))
    checks.equal('global autoAggregate true', setRes2.json?.settings?.autoAggregate, true)
    const ovAfterGlobal = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json
    checks.equal('overview settings.autoAggregate true', ovAfterGlobal?.settings?.autoAggregate, true)
    checks.equal('overview aggregateEnabled still false for session', ovAfterGlobal?.aggregateEnabled, false)
    const r2 = await askTurn(ctx, { sessionId: sessionS, text: Q_KB, label: 'D2-global-on-session-off', control: { reply: REPLY2, holdMs: 350 } })
    const row2 = r2.overviewRow
    checks.equal('R2 status completed', row2.status, 'completed')
    checks.equal('R2 recallOutcome assembled', row2.recallOutcome, 'assembled')
    checks.check('R2 knowledge item carried', (row2.items ?? []).some((item) => item.kind === 'knowledge' && item.rel === DOC_REL && item.stage === 'carried'), row2.items)
    checks.equal('R2 aggregate not_requested (session gate off)', row2.aggregate?.state, 'not_requested')
    checks.equal('R2 aggregate reason session_not_enabled', row2.aggregate?.reason, 'session_not_enabled')
    checks.check('R2 new note generated', Boolean(row2.noteId) && row2.noteId !== row1.noteId)
    checks.equal('R2 notes count 2', (r2.latestOverview?.notes ?? []).length, 2)
    const req2 = r2.conversation[0]
    checks.equal('R2 final text one memory tag', req2.openTags, 1)
    checks.equal('R2 marker is R2', req2.markerTurnKey, row2.turnKey)
    checks.check('R2 raw request has no R1 marker (withdrawn)', !req2.raw.includes(row1.turnKey))
    checks.equal('R2 inbox still has no file', (await inboxFiles(dirs)).length, 0)
    const stateR2 = await readAutoState(dirs)
    checks.equal('R2 state sessions aggregate not enabled', stateR2?.sessions?.[sessionS]?.aggregate ?? false, false)

    // ---- enable per-session aggregate --------------------------------------
    const aggOn = await ctx.memory('/auto/aggregate', { method: 'POST', body: { sessionId: sessionS, enabled: true } })
    checks.equal('POST /auto/aggregate enabled:true 200', aggOn.status, 200, aggOn.text?.slice(0, 200))
    checks.equal('aggregate response enabled true', aggOn.json?.enabled, true)
    const ovAggOn = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json
    checks.equal('overview aggregateEnabled true after enabling', ovAggOn?.aggregateEnabled, true)
    checks.equal('persisted state sessions aggregate true', (await readAutoState(dirs))?.sessions?.[sessionS]?.aggregate, true)

    const r3 = await askTurn(ctx, { sessionId: sessionS, text: Q_KB, label: 'D3-aggregated', control: { reply: REPLY3, holdMs: 400 } })
    const row3 = r3.overviewRow
    checks.equal('R3 status completed', row3.status, 'completed')
    checks.equal('R3 recallOutcome assembled', row3.recallOutcome, 'assembled')
    checks.check('R3 knowledge item carried', (row3.items ?? []).some((item) => item.kind === 'knowledge' && item.rel === DOC_REL && item.stage === 'carried'), row3.items)
    checks.equal('R3 aggregate state aggregated', row3.aggregate?.state, 'aggregated')
    checks.check('R3 aggregate rel under 03 inbox', typeof row3.aggregate?.rel === 'string' && row3.aggregate.rel.startsWith('03-收集箱/'), row3.aggregate)
    checks.check('R3 aggregate revision assigned', Number.isInteger(row3.aggregate?.revision), row3.aggregate?.revision)
    checks.equal('R3 aggregate errorCode null', row3.aggregate?.errorCode ?? null, null)
    const inboxAfterR3 = await inboxFiles(dirs)
    checks.equal('R3 wrote exactly one inbox file', inboxAfterR3.length, 1, inboxAfterR3)
    checks.equal('R3 inbox file path matches aggregate.rel', inboxAfterR3[0], row3.aggregate?.rel)
    const collectedPath = join(dirs.knowledgeRoot, ...String(row3.aggregate?.rel).split('/'))
    const collectedText = await readFile(collectedPath, 'utf8')
    checks.note('R3 collected inbox file', collectedText.slice(0, 700))
    checks.check('collected file frontmatter status pending', /^status: pending$/m.test(collectedText) || collectedText.includes('\nstatus: pending\n'))
    checks.check('collected file source memory-collection', collectedText.includes('source: memory-collection'))
    checks.check('collected file carries turn_key with sources', collectedText.includes(`turn_key: "${row3.turnKey}"`) && collectedText.includes('sources: ['), collectedText.split('\n').slice(0, 12))
    checks.check('collected file mentions source document rel', collectedText.includes(DOC_REL), 'missing doc rel in collected file')
    checks.check('collected file mentions source doc hash', collectedText.includes(v1Hash), 'missing hash in collected file')
    checks.check('collected file keeps goal/result note content', collectedText.includes('目标：') && collectedText.includes('结果：'))
    checks.equal('R3 aggregate providerStatus pending', row3.aggregate?.providerStatus, 'pending')

    // ---- external edit of the source document + sync -----------------------
    const aggOff = await ctx.memory('/auto/aggregate', { method: 'POST', body: { sessionId: sessionS, enabled: false } })
    checks.equal('disable per-session aggregate for stale phase 200', aggOff.status, 200)
    const inboxBeforeStale = await inboxFiles(dirs)
    await writeFile(docAbs, DOC_V2_CONTENT, 'utf8')
    const v2Hash = await sha256File(docAbs)
    checks.check('external edit produced a new content hash', v2Hash !== v1Hash, { v1Hash, v2Hash })
    const sync2 = await ctx.knowledge('/sync', { method: 'POST', body: {} })
    checks.equal('knowledge sync after external edit 200', sync2.status, 200)
    const search2 = await ctx.knowledge('/search', { method: 'POST', body: { query: '深色背景' } })
    checks.check('knowledge search sees edited doc', (search2.json?.results ?? []).some((r) => r.rel === DOC_REL), (search2.json?.results ?? []).map((r) => r.rel))

    // Explicit revalidate must mark stale and must NOT silently restore/update.
    const reval1 = await ctx.memory('/auto/revalidate', { method: 'POST', body: {} })
    checks.equal('POST /auto/revalidate 200', reval1.status, 200, reval1.text?.slice(0, 300))
    const summary1 = reval1.json?.sources
    checks.check('revalidate checked source record', (summary1?.checked ?? 0) >= 1, summary1)
    checks.check('revalidate reports stale entry for doc', (summary1?.stale ?? []).some((s) => s.rel === DOC_REL), summary1)
    const ovAfterReval = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json
    const srcStale = (ovAfterReval?.sources ?? []).find((s) => s.rel === DOC_REL)
    checks.equal('overview source state stale', srcStale?.state, 'stale')
    checks.equal('overview source stale flag true', srcStale?.stale, true)
    checks.equal('overview source needsReview true', srcStale?.needsReview, true)
    checks.equal('overview source keeps old hash until explicit restore', srcStale?.hash, v1Hash)
    checks.equal('overview source reason HASH_CHANGED', srcStale?.reason, 'HASH_CHANGED')
    checks.check('overview stale source has no new hash leak', !JSON.stringify(srcStale ?? {}).includes(v2Hash), srcStale)

    // ---- R4: new turn with stale source -> no old/new source text in request
    const r4 = await askTurn(ctx, { sessionId: sessionS, text: Q_KB, label: 'D4-stale-new-turn', control: { reply: REPLY4, holdMs: 350 } })
    const row4 = r4.overviewRow
    checks.equal('R4 status completed', row4.status, 'completed')
    checks.equal('R4 recallOutcome empty (stale source not provided)', row4.recallOutcome, 'empty')
    checks.equal('R4 carriedAt null', row4.carriedAt ?? null, null)
    checks.check('R4 items contain no knowledge or notes from stale source', (row4.items ?? []).every((item) => item.kind !== 'knowledge'), row4.items)
    checks.equal('R4 conversation adapter calls', r4.conversation.length, 1)
    const req4 = r4.conversation[0]
    checks.equal('R4 final text zero memory tags', req4.openTags, 0)
    checks.equal('R4 final text zero markers', req4.markers, 0)
    checks.equal('R4 raw request has no memory tag', req4.rawHasOpenTag, false)
    checks.equal('R4 raw request has no marker', req4.rawHasMarker, false)
    checks.equal('R4 raw request has no recall section name', req4.rawHasRecallSectionName, false)
    for (const probe of [...OLD_BODY_PROBES, ...NEW_BODY_PROBES]) {
      checks.check(`R4 raw request contains no source text ${JSON.stringify(probe)}`, !req4.raw.includes(probe), probe)
    }
    checks.check('R4 raw request contains no old hash', !req4.raw.includes(v1Hash))
    checks.check('R4 raw request contains no new hash', !req4.raw.includes(v2Hash))
    checks.equal('R4 no new inbox file while stale', (await inboxFiles(dirs)).length, inboxBeforeStale.length)
    const sourcesAfterR4 = r4.latestOverview?.sources ?? []
    checks.equal('R4 sources stay stale after turn', sourcesAfterR4.find((s) => s.rel === DOC_REL)?.state, 'stale')
    checks.check('R4 overview keeps the stale source record after the turn', Boolean(sourcesAfterR4.find((s) => s.rel === DOC_REL)))

    // ---- explicit restore gate --------------------------------------------
    const restoreBad = await ctx.memory('/auto/restore', { method: 'POST', body: { ref: '06-知识与方法论/不存在的文档.md' } })
    checks.equal('restore of unknown source rejected 409', restoreBad.status, 409, restoreBad.text?.slice(0, 200))
    checks.equal('restore unknown leaves source stale', (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json?.sources?.find((s) => s.rel === DOC_REL)?.state, 'stale')
    const restore1 = await ctx.memory('/auto/restore', { method: 'POST', body: { ref: DOC_REL } })
    checks.equal('explicit restore of current source 200', restore1.status, 200, restore1.text?.slice(0, 300))
    checks.equal('restore response restored true', restore1.json?.restored, true)
    checks.equal('restore response new hash updated', restore1.json?.hash, v2Hash)
    checks.equal('restore response previous hash is v1', restore1.json?.previousHash, v1Hash)
    checks.check('restore reports notes restored', Number(restore1.json?.notesRestored ?? 0) >= 1, restore1.json?.notesRestored)
    const ovAfterRestore = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json
    const srcRestored = (ovAfterRestore?.sources ?? []).find((s) => s.rel === DOC_REL)
    checks.equal('restored source state valid', srcRestored?.state, 'valid')
    checks.equal('restored source hash v2', srcRestored?.hash, v2Hash)
    checks.equal('restored source stale false', srcRestored?.stale, false)
    checks.equal('restored source needsReview false', srcRestored?.needsReview, false)
    checks.check('restored source restoredAt timestamp present', typeof srcRestored?.restoredAt === 'string' && srcRestored.restoredAt.length > 0, srcRestored?.restoredAt)

    // ---- R5: restored new version recalled in the next turn ----------------
    const r5 = await askTurn(ctx, { sessionId: sessionS, text: Q_KB, label: 'D5-after-restore', control: { reply: REPLY5, holdMs: 400 } })
    const row5 = r5.overviewRow
    checks.equal('R5 status completed', row5.status, 'completed')
    checks.equal('R5 recallOutcome assembled', row5.recallOutcome, 'assembled')
    const kItem5 = (row5.items ?? []).find((item) => item.kind === 'knowledge' && item.rel === DOC_REL)
    checks.check('R5 knowledge item carried after explicit restore', kItem5?.stage === 'carried', row5.items)
    checks.equal('R5 knowledge item hash is v2', kItem5?.hash, v2Hash)
    checks.equal('R5 carried item not stale', kItem5?.stale ?? false, false)
    const req5 = r5.conversation[0]
    checks.equal('R5 final text one memory tag', req5.openTags, 1)
    checks.equal('R5 final text one marker', req5.markers, 1)
    checks.equal('R5 marker belongs to R5', req5.markerTurnKey, row5.turnKey)
    const block5 = extractMemoryBlock(req5.text) ?? ''
    checks.check('R5 block includes v2 body', block5.includes('主图使用深色背景，产品居中'), block5.slice(0, 400))
    checks.check('R5 raw request does not include v1 body', !req5.raw.includes('主图使用浅色背景，产品居中'))
    checks.check('R5 raw request does not include old hash', !req5.raw.includes(v1Hash))
    checks.check('R5 raw request does not include older turn markers', !req5.raw.includes(row1.turnKey) && !req5.raw.includes(row3.turnKey))
    checks.check('R5 replaced snapshot after turn', r5.replaced === true)
    checks.equal('R5 no additional inbox file (session aggregate off)', (await inboxFiles(dirs)).length, inboxBeforeStale.length)

    // ---- delete the source document + revalidate ----------------------------
    await rm(docAbs, { force: true })
    checks.equal('deleted source file gone from disk', existsSync(docAbs), false)
    const sync3 = await ctx.knowledge('/sync', { method: 'POST', body: {} })
    checks.equal('knowledge sync after delete 200', sync3.status, 200)
    const search3 = await ctx.knowledge('/search', { method: 'POST', body: { query: '主图规范' } })
    checks.check('knowledge search no longer returns deleted doc', !(search3.json?.results ?? []).some((r) => r.rel === DOC_REL), (search3.json?.results ?? []).map((r) => r.rel))
    const reval2 = await ctx.memory('/auto/revalidate', { method: 'POST', body: {} })
    checks.equal('POST /auto/revalidate after delete 200', reval2.status, 200)
    const summary2 = reval2.json?.sources
    const missingEntry = [...(summary2?.missing ?? []), ...(summary2?.unavailable ?? [])].find((s) => s.rel === DOC_REL)
    checks.check('revalidate after delete reports source missing/unavailable', (summary2?.missing ?? []).some((s) => s.rel === DOC_REL), { missing: (summary2?.missing ?? []).map((s) => s.rel), unavailable: (summary2?.unavailable ?? []).map((s) => s.rel), checked: summary2?.checked })
    checks.check('missing entry carries invalid state and reason', Boolean(missingEntry) && ['missing', 'unavailable'].includes(missingEntry.state), missingEntry)
    const ovAfterDelete = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json
    const srcMissing = (ovAfterDelete?.sources ?? []).find((s) => s.rel === DOC_REL)
    checks.check('overview source after delete not valid', ['missing', 'unavailable'].includes(srcMissing?.state), srcMissing)
    checks.equal('overview source after delete stale true', srcMissing?.stale, true)
    checks.equal('overview source after delete needsReview true', srcMissing?.needsReview, true)

    // restore of a deleted source must be rejected and keep the source invalid.
    const restoreDeleted = await ctx.memory('/auto/restore', { method: 'POST', body: { ref: DOC_REL } })
    checks.equal('restore of deleted source rejected 409', restoreDeleted.status, 409, restoreDeleted.text?.slice(0, 240))
    checks.equal('restore deleted response restored false', restoreDeleted.json?.restored, false)
    checks.equal('restore deleted error code SOURCE_NOT_RESTORED', restoreDeleted.json?.error?.code, 'SOURCE_NOT_RESTORED')
    checks.equal('source remains invalid after rejected restore', (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json?.sources?.find((s) => s.rel === DOC_REL)?.state, srcMissing?.state)

    // ---- R6: new turn after delete -> deleted material never recalled ------
    const r6 = await askTurn(ctx, { sessionId: sessionS, text: Q_KB, label: 'D6-after-delete', control: { reply: REPLY6, holdMs: 350 } })
    const row6 = r6.overviewRow
    checks.equal('R6 status completed', row6.status, 'completed')
    checks.check('R6 items contain no knowledge item for deleted doc', !(row6.items ?? []).some((item) => item.kind === 'knowledge' && item.rel === DOC_REL), row6.items)
    const req6 = r6.conversation[0]
    checks.check('R6 raw request has no deleted doc body probes', !req6.raw.includes('主图使用深色背景，产品居中') && !req6.raw.includes('主图使用浅色背景，产品居中'), [...NEW_BODY_PROBES, ...OLD_BODY_PROBES].filter((probe) => req6.raw.includes(probe)))
    checks.check('R6 raw request has no source rel prefix', !req6.raw.includes(`[知识 ${DOC_REL}`))
    checks.check('R6 raw request has no source hashes', !req6.raw.includes(v1Hash) && !req6.raw.includes(v2Hash))
    checks.equal('R6 no new inbox file after delete', (await inboxFiles(dirs)).length, inboxBeforeStale.length)
    checks.equal('R6 sources stay invalid after turn', ['missing', 'unavailable'].includes((r6.latestOverview?.sources ?? []).find((s) => s.rel === DOC_REL)?.state), true)

    // ---- restart Host after delete ------------------------------------------
    await ctx.stop()
    ctx = await launchHost(dirs, { generation: 2 })
    gens.push([ctx.probeOut, 'probe-gen2'])
    const memMeta2 = await ctx.memory('/meta')
    checks.equal('post-restart memory /meta 200', memMeta2.status, 200)
    checks.equal('post-restart nativeTurnInjection true', memMeta2.json?.nativeTurnInjection, true)
    const kbMeta2 = await ctx.knowledge('/meta')
    checks.equal('post-restart knowledge initialized true', kbMeta2.status === 200 && kbMeta2.json?.initialized === true, true)
    const search4 = await ctx.knowledge('/search', { method: 'POST', body: { query: '主图规范' } })
    checks.check('post-restart knowledge search still has no deleted doc', !(search4.json?.results ?? []).some((r) => r.rel === DOC_REL))
    checks.equal('post-restart file still absent on disk', existsSync(docAbs), false)
    const ovRestart = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json
    checks.check('post-restart first overview returns persisted turns', (ovRestart?.turns?.length ?? 0) >= 6, { turns: ovRestart?.turns?.length, notes: ovRestart?.notes?.length })
    checks.check('post-restart first overview returns persisted notes', (ovRestart?.notes?.length ?? 0) >= 5, ovRestart?.notes?.length)
    const srcRestart = (ovRestart?.sources ?? []).find((s) => s.rel === DOC_REL)
    checks.check('post-restart source record stays invalid', ['missing', 'unavailable'].includes(srcRestart?.state), srcRestart)
    checks.equal('post-restart source still needsReview', srcRestart?.needsReview, true)
    checks.check('post-restart source did not revive old hash/state', srcRestart?.state !== 'valid' && srcRestart?.hash === v2Hash, { state: srcRestart?.state, hash: srcRestart?.hash })
    const restoreAfterRestart = await ctx.memory('/auto/restore', { method: 'POST', body: { ref: DOC_REL } })
    checks.equal('post-restart restore of deleted source still rejected 409', restoreAfterRestart.status, 409)
    checks.equal('post-restart restore leaves source invalid', ['missing', 'unavailable'].includes((await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionS)}`)).json?.sources?.find((s) => s.rel === DOC_REL)?.state), true)

    // ---- R7: continue after restart -> still no revival ---------------------
    const r7 = await askTurn(ctx, { sessionId: sessionS, text: Q_KB, label: 'D7-after-restart-deleted', control: { reply: REPLY7, holdMs: 350 } })
    const row7 = r7.overviewRow
    checks.equal('R7 status completed', row7.status, 'completed')
    checks.check('R7 items contain no knowledge item for deleted doc', !(row7.items ?? []).some((item) => item.kind === 'knowledge' && item.rel === DOC_REL), row7.items)
    const req7 = r7.conversation[0]
    checks.check('R7 raw request has no deleted doc body probes', !req7.raw.includes('主图使用深色背景，产品居中') && !req7.raw.includes('主图使用浅色背景，产品居中'), [...NEW_BODY_PROBES, ...OLD_BODY_PROBES].filter((probe) => req7.raw.includes(probe)))
    checks.check('R7 raw request has no source rel prefix', !req7.raw.includes(`[知识 ${DOC_REL}`))
    checks.check('R7 raw request has no source hashes', !req7.raw.includes(v1Hash) && !req7.raw.includes(v2Hash))
    checks.equal('R7 no new inbox file after restart', (await inboxFiles(dirs)).length, inboxBeforeStale.length)
    checks.check('R7 sources stay invalid after restart turn', ['missing', 'unavailable'].includes((r7.latestOverview?.sources ?? []).find((s) => s.rel === DOC_REL)?.state), true)
    checks.equal('R7 conversation adapter calls', r7.conversation.length, 1)
    // A source-less rule note from the invalid turn may still be recalled as a
    // short note; what must never come back is the deleted knowledge source.
    checks.check('R7 carried items never include the deleted knowledge source', (row7.items ?? []).every((item) => item.kind !== 'knowledge'), row7.items?.map((item) => item.kind))

    checks.note('final 03 inbox files', await inboxFiles(dirs))
    const stateFinal = await readAutoState(dirs)
    checks.equal('final persisted source state not valid', ['missing', 'unavailable'].includes(stateFinal?.sources?.[Object.keys(stateFinal?.sources ?? {}).find((k) => stateFinal.sources[k].rel === DOC_REL)]?.state), true)
  } catch (error) {
    fatal = error
    checks.check('dual-link suite ran to completion without fatal error', false, String(error?.stack ?? error).slice(0, 1800))
  } finally {
    if (ctx) await ctx.stop().catch(() => {})
    try {
      const inbox = await inboxFiles(dirs)
      const extraFiles = {
        [join(dirs.dataRoot, 'workbench', 'memory-engine', 'auto-state.json')]: 'auto-state.json',
      }
      if (inbox.length > 0) extraFiles[join(dirs.knowledgeRoot, ...inbox[0].split('/'))] = 'collected-inbox-file.md'
      await archiveEvidence(dirs.outputDir, { gens, extraFiles })
    } catch {
      // evidence archive is best-effort
    }
    const summary = await checks.write({
      runRoot: dirs.runRoot,
      fatal: fatal ? String(fatal?.message ?? fatal) : null,
    })
    console.log(`[dual-link] passed=${summary.passed} failed=${summary.failed} evidence=${dirs.outputDir}`)
    await cleanupRunRoot(dirs.runRoot)
  }
  if (checks.failed.length > 0) {
    assert.fail(`dual-link QA failed ${checks.failed.length} check(s): ${checks.failed.map((item) => item.name).join(' | ')}`)
  }
})

test('M2 single-install: memory-only without knowledge provider degrades aggregation honestly', { timeout: 180_000 }, async (t) => {
  const dirs = await createRunRoot('single-memory')
  const checks = new Checks('single-memory', dirs.outputDir)
  const gens = []
  let ctx = null
  let fatal = null
  try {
    const profile = await installPlugins(dirs, [memoryPluginDir])
    const bundles = profile.dsh?.profile?.bundles ?? []
    checks.check('memory-only profile has memory, no knowledge bundle', bundles.includes(memoryPluginName) && !bundles.includes(knowledgePluginName), { bundles })
    ctx = await launchHost(dirs, { generation: 1 })
    gens.push([ctx.probeOut, 'probe-gen1'])
    const seed = await ctx.memory('/brain/document/save', {
      method: 'POST',
      body: {
        type: 'preference',
        title: '主图风格规则',
        body: '主图使用浅色背景，产品居中，不添加大段促销文字。',
        scope: 'workspace',
        privacy: 'internal',
        tags: ['主图', '视觉'],
        revisionNote: 'single-memory seed',
      },
    })
    checks.equal('seed memory doc 200', seed.status, 200)
    const ov0 = (await ctx.memory('/auto/overview')).json
    checks.equal('memory-only overview knowledgeAvailable false', ov0?.knowledgeAvailable, false)
    checks.equal('memory-only overview nativeTurnInjection true', ov0?.nativeTurnInjection, true)
    const s1 = await ctx.memory('/auto/settings', { method: 'POST', body: { autoAggregate: true, expectedRevision: 0 } })
    checks.equal('memory-only enable autoAggregate 200', s1.status, 200)
    const session = await createSession(ctx, dirs.workspaceDir)
    const agg = await ctx.memory('/auto/aggregate', { method: 'POST', body: { sessionId: session, enabled: true } })
    checks.equal('memory-only enable session aggregate 200', agg.status, 200)
    const r1 = await askTurn(ctx, { sessionId: session, text: Q_KB, label: 'SM1', control: { reply: '主图建议浅色背景、产品居中。', holdMs: 250 } })
    const row = r1.overviewRow
    checks.equal('memory-only turn completed', row.status, 'completed')
    checks.equal('memory-only recall assembled', row.recallOutcome, 'assembled')
    checks.check('memory-only memory item carried', (row.items ?? []).some((item) => item.kind === 'memory' && item.stage === 'carried'), row.items)
    checks.equal('memory-only aggregate state not_available', row.aggregate?.state, 'not_available')
    checks.equal('memory-only aggregate reason no_knowledge_provider', row.aggregate?.reason, 'no_knowledge_provider')
    checks.equal('memory-only aggregate errorCode null', row.aggregate?.errorCode ?? null, null)
    checks.equal('memory-only notes still generated', (r1.latestOverview?.notes ?? []).length, 1)
    checks.equal('memory-only no crash: overview degraded false', ov0?.degraded ?? r1.latestOverview?.degraded, false)
    checks.equal('memory-only final request one memory tag', r1.conversation[0]?.openTags, 1)
  } catch (error) {
    fatal = error
    checks.check('single-memory suite ran to completion without fatal error', false, String(error?.stack ?? error).slice(0, 1500))
  } finally {
    if (ctx) await ctx.stop().catch(() => {})
    try {
      await archiveEvidence(dirs.outputDir, {
        gens,
        extraFiles: { [join(dirs.dataRoot, 'workbench', 'memory-engine', 'auto-state.json')]: 'auto-state.json' },
      })
    } catch {}
    const summary = await checks.write({ runRoot: dirs.runRoot, fatal: fatal ? String(fatal?.message ?? fatal) : null })
    console.log(`[single-memory] passed=${summary.passed} failed=${summary.failed} evidence=${dirs.outputDir}`)
    await cleanupRunRoot(dirs.runRoot)
  }
  if (checks.failed.length > 0) {
    assert.fail(`single-memory QA failed ${checks.failed.length} check(s): ${checks.failed.map((item) => item.name).join(' | ')}`)
  }
})

test('M2 single-install: knowledge-only boots and serves bootstrap/search without memory plugin', { timeout: 180_000 }, async (t) => {
  const dirs = await createRunRoot('single-knowledge')
  const checks = new Checks('single-knowledge', dirs.outputDir)
  const gens = []
  let ctx = null
  let fatal = null
  try {
    const profile = await installPlugins(dirs, [knowledgePluginDir])
    const bundles = profile.dsh?.profile?.bundles ?? []
    checks.check('knowledge-only profile has knowledge, no memory bundle', bundles.includes(knowledgePluginName) && !bundles.includes(memoryPluginName), { bundles })
    ctx = await launchHost(dirs, { generation: 1 })
    gens.push([ctx.probeOut, 'probe-gen1'])
    const meta = await ctx.knowledge('/meta')
    checks.equal('knowledge-only /meta 200', meta.status, 200)
    checks.equal('knowledge-only initialized false initially', meta.json?.initialized, false)
    const preview = await ctx.knowledge('/bootstrap/preview', { method: 'POST', body: { dataRoot: dirs.knowledgeRoot } })
    checks.equal('knowledge-only bootstrap preview 200', preview.status, 200)
    checks.equal('knowledge-only preview 11 dirs', (preview.json?.dirs ?? []).length, 11)
    const confirm = await ctx.knowledge('/bootstrap/confirm', { method: 'POST', body: { dataRoot: dirs.knowledgeRoot, subdirs: (preview.json?.dirs ?? []).map((d) => d.name) } })
    checks.equal('knowledge-only bootstrap confirm 200', confirm.status, 200, confirm.text?.slice(0, 200))
    checks.equal('knowledge-only initialized true', confirm.json?.initialized, true)
    const doc = await ctx.knowledge('/document/create', { method: 'POST', body: { dir: '06-知识与方法论', name: '独立知识库文档', content: '# 独立知识库文档\n\n知识库可独立工作，唯一标记 kb-only-7a3f。\n' } })
    checks.equal('knowledge-only doc create 200', doc.status, 200)
    await ctx.knowledge('/sync', { method: 'POST', body: {} })
    const search = await ctx.knowledge('/search', { method: 'POST', body: { query: 'kb-only-7a3f' } })
    checks.check('knowledge-only search finds its doc', (search.json?.results ?? []).some((r) => String(r.rel).includes('独立知识库文档')), search.json?.results?.map((r) => r.rel))
    const tree = await ctx.knowledge('/tree')
    checks.equal('knowledge-only tree 200', tree.status, 200)
    const memMeta = await ctx.memory('/meta')
    checks.check('memory route is not served when memory plugin is not installed', memMeta.status !== 200 && memMeta.json?.configured !== true, { status: memMeta.status })
    const metaAfter = await ctx.knowledge('/meta')
    checks.equal('knowledge-only still healthy after memory probe', metaAfter.status, 200)
    checks.equal('knowledge-only no lock conflict', metaAfter.json?.lockConflict ?? null, null)
    checks.equal('knowledge-only not read only', metaAfter.json?.readOnly, false)
  } catch (error) {
    fatal = error
    checks.check('single-knowledge suite ran to completion without fatal error', false, String(error?.stack ?? error).slice(0, 1500))
  } finally {
    if (ctx) await ctx.stop().catch(() => {})
    try {
      await archiveEvidence(dirs.outputDir, { gens })
    } catch {}
    const summary = await checks.write({ runRoot: dirs.runRoot, fatal: fatal ? String(fatal?.message ?? fatal) : null })
    console.log(`[single-knowledge] passed=${summary.passed} failed=${summary.failed} evidence=${dirs.outputDir}`)
    await cleanupRunRoot(dirs.runRoot)
  }
  if (checks.failed.length > 0) {
    assert.fail(`single-knowledge QA failed ${checks.failed.length} check(s): ${checks.failed.map((item) => item.name).join(' | ')}`)
  }
})
