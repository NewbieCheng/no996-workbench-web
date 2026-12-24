/**
 * 合规审核行为保护（纯逻辑，无浏览器、无真实模型）。
 * 覆盖无命中、健康开关、平台差异、重复句映射、15,000 字边界、
 * 过滤批量替换、撤销、复检、平台草稿隔离、报告与下载适配。
 * Run: node --experimental-strip-types --test tests/local/rework/legal-review-behavior.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { reviewEngine } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/review-engine.ts'
import { buildReviewReport } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/report.ts'
import {
  DOWNLOAD_REVOKE_DELAY_MS,
  downloadTextFile,
  reviewFilename,
} from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/download.ts'
import { sample, initial, channels, reminders } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/model.ts'
import {
  applyBulkReplacements,
  applyIssueReplacement,
  issueKey,
  remapEdits,
  reviseDraft,
  undoDraft,
} from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/revision-model.ts'
import { createBulkReplaceConfirmation } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/confirmation.ts'
import { planStart } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/review-controller.ts'

const versionOf = (text, extra = {}) => ({ text, undo: [], checked: false, edits: {}, ...extra })

test('无命中、健康类开关与人工强制开启均保持原判定', () => {
  const plain = { ...initial, title: '', body: '今天天气很好，我去公园散步。', product: null, selected: [0] }
  const plainEngine = reviewEngine(plain, 0)
  const plainText = plainEngine.original
  assert.equal(plainEngine.health(), false)
  assert.deepEqual(plainEngine.scan(plainText), [])
  assert.equal(plainEngine.groupState('大健康', [], plainText), '未检查')
  assert.equal(plainEngine.groupState('平台', [], plainText), '未命中词表')
  assert.equal(plainEngine.groupState('通用广告', [], plainText), '未命中词表')
  assert.deepEqual(plainEngine.healthItems(plainText), ['本次未开启大健康专项审核。'])
  assert.equal(plainEngine.changes([]), '原提示句已移除或改写 0 处，仍命中原句 0 处，新增命中句 0 处。')

  const tea = reviewEngine(sample(0), 0)
  assert.equal(tea.health(), true)
  assert.equal(tea.scan(tea.original).length, 3)

  const teaSkipped = reviewEngine({ ...sample(0), manualHealth: false }, 0)
  assert.equal(teaSkipped.health(), false)
  const teaHits = teaSkipped.scan(teaSkipped.original)
  assert.equal(teaHits.length, 2)
  assert.deepEqual(teaHits.map((hit) => hit.hits.map((rule) => rule.group)), [['通用广告'], ['平台']])
  assert.equal(teaSkipped.groupState('大健康', teaHits, teaSkipped.original), '未检查')
  assert.deepEqual(teaSkipped.healthItems(teaSkipped.original), ['检测到相关表达或产品，但本次未进行专项审核。'])

  const courseSkipped = reviewEngine({ ...sample(2), manualHealth: false }, 0)
  assert.deepEqual(courseSkipped.healthItems(courseSkipped.original), ['本次未开启大健康专项审核。'])

  const forced = reviewEngine(
    { ...initial, title: '', body: '一杯能增强免疫力。', product: null, manualHealth: true, selected: [0] },
    0,
  )
  assert.equal(forced.health(), true)
  assert.ok(forced.scan(forced.original).length > 0)
})

test('逐平台提醒、平台开关与广告开关互不串用', () => {
  for (const active of [0, 1, 2]) {
    const engine = reviewEngine(sample(0), active)
    assert.equal(engine.channel, channels[active])
    assert.equal(engine.checks()[0], reminders[active])
    const wechat = engine.scan(engine.original).find((hit) => hit.sentence.includes('加我微信'))
    assert.ok(wechat)
    const platformRule = wechat.hits.find((rule) => rule.group === '平台')
    assert.ok(platformRule.advice.includes(channels[active] + '场景下请核对联系方式及交易路径。' + reminders[active]))
    assert.equal(
      buildReviewReport(engine, engine.original, engine.scan(engine.original)).split('\n')[0],
      channels[active],
    )
  }

  const noPlatform = reviewEngine({ ...sample(0), platformCheck: false }, 0)
  const noPlatformHits = noPlatform.scan(noPlatform.original)
  assert.equal(noPlatformHits.some((hit) => hit.hits.some((rule) => rule.group === '平台')), false)
  assert.equal(noPlatform.groupState('平台', noPlatformHits, noPlatform.original), '未检查')
  assert.equal(noPlatform.checks()[0], '本次未做平台审核。')

  const noAd = reviewEngine({ ...sample(0), adCheck: false }, 0)
  const noAdHits = noAd.scan(noAd.original)
  assert.equal(noAdHits.some((hit) => hit.hits.some((rule) => rule.group === '通用广告')), false)
  assert.equal(noAd.groupState('通用广告', noAdHits, noAd.original), '未检查')
  assert.ok(noAd.checks().includes('本次未做广告营销审核。'))
})

test('相同句出现两次：命中范围独立，编辑按替换区间保留到正确的句子', () => {
  const engine = reviewEngine(sample(0), 0)
  const dup = '每天一杯，帮你增强免疫力。\n每天一杯，帮你增强免疫力。'
  const hits = engine.scan(dup)
  assert.equal(hits.length, 2)
  assert.deepEqual(hits.map((hit) => [hit.start, hit.end]), [[0, 13], [14, 27]])
  assert.equal(hits[0].suggestion, '这是我下午常喝的一款茶。')
  assert.equal(hits[1].suggestion, '这是我下午常喝的一款茶。')

  const firstKey = issueKey(hits[0])
  const secondKey = issueKey(hits[1])
  const edits = { [firstKey]: '第一句的改写', [secondKey]: '第二句的改写' }
  const next = applyIssueReplacement(dup, hits[0], 'X')
  assert.equal(next, 'X\n每天一杯，帮你增强免疫力。')
  const nextHits = engine.scan(next)
  assert.equal(nextHits.length, 1)
  assert.equal(nextHits[0].start, 2)
  const newKey = issueKey(nextHits[0])

  assert.deepEqual(remapEdits(hits, nextHits, edits), { [newKey]: '第一句的改写' }, '旧顺序映射在重复句上的已知偏差')
  const ranged = reviseDraft({
    version: versionOf(dup, { edits }),
    nextText: next,
    currentHits: hits,
    scan: engine.scan,
    ranges: [{ start: hits[0].start, end: hits[0].end, value: 'X' }],
  })
  assert.equal(ranged.ok, true)
  assert.equal(ranged.changed, true)
  assert.deepEqual(ranged.patch.edits, { [newKey]: '第二句的改写' }, '第一句被替换，第二句的编辑仍在剩下的第二句')
  assert.deepEqual(ranged.patch.undo, [dup])
  assert.equal(ranged.patch.checked, false)

  const onlyFirst = reviseDraft({
    version: versionOf(dup, { edits: { [firstKey]: '只改第一句' } }),
    nextText: next,
    currentHits: hits,
    scan: engine.scan,
    ranges: [{ start: hits[0].start, end: hits[0].end, value: 'X' }],
  })
  assert.deepEqual(onlyFirst.patch.edits, {}, '被替换的第一句编辑不得挪给剩余第二句')

  const onlySecond = reviseDraft({
    version: versionOf(dup, { edits: { [secondKey]: '只改第二句' } }),
    nextText: next,
    currentHits: hits,
    scan: engine.scan,
    ranges: [{ start: hits[0].start, end: hits[0].end, value: 'X' }],
  })
  assert.deepEqual(onlySecond.patch.edits, { [newKey]: '只改第二句' }, '第二句编辑不能因第一句被删除而丢失')
})

test('15,000 字边界：原稿检查拒绝超限但恰好 15,000 字通过，修订稿同边界', () => {
  const exactForm = { ...sample(0), title: '', body: '甲'.repeat(15000) }
  const exactPlan = planStart({ form: exactForm, versions: {}, active: null, context: '' })
  assert.equal('error' in exactPlan, false)
  assert.equal(exactPlan.commit.versions[0].text.length, 15000)

  const over = planStart({ form: { ...exactForm, body: '甲'.repeat(15001) }, versions: {}, active: null, context: '' })
  assert.deepEqual(over, { error: '本地体验每次最多检查 15,000 字，请分段提交。未截断原稿。' })
  const withTitle = planStart({ form: { ...exactForm, title: '标题' }, versions: {}, active: null, context: '' })
  assert.deepEqual(withTitle, { error: '本地体验每次最多检查 15,000 字，请分段提交。未截断原稿。' })

  const engine = reviewEngine(sample(0), 0)
  const version = versionOf('旧稿')
  const exact = reviseDraft({ version, nextText: '甲'.repeat(15000), currentHits: [], scan: engine.scan })
  assert.equal(exact.ok, true)
  const tooLong = reviseDraft({ version, nextText: '甲'.repeat(15001), currentHits: [], scan: engine.scan })
  assert.deepEqual(tooLong, { ok: false, message: '请将稿件控制在 15,000 字以内。' })
  const blank = reviseDraft({ version, nextText: '   ', currentHits: [], scan: engine.scan })
  assert.deepEqual(blank, { ok: false, message: '修订稿不能为空，请改写或补充内容。' })
})

test('过滤后批量替换、全量批量替换、撤销与重新检查保持原计数与文本', () => {
  const engine = reviewEngine(sample(0), 0)
  const original = engine.original
  const hits = engine.scan(original)
  const version = versionOf(original)
  const healthPending = createBulkReplaceConfirmation(0, version, hits, '大健康', {})
  assert.ok(healthPending)
  assert.equal(healthPending.message, '将 1 处建议写入当前平台修订稿，未提供建议的句子保留。继续吗？')
  assert.equal(healthPending.replacements.length, 1)
  const next1 = applyBulkReplacements(original, healthPending.replacements)
  assert.equal(next1.includes('增强免疫力'), false)
  assert.equal(next1.includes('今天全网最低价。'), true)
  assert.equal(next1.includes('加我微信'), true)

  const result1 = reviseDraft({
    version,
    nextText: next1,
    currentHits: hits,
    scan: engine.scan,
    ranges: healthPending.replacements,
  })
  assert.equal(result1.ok, true)
  assert.equal(result1.changed, true)
  const v1 = { ...version, ...result1.patch }
  const hits1 = engine.scan(v1.text)
  assert.equal(hits1.length, 2)
  assert.equal(engine.changes(hits1), '原提示句已移除或改写 1 处，仍命中原句 2 处，新增命中句 0 处。')

  const undone = undoDraft({ version: { ...v1, checked: true }, currentHits: hits1, scan: engine.scan })
  assert.equal(undone.ok, true)
  assert.equal(undone.changed, true)
  const vUndo = { ...v1, checked: true, ...undone.patch }
  assert.equal(vUndo.text, original)
  assert.deepEqual(vUndo.undo, [])
  assert.equal(vUndo.checked, false)
  assert.deepEqual(undoDraft({ version: vUndo, currentHits: hits, scan: engine.scan }), {
    ok: false,
    message: null,
  })

  const allPending = createBulkReplaceConfirmation(0, version, hits, '', {})
  assert.ok(allPending)
  assert.equal(allPending.replacements.length, 3)
  assert.equal(allPending.message, '将 3 处建议写入当前平台修订稿，未提供建议的句子保留。继续吗？')
  const allNext = applyBulkReplacements(original, allPending.replacements)
  assert.equal(engine.scan(allNext).length, 0)
  assert.equal(engine.changes([]), '原提示句已移除或改写 3 处，仍命中原句 0 处，新增命中句 0 处。')

  const customEdits = { [issueKey(hits[0])]: '  自定义改写  ' }
  const customPending = createBulkReplaceConfirmation(0, version, hits, '大健康', customEdits)
  assert.equal(customPending.replacements[0].value, '自定义改写')
  assert.equal(createBulkReplaceConfirmation(0, version, [], '', {}), null)

  assert.equal(
    engine.changes(engine.scan('我喜欢这款茶。\n三天见效。')),
    '原提示句已移除或改写 3 处，仍命中原句 0 处，新增命中句 1 处。',
  )

  const unchanged = reviseDraft({ version, nextText: original, currentHits: hits, scan: engine.scan })
  assert.deepEqual(unchanged, { ok: true, changed: false })
})

test('切平台后逐平台修订稿互不影响，返回原平台保留修订，重新审核需确认重建', () => {
  const form = sample(0)
  const engine0 = reviewEngine(form, 0)
  const started = planStart({ form, versions: {}, active: null, context: '' })
  assert.equal(started.error, undefined)
  const commit = started.commit
  assert.deepEqual(Object.keys(commit.versions).map(Number).sort(), [0, 1])
  assert.equal(commit.versions[0].text, engine0.original)
  assert.equal(commit.versions[1].text, engine0.original)
  assert.equal(commit.active, 0)

  const hits0 = engine0.scan(commit.versions[0].text)
  const next0 = applyIssueReplacement(commit.versions[0].text, hits0[0], '只改小红书稿')
  const revised0 = reviseDraft({
    version: commit.versions[0],
    nextText: next0,
    currentHits: hits0,
    scan: engine0.scan,
    ranges: [{ start: hits0[0].start, end: hits0[0].end, value: '只改小红书稿' }],
  })
  assert.equal(revised0.ok, true)
  const versions = {
    ...commit.versions,
    0: { ...commit.versions[0], ...revised0.patch },
  }
  assert.equal(versions[0].text, next0)
  assert.equal(versions[1].text, engine0.original, '切到抖音再返回时原平台稿面互不影响')

  const repeat = planStart({ form, versions, active: 0, context: commit.context })
  assert.equal(repeat.confirmation, undefined)
  assert.equal(repeat.commit.versions[0].text, next0)
  assert.equal(repeat.commit.versions[1].text, engine0.original)

  const selectedOnly = planStart({ form: { ...form, selected: [2] }, versions, active: 0, context: commit.context })
  assert.equal(selectedOnly.confirmation, undefined)
  assert.equal(selectedOnly.commit.active, 2)
  assert.equal(selectedOnly.commit.versions[0].text, next0)
  assert.equal(selectedOnly.commit.versions[2].text, engine0.original)

  const dirtyVersions = { ...versions, 0: { ...versions[0], undo: [engine0.original] } }
  const changedPlan = planStart({
    form: { ...form, body: form.body + '\n这句话保证学会。' },
    versions: dirtyVersions,
    active: 0,
    context: commit.context,
  })
  assert.ok(changedPlan.confirmation)
  assert.equal(changedPlan.confirmation.intent, 'rebuild-drafts')
  assert.equal(
    changedPlan.confirmation.message,
    '文案或审核信息已改变。重新审核将重建各平台的修订稿，是否继续？',
  )
  assert.equal(dirtyVersions[0].text, next0, '生成待确认动作时不得提前重建/改写修订稿')
})

test('导出文本与复检记录下载：BOM、文件名、Blob 类型、URL 延迟释放可注入验证', () => {
  const calls = []
  let pendingRevoke = null
  const env = {
    createBlob(parts, type) {
      calls.push(['blob', [...parts], type])
      return { parts: [...parts], type }
    },
    createObjectURL(blob) {
      calls.push(['createURL', blob])
      return 'blob:review-1'
    },
    revokeObjectURL(url) {
      calls.push(['revoke', url])
    },
    createAnchor() {
      const anchor = {
        href: '',
        download: '',
        click() {
          calls.push(['click', anchor.href, anchor.download])
        },
      }
      return anchor
    },
    schedule(task, delayMs) {
      calls.push(['schedule', delayMs])
      pendingRevoke = task
    },
  }
  assert.equal(reviewFilename('小红书', '当前稿'), '小红书-当前稿.txt')
  assert.equal(reviewFilename('抖音', '复检记录'), '抖音-复检记录.txt')
  assert.equal(DOWNLOAD_REVOKE_DELAY_MS, 2000)

  downloadTextFile(reviewFilename('小红书', '当前稿'), '当前稿文本', env)
  assert.deepEqual(calls[0], ['blob', ['\uFEFF', '当前稿文本'], 'text/plain;charset=utf-8'])
  assert.equal(calls[1][0], 'createURL')
  assert.equal(calls[1][1].parts[0], '\uFEFF')
  assert.deepEqual(calls[2], ['click', 'blob:review-1', '小红书-当前稿.txt'])
  assert.deepEqual(calls[3], ['schedule', 2000])
  assert.equal(calls.some((call) => call[0] === 'revoke'), false, '释放前必须先等待原 2000ms 延迟')
  pendingRevoke()
  assert.deepEqual(calls[4], ['revoke', 'blob:review-1'])

  calls.length = 0
  const engine = reviewEngine(sample(0), 0)
  const report = buildReviewReport(engine, engine.original, engine.scan(engine.original))
  downloadTextFile(reviewFilename(engine.channel, '复检记录'), report, env)
  assert.deepEqual(calls[0], ['blob', ['\uFEFF', report], 'text/plain;charset=utf-8'])
  assert.ok(calls[0][1][1].startsWith('小红书\n\n'))
  assert.deepEqual(calls[2], ['click', 'blob:review-1', '小红书-复检记录.txt'])
})
