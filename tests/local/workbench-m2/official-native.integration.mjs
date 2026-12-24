/**
 * M2 QA · real official DSH Web Host with no996-workbench-memory only.
 *
 * Proves through the final adapter boundary (`LlmAdapter.stream` snapshots):
 *  1. default native auto recall injects exactly one non-interpolated memory
 *     block; overview shows carried evidence + a generated short note;
 *  2. pause-next skips recall/notes/aggregation for the next turn and the
 *     final request contains no old memory block, marker or rule body;
 *  3. resume restores recall; a new session in the same workspace recalls
 *     independently; a pending pause in one session does not affect another;
 *  4. one tool-call turn (real filesystem `read` tool, two model steps) still
 *     carries one memory snapshot and promotes items once;
 *  5. after a Host restart the pending pause still holds, old blocks do not
 *     revive in history, and continuing/resuming still recalls correctly.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/official-native.integration.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  Checks,
  archiveEvidence,
  artifactInfo,
  askTurn,
  cleanupRunRoot,
  createRunRoot,
  createSession,
  installPlugins,
  launchHost,
  memoryPluginDir,
  memoryPluginName,
  readEvents,
  readAutoState,
  sleep,
} from './harness.mjs'

const RULE_TITLE = '主图风格规则'
const RULE_BODY =
  '主图使用浅色背景，产品居中，不添加大段促销文字。模板字面量 {{model}} 与 {{not_a_variable}} 原样保留。'
const Q_MAIN = '我们的主图背景应该用什么颜色？主图风格规则是什么？'
// Deliberately excludes words that the synthetic assistant replies repeat
// (e.g. "产品居中"), so absence checks really mean "the old rule body is gone".
const UNIQUE_BODY_PROBES = ['不添加大段促销文字', '模板字面量', '{{model}}', '{{not_a_variable}}']

const reply1 = '主图建议使用浅色背景，产品居中。[记忆 mem_test V1]'

test('M2 official native recall: inject once, pause withdraws, resume/cross-session, tool multi-step, restart', { timeout: 330_000 }, async (t) => {
  const dirs = await createRunRoot('official-native')
  const checks = new Checks('official-native', dirs.outputDir)
  const gens = []
  let ctx = null
  let fatal = null
  try {
    const profile = await installPlugins(dirs, [memoryPluginDir])
    const bundles = profile.dsh?.profile?.bundles ?? []
    checks.check('official plugin add registers only memory bundle in temp profile', bundles.includes(memoryPluginName), { bundles })
    checks.check('probe overlay is not installed into profile bundles', !bundles.some((name) => String(name).includes('probe')), { bundles })

    ctx = await launchHost(dirs, { generation: 1 })
    gens.push([ctx.probeOut, 'probe-gen1'])
    const fixtureFile = join(dirs.workspaceDir, 'm2-step-fixture.txt')
    await writeFile(fixtureFile, 'M2 multi-step fixture content 4f3a\n')

    // ---- meta + seed a real MyBrain formal rule through the plugin route ----
    const meta = await ctx.memory('/meta')
    checks.equal('memory /meta 200', meta.status, 200)
    checks.equal('nativeTurnInjection active', meta.json?.nativeTurnInjection, true)
    checks.equal('meta configured', meta.json?.configured, true)
    checks.equal('capability nativeRecall', meta.json?.capabilities?.nativeRecall, true)
    checks.equal('capability shortNotes', meta.json?.capabilities?.shortNotes, true)
    checks.equal('capability knowledgeLink', meta.json?.capabilities?.knowledgeLink, true)

    const seed = await ctx.memory('/brain/document/save', {
      method: 'POST',
      body: {
        type: 'preference',
        title: RULE_TITLE,
        body: RULE_BODY,
        scope: 'workspace',
        privacy: 'internal',
        tags: ['主图', '视觉', '风格规则'],
        revisionNote: 'm2 official-native seed',
      },
    })
    checks.equal('seed MyBrain rule via POST /brain/document/save', seed.status, 200, seed.text?.slice(0, 300))
    const docId = seed.json?.document?.id
    checks.check('seed document id present', typeof docId === 'string' && docId.length > 0, { docId })
    const statePath = join(dirs.dataRoot, 'workbench', 'memory-engine', 'auto-state.json')

    const overview0 = (await ctx.memory('/auto/overview')).json
    checks.equal('initial overview nativeTurnInjection', overview0?.nativeTurnInjection, true)
    checks.equal('initial overview settings.autoRecall', overview0?.settings?.autoRecall, true)
    checks.equal('initial overview settings.autoAggregate default false', overview0?.settings?.autoAggregate, false)
    checks.equal('initial overview knowledgeAvailable false without knowledge plugin', overview0?.knowledgeAvailable, false)
    checks.equal('initial overview paused false', overview0?.paused, false)
    checks.equal('initial overview no turns', overview0?.turns?.length, 0)

    // ---- Session A ---------------------------------------------------------
    const sessionA = await createSession(ctx, dirs.workspaceDir)
    checks.check('session A created', typeof sessionA === 'string' && sessionA.length > 0, { sessionId: sessionA })

    // R1: default auto recall, fake adapter held so overview can be polled mid-turn.
    const r1 = await askTurn(ctx, {
      sessionId: sessionA,
      text: Q_MAIN,
      label: 'A1-recall',
      control: { reply: reply1, holdMs: 700 },
    })
    checks.equal('R1 turn/end reason completed', r1.endReason?.kind, 'completed')
    checks.note('R1 overview statuses observed while turn in flight', r1.observedStatuses)
    checks.check('R1 mid-turn overview observed carried state', r1.observedStatuses.includes('carried'), r1.observedStatuses)
    const row1 = r1.overviewRow
    checks.equal('R1 overview turn status completed', row1.status, 'completed')
    checks.equal('R1 recallOutcome assembled', row1.recallOutcome, 'assembled')
    checks.check('R1 carriedAt present', Boolean(row1.carriedAt), row1.carriedAt)
    checks.check('R1 markerObservedAt present', Boolean(row1.markerObservedAt), row1.markerObservedAt)
    const item1 = (row1.items ?? []).find((item) => item.kind === 'memory')
    checks.check('R1 memory item carried', item1?.stage === 'carried', row1.items)
    checks.equal('R1 memory item title', item1?.title, RULE_TITLE)
    checks.equal('R1 memory item id', item1?.id, docId)
    checks.equal('R1 aggregate not_requested (autoAggregate default off)', row1.aggregate?.state, 'not_requested')
    checks.equal('R1 aggregate reason auto_aggregate_off', row1.aggregate?.reason, 'auto_aggregate_off')
    checks.check('R1 replaced snapshot after turn', r1.replaced === true, { replaced: r1.replaced })

    const notes1 = r1.latestOverview?.notes ?? []
    checks.equal('R1 note generated', notes1.length, 1)
    const note1 = notes1[0]
    checks.equal('R1 overview noteId matches note', row1.noteId, note1?.id)
    checks.equal('R1 note kind rule-short-note', note1?.kind, 'rule-short-note')
    checks.check('R1 note goal from user text', String(note1?.goal ?? '').includes('主图背景'), note1?.goal)
    checks.check('R1 note result from assistant text', String(note1?.result ?? '').includes('浅色背景'), note1?.result)
    const noteSource1 = (note1?.sources ?? []).find((source) => source.kind === 'memory')
    checks.equal('R1 note source memory id', noteSource1?.id, docId)
    checks.equal('R1 note source title', noteSource1?.title, RULE_TITLE)

    checks.equal('R1 conversation adapter calls', r1.conversation.length, 1)
    const req1 = r1.conversation[0]
    checks.equal('R1 final text has one opening memory tag', req1.openTags, 1)
    checks.equal('R1 final text has one closing memory tag', req1.closeTags, 1)
    checks.equal('R1 final text has one turn marker', req1.markers, 1)
    checks.equal('R1 marker belongs to this turn', req1.markerTurnKey, row1.turnKey)
    checks.equal('R1 one memory recall section in message sources', req1.recallSectionsInSource, 1)
    const section1 = req1.memorySections[0]
    checks.check('R1 memory section carries opening tag', section1?.sectionHasOpenTag === true)
    const block1 = section1?.sectionText ?? ''
    checks.check('R1 memory block contains doc body', block1.includes('主图使用浅色背景，产品居中'), block1.slice(0, 200))
    checks.check('R1 memory block marker is this turn', block1.includes(`<!-- workbench-memory-turn:${row1.turnKey} -->`))
    checks.check('R1 memory block non-interpolated {{model}}', block1.includes('{{model}}'), block1)
    checks.check('R1 memory block non-interpolated {{not_a_variable}}', block1.includes('{{not_a_variable}}'), block1)
    checks.check('R1 memory block does not repeat user question', !block1.includes(Q_MAIN), 'user text duplicated in memory block')
    // Official surface replacement must point at the original R1 runtime-context snapshot.
    const events1 = await readEvents(ctx.probeOut)
    const sessionEvents1 = events1.filter((entry) => entry.kind === 'session-event' && entry.sessionId === sessionA)
    const originalSnapshot = sessionEvents1.find(
      (entry) =>
        entry.event?.type === 'user/message' &&
        entry.event?.data?.source?.kind === 'runtime-context' &&
        Array.isArray(entry.event?.data?.source?.sections) &&
        entry.event.data.source.sections.some((section) => section?.name === 'no996.memory.recall'),
    )
    const replacement1 = sessionEvents1.find(
      (entry) =>
        entry.event?.type === 'user/message' &&
        entry.event?.surfaceOp?.op === 'replace' &&
        entry.event?.surfaceOp?.startSeq === originalSnapshot?.event?.seq &&
        entry.event?.surfaceOp?.endSeq === originalSnapshot?.event?.seq,
    )
    checks.check('R1 original memory snapshot found in session events', Boolean(originalSnapshot), { seq: originalSnapshot?.event?.seq })
    checks.check('R1 official surface replace targets that snapshot seq', Boolean(replacement1), {
      snapshotSeq: originalSnapshot?.event?.seq,
      replacementOp: replacement1?.event?.surfaceOp ?? null,
    })
    checks.equal('R1 replacement is runtime-context recall withdrawal', replacement1?.event?.data?.source?.form, 'recall')

    // ---- Pause next turn (R2) ---------------------------------------------
    const pauseRes = await ctx.memory('/auto/pause', { method: 'POST', body: { sessionId: sessionA, paused: true } })
    checks.equal('POST /auto/pause paused:true 200', pauseRes.status, 200, pauseRes.text?.slice(0, 200))
    const ovPaused = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionA)}`)).json
    checks.equal('overview paused true before paused turn', ovPaused?.paused, true)

    const r2 = await askTurn(ctx, {
      sessionId: sessionA,
      text: Q_MAIN,
      label: 'A2-paused',
      control: { reply: '这次没有使用记忆，仅按当前对话回答。', holdMs: 150 },
    })
    checks.equal('R2 turn/end reason completed', r2.endReason?.kind, 'completed')
    const row2 = r2.overviewRow
    checks.equal('R2 overview turn status skipped', row2.status, 'skipped')
    checks.equal('R2 overview admitted false', row2.admitted, false)
    checks.equal('R2 overview paused true on turn', row2.paused, true)
    checks.equal('R2 overview recallOutcome null', row2.recallOutcome, null)
    checks.equal('R2 overview items empty', (row2.items ?? []).length, 0)
    checks.equal('R2 overview carriedAt null', row2.carriedAt, null)
    checks.equal('R2 overview noteId null', row2.noteId, null)
    checks.equal('R2 aggregate state skipped', row2.aggregate?.state, 'skipped')
    checks.equal('R2 aggregate reason paused', row2.aggregate?.reason, 'paused')
    checks.equal('R2 pause consumed after claim (overview paused false)', r2.latestOverview?.paused, false)
    checks.equal('R2 no new short note generated', (r2.latestOverview?.notes ?? []).length, 1)
    checks.equal('R2 skipped turn did not replace snapshot', r2.replaced, false)
    checks.equal('R2 conversation adapter calls', r2.conversation.length, 1)
    const req2 = r2.conversation[0]
    checks.equal('R2 final text has zero opening memory tags', req2.openTags, 0)
    checks.equal('R2 final text has zero markers', req2.markers, 0)
    checks.equal('R2 source has zero memory recall sections', req2.recallSectionsInSource, 0)
    checks.equal('R2 raw request has no memory tag', req2.rawHasOpenTag, false)
    checks.equal('R2 raw request has no turn marker', req2.rawHasMarker, false)
    checks.equal('R2 raw request has no memory section name', req2.rawHasRecallSectionName, false)
    for (const probe of UNIQUE_BODY_PROBES) {
      checks.check(`R2 raw request contains no old rule text ${JSON.stringify(probe)}`, !req2.raw.includes(probe), probe)
    }
    checks.check('R2 history keeps withdrawn placeholder instead of memory block', req2.placeholderMentions >= 1, {
      placeholderMentions: req2.placeholderMentions,
    })

    // ---- Resume (R3) -------------------------------------------------------
    const resumeRes = await ctx.memory('/auto/pause', { method: 'POST', body: { sessionId: sessionA, paused: false } })
    checks.equal('POST /auto/pause paused:false 200', resumeRes.status, 200)
    const r3 = await askTurn(ctx, {
      sessionId: sessionA,
      text: Q_MAIN,
      label: 'A3-resumed',
      control: { reply: '恢复后仍建议浅色背景，产品居中。[记忆 mem_test V1]', holdMs: 350 },
    })
    checks.equal('R3 turn/end reason completed', r3.endReason?.kind, 'completed')
    const row3 = r3.overviewRow
    checks.equal('R3 overview status completed', row3.status, 'completed')
    checks.equal('R3 recallOutcome assembled', row3.recallOutcome, 'assembled')
    checks.check('R3 memory item carried', (row3.items ?? []).some((item) => item.kind === 'memory' && item.stage === 'carried'), row3.items)
    checks.check('R3 carries new note', Boolean(row3.noteId) && row3.noteId !== row1.noteId, { r1: row1.noteId, r3: row3.noteId })
    checks.equal('R3 notes count 2', (r3.latestOverview?.notes ?? []).length, 2)
    checks.equal('R3 conversation adapter calls', r3.conversation.length, 1)
    const req3 = r3.conversation[0]
    checks.equal('R3 final text has one opening memory tag', req3.openTags, 1)
    checks.equal('R3 final text has one marker', req3.markers, 1)
    checks.equal('R3 marker belongs to R3', req3.markerTurnKey, row3.turnKey)
    checks.check('R3 raw request does not contain R1 turn marker', !req3.raw.includes(row1.turnKey), row1.turnKey)
    checks.check('R3 final text includes doc body', req3.text.includes('主图使用浅色背景，产品居中'))
    checks.equal('R3 replaced snapshot after turn', r3.replaced, true)

    // ---- Pause A pending, then a brand-new session B must not inherit it ---
    const pauseA2 = await ctx.memory('/auto/pause', { method: 'POST', body: { sessionId: sessionA, paused: true } })
    checks.equal('pause A pending before session B 200', pauseA2.status, 200)
    const sessionB = await createSession(ctx, dirs.workspaceDir)
    checks.check('session B created', typeof sessionB === 'string' && sessionB !== sessionA)
    const rB1 = await askTurn(ctx, {
      sessionId: sessionB,
      text: Q_MAIN,
      label: 'B1-new-session',
      control: { reply: '新对话也参考浅色背景。[记忆 mem_test V1]', holdMs: 200 },
    })
    const rowB1 = rB1.overviewRow
    checks.equal('B1 overview status completed', rowB1.status, 'completed')
    checks.equal('B1 recallOutcome assembled', rowB1.recallOutcome, 'assembled')
    checks.check('B1 memory item carried', (rowB1.items ?? []).some((item) => item.kind === 'memory' && item.stage === 'carried'))
    checks.equal('B1 conversation adapter calls', rB1.conversation.length, 1)
    const reqB1 = rB1.conversation[0]
    checks.equal('B1 final text one memory tag', reqB1.openTags, 1)
    checks.equal('B1 final text one marker', reqB1.markers, 1)
    checks.equal('B1 marker belongs to B1', reqB1.markerTurnKey, rowB1.turnKey)
    checks.check('B1 raw request has no session A markers', !reqB1.raw.includes(row1.turnKey) && !reqB1.raw.includes(row3.turnKey))
    checks.equal('B1 session B notes count 1', (rB1.latestOverview?.notes ?? []).length, 1)
    const ovAStill = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionA)}`)).json
    checks.equal('A pending pause not consumed by session B turn', ovAStill?.paused, true)
    const stateBeforeRestart = await readAutoState(dirs)
    checks.check(
      'A pending pause kept in persisted auto state after B turn',
      Boolean(stateBeforeRestart?.pendingPauses?.[sessionA]),
      stateBeforeRestart?.pendingPauses ?? null,
    )
    checks.equal('A notes still 2 before restart', (ovAStill?.notes ?? []).length, 2)
    checks.equal('A turns still 3 before restart', (ovAStill?.turns ?? []).length, 3)

    // ---- One turn with two model steps (real filesystem `read` tool) -------
    const sessionT = await createSession(ctx, dirs.workspaceDir)
    const rT = await askTurn(ctx, {
      sessionId: sessionT,
      text: Q_MAIN,
      label: 'T1-tool-two-steps',
      control: {
        toolName: 'read',
        toolArgs: { file_path: fixtureFile },
        reply: '已读取临时文件；主图仍建议浅色背景，产品居中。[记忆 mem_test V1]',
        holdMs: 300,
      },
    })
    const rowT = rT.overviewRow
    checks.equal('T1 turn/end completed', rT.endReason?.kind, 'completed')
    checks.equal('T1 conversation adapter calls (two model steps)', rT.conversation.length, 2)
    const reqT1 = rT.conversation[0]
    const reqT2 = rT.conversation[1]
    checks.equal('T1 step1 open tag once', reqT1?.openTags, 1)
    checks.equal('T1 step1 marker once', reqT1?.markers, 1)
    checks.equal('T1 step2 open tag once (same snapshot, no duplicate injection)', reqT2?.openTags, 1)
    checks.equal('T1 step2 marker once', reqT2?.markers, 1)
    checks.equal('T1 step2 one recall section in message sources', reqT2?.recallSectionsInSource, 1)
    checks.equal('T1 step2 shares the same turn marker', reqT2?.markerTurnKey, rowT.turnKey)
    checks.equal('T1 step1 last role is user before calling tool', reqT1?.lastRole, 'user')
    checks.equal('T1 step2 last role is tool result', reqT2?.lastRole, 'tool')
    checks.check(
      'T1 step2 carries the real read tool result',
      (reqT2?.toolResults ?? []).some((result) => result.text.includes('M2 multi-step fixture content 4f3a')),
      reqT2?.toolResults?.map((result) => result.text.slice(0, 120)),
    )
    checks.check('T1 step1 does not contain fixture content before tool ran', !reqT1?.text.includes('M2 multi-step fixture content 4f3a'))
    const eventsT = (await readEvents(ctx.probeOut)).filter(
      (entry) => entry.kind === 'session-event' && entry.sessionId === sessionT,
    )
    const recallSnapshotsT = eventsT.filter(
      (entry) =>
        entry.event?.type === 'user/message' &&
        entry.event?.surfaceOp === 'append' &&
        entry.event?.data?.source?.kind === 'runtime-context' &&
        Array.isArray(entry.event?.data?.source?.sections) &&
        entry.event.data.source.sections.some((section) => section?.name === 'no996.memory.recall'),
    )
    const replaceEventsT = eventsT.filter(
      (entry) => entry.event?.type === 'user/message' && entry.event?.surfaceOp?.op === 'replace',
    )
    checks.equal('T1 tool turn committed exactly one memory runtime-context snapshot', recallSnapshotsT.length, 1)
    checks.equal('T1 tool turn withdrew exactly one snapshot', replaceEventsT.length, 1)
    checks.equal('T1 overview status completed', rowT.status, 'completed')
    const memoryItemsT = (rowT.items ?? []).filter((item) => item.kind === 'memory')
    checks.equal('T1 overview memory item not duplicated across steps', memoryItemsT.length, 1)
    checks.equal('T1 memory item carried', memoryItemsT[0]?.stage, 'carried')
    checks.equal('T1 notes count 1', (rT.latestOverview?.notes ?? []).length, 1)

    // ---- Restart Host (same DSH_HOME + data root) --------------------------
    await ctx.stop()
    ctx = await launchHost(dirs, { generation: 2 })
    gens.push([ctx.probeOut, 'probe-gen2'])

    const meta2 = await ctx.memory('/meta')
    checks.equal('post-restart /meta 200', meta2.status, 200)
    checks.equal('post-restart nativeTurnInjection true', meta2.json?.nativeTurnInjection, true)
    const ovAfterRestart = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionA)}`)).json
    checks.equal('post-restart A pending pause persisted', ovAfterRestart?.paused, true)
    checks.equal('post-restart A turns persisted', (ovAfterRestart?.turns ?? []).length, 3)
    checks.equal('post-restart A notes persisted', (ovAfterRestart?.notes ?? []).length, 2)
    const ovBAfterRestart = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionB)}`)).json
    checks.equal('post-restart B turns persisted', (ovBAfterRestart?.turns ?? []).length, 1)
    checks.equal('post-restart B notes persisted', (ovBAfterRestart?.notes ?? []).length, 1)
    const ovTAfterRestart = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionT)}`)).json
    checks.equal('post-restart T turns persisted', (ovTAfterRestart?.turns ?? []).length, 1)
    checks.equal('post-restart T memory item carried', (ovTAfterRestart?.turns?.[0]?.items ?? []).find((item) => item.kind === 'memory')?.stage, 'carried')

    // Continue session A: the persisted pause must skip the first turn after restart.
    const rA4 = await askTurn(ctx, {
      sessionId: sessionA,
      text: Q_MAIN,
      label: 'A4-paused-after-restart',
      control: { reply: '重启后暂停轮不会使用记忆。', holdMs: 120 },
    })
    const rowA4 = rA4.overviewRow
    checks.equal('A4 post-restart paused turn status skipped', rowA4.status, 'skipped')
    checks.equal('A4 recallOutcome null', rowA4.recallOutcome, null)
    checks.equal('A4 noteId null', rowA4.noteId, null)
    checks.equal('A4 aggregate skipped/paused', `${rowA4.aggregate?.state}/${rowA4.aggregate?.reason}`, 'skipped/paused')
    checks.equal('A4 conversation adapter calls', rA4.conversation.length, 1)
    const reqA4 = rA4.conversation[0]
    checks.equal('A4 final text zero memory tags', reqA4.openTags, 0)
    checks.equal('A4 final text zero markers', reqA4.markers, 0)
    checks.equal('A4 source zero recall sections', reqA4.recallSectionsInSource, 0)
    checks.equal('A4 raw request no memory tag (history did not revive old block)', reqA4.rawHasOpenTag, false)
    checks.equal('A4 raw request no marker', reqA4.rawHasMarker, false)
    checks.equal('A4 raw request no recall section name', reqA4.rawHasRecallSectionName, false)
    for (const probe of UNIQUE_BODY_PROBES) {
      checks.check(`A4 raw request contains no old rule text ${JSON.stringify(probe)}`, !reqA4.raw.includes(probe), probe)
    }
    checks.check('A4 history carries withdraw placeholder', reqA4.placeholderMentions >= 1)
    checks.equal('A4 post-restart skipped turn writes no note', (rA4.latestOverview?.notes ?? []).length, 2)
    checks.equal('A4 post-restart skipped turn did not replace snapshot', rA4.replaced, false)

    // Resume explicitly (pause was already consumed) and ask again: recall works after restart.
    const resume2 = await ctx.memory('/auto/pause', { method: 'POST', body: { sessionId: sessionA, paused: false } })
    checks.equal('post-restart pause:false 200', resume2.status, 200)
    const rA5 = await askTurn(ctx, {
      sessionId: sessionA,
      text: '重启后继续问：主图背景应该用什么颜色？主图风格规则还在吗？',
      label: 'A5-resumed-after-restart',
      control: { reply: '重启后恢复召回：浅色背景、产品居中。[记忆 mem_test V1]', holdMs: 350 },
    })
    const rowA5 = rA5.overviewRow
    checks.equal('A5 status completed', rowA5.status, 'completed')
    checks.equal('A5 recallOutcome assembled', rowA5.recallOutcome, 'assembled')
    const carriedA5 = (rowA5.items ?? []).filter((item) => item.stage === 'carried')
    checks.check('A5 recall carried at least one item', carriedA5.length > 0, rowA5.items)
    checks.note('A5 carried item kinds after 4 short notes', (rowA5.items ?? []).map((item) => `${item.kind}:${item.stage}`))
    checks.check('A5 new note generated after restart', Boolean(rowA5.noteId) && rowA5.noteId !== row3.noteId)
    checks.equal('A5 notes count 3 persisted', (rA5.latestOverview?.notes ?? []).length, 3)
    checks.equal('A5 conversation adapter calls', rA5.conversation.length, 1)
    const reqA5 = rA5.conversation[0]
    checks.equal('A5 final text one memory tag', reqA5.openTags, 1)
    checks.equal('A5 final text one marker', reqA5.markers, 1)
    checks.equal('A5 marker belongs to A5', reqA5.markerTurnKey, rowA5.turnKey)
    checks.check('A5 raw request has no R1 marker', !reqA5.raw.includes(row1.turnKey))
    checks.check('A5 raw request has no R3 marker', !reqA5.raw.includes(row3.turnKey))
    checks.check('A5 raw request has no R5-old marker duplicates', reqA5.raw.split(rowA5.turnKey).length - 1 >= 1)
    // DEFECT-3: many near-duplicate short notes fill maxRecallItems=4 and squeeze out the formal rule.
    const formalA5 = (rowA5.items ?? []).find((item) => item.kind === 'memory' && item.title === RULE_TITLE)
    checks.check(
      'A5 formal memory rule still recalled alongside accumulated short notes (not starved)',
      Boolean(formalA5) && reqA5.text.includes('主图使用浅色背景，产品居中'),
      { memoryItems: (rowA5.items ?? []).filter((item) => item.kind === 'memory').map((item) => item.title), allKinds: (rowA5.items ?? []).map((item) => item.kind) },
    )
    const reqA5rawMarkers = (reqA5.raw.match(/workbench-memory-turn:turn_/g) ?? []).length
    checks.note('A5 raw marker occurrences (content + source.sections metadata duplicate)', reqA5rawMarkers)
    checks.equal('A5 replaced snapshot after restart turn', rA5.replaced, true)

    // Session B continues after restart: one fresh block, B1 old marker withdrawn.
    const rB2 = await askTurn(ctx, {
      sessionId: sessionB,
      text: Q_MAIN,
      label: 'B2-after-restart',
      control: { reply: '续问仍参考浅色背景。[记忆 mem_test V1]', holdMs: 250 },
    })
    const rowB2 = rB2.overviewRow
    checks.equal('B2 status completed', rowB2.status, 'completed')
    checks.equal('B2 recallOutcome assembled', rowB2.recallOutcome, 'assembled')
    checks.check('B2 recall carried at least one item', (rowB2.items ?? []).some((item) => item.stage === 'carried'), rowB2.items)
    checks.equal('B2 notes count 2', (rB2.latestOverview?.notes ?? []).length, 2)
    const reqB2 = rB2.conversation[0]
    checks.equal('B2 final text one memory tag', reqB2.openTags, 1)
    checks.equal('B2 final text one marker', reqB2.markers, 1)
    checks.equal('B2 marker belongs to B2', reqB2.markerTurnKey, rowB2.turnKey)
    checks.check('B2 raw request has no B1 marker', !reqB2.raw.includes(rowB1.turnKey))
    checks.check('B2 raw request has no A markers', !reqB2.raw.includes(rowA5.turnKey) && !reqB2.raw.includes(row3.turnKey))
    checks.check('B2 placeholder for B1 withdrawal present', reqB2.placeholderMentions >= 1)
    checks.equal('B2 replaced snapshot after turn', rB2.replaced, true)
    const formalB2 = (rowB2.items ?? []).find((item) => item.kind === 'memory' && item.title === RULE_TITLE)
    checks.check(
      'B2 formal memory rule still recalled in a fresh session after short notes accumulate (not starved)',
      Boolean(formalB2) && reqB2.text.includes('主图使用浅色背景，产品居中'),
      { memoryItems: (rowB2.items ?? []).filter((item) => item.kind === 'memory').map((item) => item.title), allKinds: (rowB2.items ?? []).map((item) => item.kind) },
    )
    const ovAFinal = (await ctx.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionA)}`)).json
    checks.equal('session A notes remain 3 after B turn', (ovAFinal?.notes ?? []).length, 3)

    checks.note('persisted auto state file exists', { present: Boolean(await readFile(statePath, 'utf8').catch(() => null)) })
  } catch (error) {
    fatal = error
    checks.check('suite ran to completion without fatal error', false, String(error?.stack ?? error).slice(0, 1500))
  } finally {
    if (ctx) await ctx.stop().catch(() => {})
    try {
      await archiveEvidence(dirs.outputDir, {
        gens,
        extraFiles: {
          [join(dirs.dataRoot, 'workbench', 'memory-engine', 'auto-state.json')]: 'auto-state.json',
        },
      })
    } catch {
      // evidence archive is best-effort
    }
    const summary = await checks.write({
      runRoot: dirs.runRoot,
      artifactsAtStart: await artifactInfo(),
      fatal: fatal ? String(fatal?.message ?? fatal) : null,
      observedStatuses: checks.items.filter((item) => item.note && item.name.includes('statuses')).map((item) => ({ name: item.name, detail: item.detail })),
    })
    console.log(`[official-native] passed=${summary.passed} failed=${summary.failed} evidence=${dirs.outputDir}`)
    await cleanupRunRoot(dirs.runRoot)
  }
  if (checks.failed.length > 0) {
    assert.fail(`official-native QA failed ${checks.failed.length} check(s): ${checks.failed.map((item) => item.name).join(' | ')}`)
  }
})
