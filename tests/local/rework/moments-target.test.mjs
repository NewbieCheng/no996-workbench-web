/**
 * Heart-of-the-card tests for Moments per-candidate targeting.
 * Pure draft/orchestration tests plus SSR markup; no browser, host or network.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'
import {
  buildMomentsTargetDraftText,
  buildMomentsScheduleTargetDraftText,
  normalizeMomentsTargetExcerpt,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/target-draft.ts'
import { handoffMomentsTargetCandidate } from '../../../plugins/workbench-brand/src/client/studios/restored/moments/target-handoff.ts'
import { handoffMomentsTargetSchedule } from '../../../plugins/workbench-brand/src/client/studios/restored/moments/schedule-target-handoff.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

async function loadTsx(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    loader: { '.css': 'text' },
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const cardModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/moments/components/CandidateCard.tsx')
const planModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/moments/components/SchedulePlanRow.tsx')

test('excerpt normalization trims, preserves safe paragraph breaks and stays within code-point bounds', () => {
  assert.deepEqual(normalizeMomentsTargetExcerpt(' 第一段\r\n\r\n\r\n第二段  \n'), {
    text: '第一段\n\n第二段',
    truncated: false,
  })
  assert.deepEqual(normalizeMomentsTargetExcerpt('字'.repeat(280)), {
    text: '字'.repeat(280),
    truncated: false,
  })
  assert.deepEqual(normalizeMomentsTargetExcerpt(null), { text: '', truncated: false })
})

test('long excerpts are truncated by code point without splitting emoji and marked as excerpt', () => {
  const raw = '😀'.repeat(290)
  const normalized = normalizeMomentsTargetExcerpt(raw)
  assert.equal(normalized.truncated, true)
  assert.equal([...normalized.text].length, 281)
  assert.equal(normalized.text.endsWith('…'), true)
  assert.equal(normalized.text.includes('\uFFFD'), false)
  assert.equal([...normalized.text].slice(0, 280).join(''), '😀'.repeat(280))
})

test('located draft distinguishes selected text from whole version and never claims upload or sending', () => {
  const selection = buildMomentsTargetDraftText({
    kindLabel: '日常分享',
    versionLabel: '版本 A',
    excerpt: '  第二句话  ',
    mode: 'selection',
  })
  assert.equal(selection, [
    '〔指哪改｜朋友圈快捷创作 · 日常分享｜版本 A｜选段〕',
    '原文：第二句话',
    '请只修改这里：',
  ].join('\n'))
  const whole = buildMomentsTargetDraftText({
    kindLabel: '观点表达',
    versionLabel: '版本 B',
    excerpt: '第一段。\n\n第二段。',
    mode: 'whole',
  })
  assert.equal(whole, [
    '〔指哪改｜朋友圈快捷创作 · 观点表达｜版本 B｜整版〕',
    '原文：第一段。\n\n第二段。',
    '请只修改这里：',
  ].join('\n'))
  assert.ok(!/已上传|已发送|截图已|已附/.test(selection + whole))
  const long = buildMomentsTargetDraftText({
    kindLabel: '日常分享',
    versionLabel: '版本 A',
    excerpt: '甲'.repeat(300),
    mode: 'whole',
  })
  assert.match(long, /\n原文（节选）：甲{280}…\n请只修改这里：$/)
})

test('missing labels and excerpt fall back honestly without blank headers', () => {
  assert.equal(buildMomentsTargetDraftText({
    kindLabel: '  ',
    versionLabel: '\n',
    excerpt: '',
    mode: 'whole',
  }), '〔指哪改｜朋友圈快捷创作 · 文案｜当前版本｜整版〕\n原文：（无正文）\n请只修改这里：')
})

function handoffFixture(options = {}) {
  const calls = []
  const candidates = options.candidates ?? [CANDIDATE]
  const actions = options.noActions ? undefined : {
    bringToConversation(handoff) {
      calls.push(['bring', handoff])
      if (options.throwBring) throw new Error('offline')
      return options.bringResult ?? true
    },
    notify(message, tone) {
      calls.push(['notify', message, tone])
    },
    send() {
      calls.push(['unexpected-send'])
    },
  }
  return {
    calls,
    deps: {
      actions,
      context: { spaceId: 'space-test' },
      title: options.title ?? '周末喝茶',
      running: options.running ?? false,
      getCandidates: options.throwGetCandidates
        ? () => { throw new Error('unavailable') }
        : () => candidates,
    },
  }
}

const CANDIDATE = {
  id: 'candidate-1',
  batchId: 'batch-1',
  kind: 'opinion',
  body: '这是完整观点正文，只应带出选段。',
  createdAt: '2026-12-26T00:00:00.000Z',
}

test('selected excerpt hands off only that candidate, exact excerpt and rewrite intent without sending', async () => {
  const f = handoffFixture()
  const outcome = await handoffMomentsTargetCandidate(
    f.deps,
    CANDIDATE,
    '  只应带出选段  ',
    'selection',
  )
  assert.equal(outcome.ok, true)
  assert.equal(f.calls[0][0], 'bring')
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'moments')
  assert.equal(handoff.methodId, 'moments-targeted-selection')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '周末喝茶')
  assert.equal(handoff.spaceId, 'space-test')
  assert.equal(handoff.draftText, [
    '〔指哪改｜朋友圈快捷创作 · 观点表达｜版本 B｜选段〕',
    '原文：只应带出选段',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(handoff.selectedItemIds[0], 'candidate-1')
  assert.equal(handoff.targetItemId, 'candidate-1')
  assert.deepEqual(handoff.items, [{ id: 'candidate-1', text: '版本 B：只应带出选段' }])
  assert.equal(handoff.draftText.includes(CANDIDATE.body), false)
  assert.deepEqual(f.calls.at(-1), [
    'notify',
    '已把这一版的修改位置带到原生对话，尚未发送；请补充要求后自行发送。',
    'success',
  ])
  assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
})

test('whole-version fallback bounds both the draft excerpt and the handoff item text', async () => {
  const longBody = `${'长'.repeat(500)}\n结尾`
  const longCandidate = { ...CANDIDATE, body: longBody }
  const f = handoffFixture({ title: '   ', candidates: [longCandidate] })
  const outcome = await handoffMomentsTargetCandidate(
    f.deps,
    longCandidate,
    longBody,
    'whole',
  )
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '朋友圈快捷创作草稿')
  assert.match(handoff.draftText, /^〔指哪改｜朋友圈快捷创作 · 观点表达｜版本 B｜整版〕\n原文（节选）：长{280}…\n请只修改这里：$/)
  assert.equal(handoff.draftText.length < 400, true)
  assert.equal(handoff.items[0].text.length < 400, true)
  assert.equal(handoff.items[0].text.includes('结尾'), false)
})

test('running generation or unavailable host refuses without calling handoff or mutating data', async () => {
  const running = handoffFixture({ running: true })
  const runningOutcome = await handoffMomentsTargetCandidate(
    running.deps, CANDIDATE, '选段', 'selection',
  )
  assert.equal(runningOutcome.ok, false)
  assert.match(runningOutcome.message, /正在生成中/)
  assert.equal(running.calls.length, 0)

  const missing = handoffFixture({ noActions: true })
  const missingOutcome = await handoffMomentsTargetCandidate(
    missing.deps, CANDIDATE, '选段', 'selection',
  )
  assert.equal(missingOutcome.ok, false)
  assert.match(missingOutcome.message, /未提供原生对话入口/)
  assert.equal(missing.calls.length, 0)
})

test('host refusal or thrown handoff reports failure and preserves candidate content', async () => {
  for (const options of [{ bringResult: false }, { throwBring: true }]) {
    const f = handoffFixture(options)
    const before = JSON.stringify(CANDIDATE)
    const outcome = await handoffMomentsTargetCandidate(
      f.deps, CANDIDATE, '选段', 'selection',
    )
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /候选文案和发布安排保持不变/)
    assert.deepEqual(f.calls.at(-1), [
      'notify',
      '未能把这一版的修改说明带入原生对话，本地文案保持不变。',
      'info',
    ])
    assert.equal(JSON.stringify(CANDIDATE), before)
    assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
  }
})

test('latest candidate rows supply canonical kind/version labels and normalize whole and selected text', async () => {
  const daily = {
    batchId: 'batch-9',
    kind: 'daily',
    body: '新版开头。\n\n要改这句，保留。',
  }
  const f = handoffFixture({ candidates: [daily] })
  const outcome = await handoffMomentsTargetCandidate(f.deps, daily, ' 要改这句 ', 'selection')
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.ok(handoff.draftText.startsWith('〔指哪改｜朋友圈快捷创作 · 日常分享｜版本 A｜选段〕\n原文：要改这句\n'))
  assert.deepEqual(handoff.items, [{ id: 'batch-9:daily', text: '版本 A：要改这句' }])
  assert.equal(handoff.targetItemId, 'batch-9:daily')

  const opinion = {
    batchId: 'batch-10',
    kind: 'opinion',
    body: '第一段。\r\n\r\n\r\n第二段。   \r\n',
  }
  const paragraphs = handoffFixture({ candidates: [daily, opinion] })
  const whole = await handoffMomentsTargetCandidate(
    paragraphs.deps, opinion, ' 第一段。\r\n\r\n\r\n第二段。 ', 'whole',
  )
  assert.equal(whole.ok, true)
  const wholeHandoff = paragraphs.calls[0][1]
  assert.equal(wholeHandoff.draftText, [
    '〔指哪改｜朋友圈快捷创作 · 观点表达｜版本 B｜整版〕',
    '原文：第一段。\n\n第二段。',
    '请只修改这里：',
  ].join('\n'))
  assert.deepEqual(wholeHandoff.items, [{ id: 'batch-10:opinion', text: '版本 B：第一段。\n\n第二段。' }])
})

test('removed, edited, empty or unreadable candidate targets fail before host calls or notifications', async () => {
  const cases = [
    { name: 'removed row', options: { candidates: [] }, target: CANDIDATE, excerpt: '选段', mode: 'selection', message: /已失效或为空/ },
    {
      name: 'edited selection', options: { candidates: [{ ...CANDIDATE, body: '全新正文。' }] },
      target: CANDIDATE, excerpt: '选段', mode: 'selection', message: /已变化/,
    },
    {
      name: 'old whole text', options: { candidates: [{ ...CANDIDATE, body: '新版正文。' }] },
      target: CANDIDATE, excerpt: CANDIDATE.body, mode: 'whole', message: /已变化/,
    },
    {
      name: 'blank latest row', options: { candidates: [{ ...CANDIDATE, body: ' \n ' }] },
      target: CANDIDATE, excerpt: '选段', mode: 'selection', message: /已失效或为空/,
    },
    { name: 'invalid mode', options: {}, target: CANDIDATE, excerpt: '选段', mode: 'range', message: /未识别修改范围/ },
    { name: 'unreadable list', options: { throwGetCandidates: true }, target: CANDIDATE, excerpt: '选段', mode: 'selection', message: /无法核对当前候选文案/ },
    { name: 'missing target', options: {}, target: null, excerpt: '选段', mode: 'selection', message: /已失效或为空/ },
  ]
  for (const entry of cases) {
    const f = handoffFixture(entry.options)
    const outcome = await handoffMomentsTargetCandidate(f.deps, entry.target, entry.excerpt, entry.mode)
    assert.equal(outcome.ok, false, entry.name)
    assert.match(outcome.message, entry.message, entry.name)
    assert.equal(f.calls.length, 0, `${entry.name} must not call host or notify`)
  }
})

function renderCard(props = {}) {
  const noop = () => {}
  return renderToStaticMarkup(React.createElement(cardModule.CandidateCard, {
    kindLabel: '日常分享',
    versionLabel: '版本 A',
    body: '第一句。第二句。',
    adopted: false,
    disabled: false,
    onSave: noop,
    onToggleAdopt: noop,
    onCopy: noop,
    ...props,
  }))
}

test('SSR: target action appears only when handler exists and respects disabled/empty states', () => {
  const plain = renderCard()
  assert.ok(plain.includes('第一句。第二句。'))
  assert.ok(plain.includes('编辑'))
  assert.ok(plain.includes('复制'))
  assert.equal(plain.includes('data-mm-action="target-pick"'), false)
  assert.equal(plain.includes('data-mm-target-note'), false)

  const enabled = renderCard({ onTarget: async () => ({ ok: true, message: '已带到对话' }) })
  const button = enabled.match(/<button[^>]*data-mm-action="target-pick"[^>]*>/)?.[0] ?? ''
  assert.ok(button.length > 0)
  assert.ok(enabled.includes('指哪改'))
  assert.equal(button.includes('disabled=""'), false)
  assert.equal(enabled.includes('data-mm-target-note'), false, 'no note appears before a real click result')

  for (const props of [{ disabled: true }, { targetDisabled: true }, { body: '   ' }]) {
    const html = renderCard({ onTarget: async () => ({ ok: true, message: 'never' }), ...props })
    const disabledButton = html.match(/<button[^>]*data-mm-action="target-pick"[^>]*>/)?.[0] ?? ''
    assert.ok(disabledButton.includes('disabled=""'))
  }
})

const SCHEDULE = {
  id: 'sched-1-1',
  sourceKey: 'batch-1:daily',
  kind: 'daily',
  body: '第一段完整正文，只改这一段。',
  date: '2026-12-27',
  timeHint: '20:00',
  origin: 'manual',
}

test('schedule draft labels the adopted plan copy separately from version cards and never mentions time', () => {
  const selection = buildMomentsScheduleTargetDraftText({
    kindLabel: '日常分享',
    excerpt: '  第二句话  ',
    mode: 'selection',
  })
  assert.equal(selection, [
    '〔指哪改｜朋友圈快捷创作 · 发布计划｜日常分享｜选段〕',
    '原文：第二句话',
    '只修改发布计划中这条文案的文字；不改建议日期、时间建议、发布计划状态或候选草稿，不保存、不发布、不自动发送。',
    '请只修改这里：',
  ].join('\n'))
  const whole = buildMomentsScheduleTargetDraftText({
    kindLabel: ' ',
    excerpt: '甲'.repeat(310),
    mode: 'whole',
  })
  assert.match(whole, /^〔指哪改｜朋友圈快捷创作 · 发布计划｜计划文案｜整条〕\n原文（节选）：甲{280}…\n/)
  assert.equal(whole.includes(SCHEDULE.date), false)
  assert.equal(whole.includes(SCHEDULE.timeHint), false)
})

function scheduleFixture(options = {}) {
  const calls = []
  const actions = options.noActions ? undefined : {
    bringToConversation(handoff) {
      calls.push(['bring', handoff])
      if (options.throwBring) throw new Error('offline')
      return options.bringResult ?? true
    },
    notify(message, tone) {
      calls.push(['notify', message, tone])
    },
    send() {
      calls.push(['unexpected-send'])
    },
  }
  const schedules = options.schedules ?? [SCHEDULE]
  return {
    calls,
    deps: {
      actions,
      context: { spaceId: 'space-test' },
      title: options.title ?? '周末喝茶',
      running: options.running ?? false,
      getSchedules: options.throwGet ? () => { throw new Error('unavailable') } : () => schedules,
    },
  }
}

test('selected adopted schedule copy hands off its own item only with rewrite intent and no schedule edits', async () => {
  const f = scheduleFixture()
  const before = JSON.stringify([SCHEDULE])
  const outcome = await handoffMomentsTargetSchedule(
    f.deps, SCHEDULE, '  只改这一段  ', 'selection',
  )
  assert.equal(outcome.ok, true)
  assert.deepEqual(f.calls[0], ['bring', f.calls[0][1]])
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'moments')
  assert.equal(handoff.methodId, 'moments-targeted-schedule')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '周末喝茶')
  assert.equal(handoff.spaceId, 'space-test')
  assert.deepEqual(handoff.items, [{ id: 'schedule:sched-1-1', text: '日常分享：只改这一段' }])
  assert.deepEqual(handoff.selectedItemIds, ['schedule:sched-1-1'])
  assert.equal(handoff.targetItemId, 'schedule:sched-1-1')
  assert.ok(handoff.draftText.startsWith('〔指哪改｜朋友圈快捷创作 · 发布计划｜日常分享｜选段〕\n原文：只改这一段\n'))
  assert.equal(handoff.draftText.includes(SCHEDULE.body), false)
  assert.equal(handoff.draftText.includes(SCHEDULE.date), false)
  assert.equal(handoff.draftText.includes(SCHEDULE.timeHint), false)
  assert.equal(handoff.draftText.includes('只修改发布计划中这条文案的文字'), true)
  assert.match(outcome.message, /建议日期、时间建议与发布计划未改变/)
  assert.equal(JSON.stringify([SCHEDULE]), before)
  assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
})

test('whole adopted schedule copy is bounded in draft and item while keeping paragraph text', async () => {
  const longBody = `开头\n\n${'长'.repeat(500)}\n结尾`
  const current = { ...SCHEDULE, body: longBody }
  const f = scheduleFixture({ schedules: [current], title: '   ' })
  const outcome = await handoffMomentsTargetSchedule(
    f.deps, current, longBody, 'whole',
  )
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '朋友圈快捷创作草稿')
  assert.match(handoff.draftText, /^〔指哪改｜朋友圈快捷创作 · 发布计划｜日常分享｜整条〕\n原文（节选）：开头\n\n长{276}…\n/)
  assert.equal(handoff.draftText.includes('结尾'), false)
  assert.equal(handoff.draftText.length < 450, true)
  assert.equal(handoff.items[0].text.length < 400, true)
  assert.equal(handoff.items[0].text.includes('结尾'), false)
})

test('schedule time change does not stale the copy, but removed or altered entries never hand off', async () => {
  const rescheduled = scheduleFixture({
    schedules: [{ ...SCHEDULE, date: '2027-01-03', timeHint: '09:30' }],
  })
  const allowed = await handoffMomentsTargetSchedule(
    rescheduled.deps, SCHEDULE, '只改这一段', 'selection',
  )
  assert.equal(allowed.ok, true)
  assert.equal(rescheduled.calls[0][1].items[0].id, 'schedule:sched-1-1')
  assert.equal(rescheduled.calls[0][1].draftText.includes('2027-01-03'), false)
  assert.equal(rescheduled.calls[0][1].draftText.includes('09:30'), false)

  const altered = [
    [],
    [{ ...SCHEDULE, body: '已经换成新文案。' }],
    [{ ...SCHEDULE, kind: 'opinion' }],
  ]
  for (const schedules of altered) {
    const f = scheduleFixture({ schedules })
    const outcome = await handoffMomentsTargetSchedule(
      f.deps, SCHEDULE, '只改这一段', 'selection',
    )
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /已变化/)
    assert.equal(f.calls.length, 0)
  }
})

test('schedule handoff fails closed for running, missing host, unreadable state and invalid target text', async () => {
  for (const options of [{ running: true }, { noActions: true }, { throwGet: true }]) {
    const f = scheduleFixture(options)
    const outcome = await handoffMomentsTargetSchedule(
      f.deps, SCHEDULE, '只改这一段', 'selection',
    )
    assert.equal(outcome.ok, false)
    assert.equal(f.calls.length, 0)
  }
  for (const [excerpt, mode] of [
    [' \n ', 'selection'],
    ['不是当前安排的选段', 'selection'],
    ['整条内容对不上', 'whole'],
    ['只改这一段', 'range'],
  ]) {
    const f = scheduleFixture()
    const outcome = await handoffMomentsTargetSchedule(f.deps, SCHEDULE, excerpt, mode)
    assert.equal(outcome.ok, false)
    assert.equal(f.calls.length, 0)
  }
  const empty = scheduleFixture({ schedules: [{ ...SCHEDULE, body: '   ' }] })
  const emptyOutcome = await handoffMomentsTargetSchedule(
    empty.deps, { ...SCHEDULE, body: '   ' }, '   ', 'whole',
  )
  assert.equal(emptyOutcome.ok, false)
  assert.match(emptyOutcome.message, /没有可带入的文字/)
  assert.equal(empty.calls.length, 0)
})

test('schedule host refusal or thrown handoff reports failure and never claims schedule or publish changes', async () => {
  for (const options of [{ bringResult: false }, { throwBring: true }]) {
    const f = scheduleFixture(options)
    const outcome = await handoffMomentsTargetSchedule(
      f.deps, SCHEDULE, '只改这一段', 'selection',
    )
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /文案、日期、时间建议和候选草稿保持不变/)
    assert.deepEqual(f.calls.at(-1), [
      'notify',
      '未能把发布计划的修改说明带入原生对话，文案、日期与时间建议保持不变。',
      'info',
    ])
    assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
  }
})

function renderPlan(props = {}) {
  const noop = () => {}
  return renderToStaticMarkup(React.createElement(planModule.SchedulePlanRow, {
    schedule: SCHEDULE,
    disabled: false,
    onUpdateDate: noop,
    onUpdateTimeHint: noop,
    onUpdateBody: noop,
    onMove: noop,
    onCopy: noop,
    onRemove: noop,
    ...props,
  }))
}

test('SSR: plan rows keep date/time-hint editing, copy, move and removal, with targeting only supplied by the host', () => {
  const plain = renderPlan()
  assert.match(plain, /data-mm-plan-id="sched-1-1"/)
  assert.ok(plain.includes(SCHEDULE.body))
  assert.ok(plain.includes('type="date"'))
  assert.ok(plain.includes('aria-label="日常分享建议日期"'))
  assert.ok(plain.includes('aria-label="日常分享时间建议"'))
  assert.ok(plain.includes('aria-label="移除计划"'))
  assert.ok(plain.includes('aria-label="上移"'))
  assert.ok(plain.includes('aria-label="下移"'))
  assert.ok(plain.includes('复制'))
  assert.ok(plain.includes('编辑'))
  assert.equal(plain.includes('data-mm-action="plan-target-pick"'), false)
  assert.equal(plain.includes('data-mm-plan-target-note'), false)

  const onTarget = async () => ({ ok: true, message: '已带到对话' })
  const enabled = renderPlan({ onTarget })
  const button = enabled.match(/<button[^>]*data-mm-action="plan-target-pick"[^>]*>/)?.[0] ?? ''
  assert.ok(button.length > 0)
  assert.ok(enabled.includes('指哪改'))
  assert.equal(button.includes('disabled=""'), false)
  assert.equal(enabled.includes('data-mm-plan-target-note'), false)
  assert.ok(enabled.includes('aria-label="移除计划"'))
  for (const props of [
    { disabled: true },
    { targetDisabled: true },
    { schedule: { ...SCHEDULE, body: '   ' } },
  ]) {
    const html = renderPlan({ onTarget, ...props })
    const disabledButton = html.match(/<button[^>]*data-mm-action="plan-target-pick"[^>]*>/)?.[0] ?? ''
    assert.ok(disabledButton.includes('disabled=""'))
  }
})

test('wiring: Moments shares one handoff lock, routes AI through shared review and keeps the plan date-based', () => {
  const root = resolve(here, '../../..')
  const restored = resolve(root, 'plugins/workbench-brand/src/client/studios/restored')
  const entry = readFileSync(resolve(restored, 'moments.tsx'), 'utf8')
  for (const marker of [
    "import { handoffMomentsTargetSchedule } from './moments/schedule-target-handoff.ts'",
    "import { handoffMomentsTargetCandidate } from './moments/target-handoff.ts'",
    "import { MomentsPlanPanel } from './moments/components/MomentsPlanPanel.tsx'",
    "import { MomentsCandidatePanel } from './moments/components/MomentsCandidatePanel.tsx'",
    "import { MomentsBriefPanel } from './moments/components/MomentsBriefPanel.tsx'",
    "import { useStudioUndo } from './shared/candidate/use-undo.ts'",
    'buildMomentCandidateReviewItems',
    'createMomentCandidateActions',
    'runMomentDayBatch',
    'parseMomentDayOutcome',
    "import { downloadMomentsPlanMarkdown } from './moments/export.ts'",
    'const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)',
    'const handoffBusyRef = useRef(false)',
    'const candidatesRef = useRef(candidates)',
    'candidatesRef.current = candidates',
    "const runningNow = runStateRef.current === 'running'",
    "if (handoffBusyRef.current || runningNow || handoffState === 'sending') {",
    'setTargetHandoffBusy(true)',
    'getCandidates: () => candidatesRef.current',
    'getSchedules: () => schedulesRef.current',
    'if (mountedRef.current) setTargetHandoffBusy(false)',
    'onTarget={handoffAvailable ? handleScheduleTarget : undefined}',
    'onTargetCandidate={handleCandidateTarget}',
    'pageId="moments"',
    'StudioHistoryView',
    'onUndo={handleUndo}',
    'onDownload={handleDownloadPlan}',
    'onAddManual={addManualPlanItem}',
    'onUpdateDate={updatePlanDateFor}',
    'onUpdateTimeHint={updatePlanTimeHintFor}',
    'onUpdateBody={updatePlanBodyFor}',
    'onMove={movePlanItem}',
    'onCopy={(item) => void copyItem(item.body)}',
    'onRemove={removePlanItem}',
  ]) {
    assert.ok(entry.includes(marker), marker)
  }
  assert.equal((entry.match(/handoffBusyRef\.current = true/g) ?? []).length, 3, 'candidate, plan and whole-draft paths acquire one lock')
  assert.equal((entry.match(/handoffBusyRef\.current = false/g) ?? []).length, 3, 'all three paths release the lock in finally blocks')

  // AI results never auto-apply or auto-save: handleGenerate only queues pending candidates.
  const generateBody = entry.slice(entry.indexOf('const handleGenerate = async'), entry.indexOf('/* ---------- 候选编辑'))
  assert.ok(generateBody.length > 0)
  assert.equal(generateBody.includes('setCandidatesNow'), false, 'generation must not write the draft candidates')
  assert.equal(generateBody.includes('setSchedulesNow'), false, 'generation must not write the plan')
  assert.equal(generateBody.includes('persistSnapshot'), false, 'generation must not save a version')
  assert.equal(generateBody.includes('setPendingNow'), true, 'successes go to the review queue')
  assert.equal(entry.includes('MomentsMasthead'), false, 'big hero removed')
  assert.equal(entry.includes('mm-secHead__no'), false, 'section numbering removed')
  assert.equal(entry.includes('mm-masthead'), false, 'masthead removed')
  assert.ok(entry.split('\n').length < 1000, 'moments.tsx stays under 1000 lines')

  const candidatePanel = readFileSync(resolve(restored, 'moments/components/MomentsCandidatePanel.tsx'), 'utf8')
  for (const marker of [
    'StudioCandidateReview',
    'onApply={candidateActions.apply}',
    'onDiscard={candidateActions.discard}',
    'onApplyAll={candidateActions.applyAll}',
    'onDiscardAll={candidateActions.discardAll}',
    'onSaveAsNew={candidateActions.saveAsNew}',
    "const targetDisabled = targetHandoffBusy || handoffState === 'sending'",
    'targetDisabled={targetDisabled}',
    'onTargetCandidate(candidate, excerpt, mode)',
  ]) {
    assert.ok(candidatePanel.includes(marker), marker)
  }
  const briefPanel = readFileSync(resolve(restored, 'moments/components/MomentsBriefPanel.tsx'), 'utf8')
  for (const marker of [
    'data-moments-idea-input=""',
    'data-moments-primary=""',
    'data-moments-handoff=""',
    'data-moments-retry-failed=""',
    "disabled={!canHandoff || handoffState === 'sending' || running || targetHandoffBusy}",
    '重试失败项',
  ]) {
    assert.ok(briefPanel.includes(marker), marker)
  }
  const planPanel = readFileSync(resolve(restored, 'moments/components/MomentsPlanPanel.tsx'), 'utf8')
  for (const marker of [
    'groupPlanByDate(schedules)',
    '下载 Markdown',
    '撤销',
    'PlanComposer',
    'DayPlanSection',
    '手动发布，不会自动发送',
  ]) {
    assert.ok(planPanel.includes(marker), marker)
  }
  const candidateCard = readFileSync(resolve(restored, 'moments/components/CandidateCard.tsx'), 'utf8')
  for (const marker of [
    'readonly targetDisabled?: boolean',
    'if (!onTarget || disabled || targetDisabled || targeting || !body.trim()) return',
    'disabled={disabled || targetDisabled || targeting || !body.trim()}',
    'readonly onRemove?: () => void',
    'aria-label={`移除${kindLabel}候选`}',
  ]) {
    assert.ok(candidateCard.includes(marker), marker)
  }
  const scheduleRow = readFileSync(resolve(restored, 'moments/components/SchedulePlanRow.tsx'), 'utf8')
  for (const marker of [
    'readonly targetDisabled?: boolean',
    'if (!onTarget || disabled || targetDisabled || targeting || !schedule.body.trim()) return',
    'disabled={disabled || targetDisabled || targeting || !schedule.body.trim()}',
    'type="date"',
    'aria-label={`${KIND_LABEL[schedule.kind]}建议日期`}',
    'aria-label={`${KIND_LABEL[schedule.kind]}时间建议`}',
    'aria-label="移除计划"',
    'aria-label="上移"',
    'aria-label="下移"',
  ]) {
    assert.ok(scheduleRow.includes(marker), marker)
  }
  const candidateOrchestration = readFileSync(resolve(restored, 'moments/target-handoff.ts'), 'utf8')
  assert.equal(/\b(setState|setCandidates|setSchedules|submitStudioAction|fetch|localStorage)\s*\(/.test(candidateOrchestration), false)
  assert.equal(candidateOrchestration.includes('getCandidates()'), true)
  const orchestration = readFileSync(resolve(restored, 'moments/schedule-target-handoff.ts'), 'utf8')
  assert.equal(/\b(setSchedules|setCandidates|setIdea|removeScheduleById|updateScheduleTime|submitStudioAction|fetch)\s*\(/.test(orchestration), false)
  assert.equal(/\bactions\?*\.send\s*\(/.test(orchestration), false)
})
