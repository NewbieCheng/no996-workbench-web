import test from 'node:test'
import assert from 'node:assert/strict'
import { studioBatchNormalize, studioBatchTopoOrder, studioBatchPromptReferences } from '../../../shared/studio-batch.ts'
import { buildStudioBatchTemplate, STUDIO_BATCH_TEMPLATES } from '../../../shared/studio-batch-templates.ts'

const titleRow = (rowId, overrides = {}) => ({
  rowId,
  actionId: 'titles:generate',
  input: { topic: '通勤杯清洁', audience: '上班族', count: '3' },
  ...overrides,
})

const material = (rel, content, hash = 'a'.repeat(64)) => ({
  kind: 'materials', id: `knowledge:${rel}`, label: rel.split('/').at(-1), content, contentHash: hash, sourceRel: rel,
})

test('batch normalizes mixed text/review actions with a DAG and keeps Skill/preset pins from the catalog', () => {
  const result = studioBatchNormalize([
    {
      rowId: 'outline', actionId: 'xiaohongshu:outline', dependsOn: ['angles'],
      input: { topic: '通勤杯清洁', imageCount: '3' },
      references: [{ kind: 'product', id: 'p1', label: '合成通勤杯', version: 'v2' }],
      instruction: '首屏要能看出拆洗步骤', target: { pageId: 'xiaohongshu', projectId: 'proj-1', deliverableRef: 'outline-1' },
    },
    {
      rowId: 'angles', actionId: 'xiaohongshu:angles', input: { topic: '通勤杯清洁' },
    },
    {
      rowId: 'copy', actionId: 'copy:generate', dependsOn: [],
      input: { topic: '通勤杯清洁', sellingPoints: '杯盖可拆', goalLabel: '克制可信' },
    },
  ])
  assert.equal(result.valid, true, JSON.stringify(result.issues))
  assert.equal(result.issues.length, 0)
  assert.equal(result.rows.length, 3)
  const byId = new Map(result.normalized.map((row) => [row.rowId, row]))
  assert.equal(byId.get('angles').input.topic, '通勤杯清洁')
  assert.equal(byId.get('outline').instruction, '首屏要能看出拆洗步骤')
  assert.deepEqual(byId.get('outline').dependsOn, ['angles'])
  assert.equal(byId.get('outline').target.pageId, 'xiaohongshu')
  assert.equal(byId.get('outline').target.projectId, 'proj-1')
  assert.equal(result.rows[0].resolvedPresetId, 'no996-text')
  assert.equal(result.rows[0].skill.name, 'no996-studio-xiaohongshu-outline')
  assert.equal(result.rows[0].skill.version, '1.0.0')
  assert.deepEqual(studioBatchTopoOrder(result.normalized), ['angles', 'outline', 'copy'])
  // Local validation cannot create sessions, add Team flags or overwrite caller input.
  assert.equal(Object.hasOwn(result.rows[0], 'presetId'), false)
  assert.equal(byId.get('outline').input.presetId, undefined)
})

test('batch accepts only verified source references for material actions and rejects unverified/foreign kinds', () => {
  const source = '07-内容资产/杯盖说明.md'
  const content = '杯盖可以拆下来，密封圈需要单独冲洗。'
  const ok = studioBatchNormalize([{
    rowId: 'organize', actionId: 'extension:generate',
    input: { selectedMaterials: '- 杯盖说明（ID：demo，版本：v1）：杯盖可拆' },
    references: [material(source, content)],
  }])
  assert.equal(ok.valid, true, JSON.stringify(ok.issues))
  assert.deepEqual(studioBatchPromptReferences(ok.normalized[0].references)[0], {
    kind: 'materials', id: `knowledge:${source}`, label: '杯盖说明.md',
    contentHash: 'a'.repeat(64), sourceRel: source, content, truncated: false, originalLength: content.length,
  })

  const cases = [
    [{ ...material(source, content), contentHash: 'not-a-hash' }, 'REFERENCE_UNVERIFIED'],
    [{ ...material(source, content), id: 'knowledge:other.md' }, 'REFERENCE_UNVERIFIED'],
    [{ kind: 'materials', id: 'm1', label: '未核验素材' }, 'REFERENCE_UNVERIFIED'],
    [{ kind: 'product', id: 'p1', label: '通勤杯' }, 'REFERENCE_KIND'],
    [{ ...material(source, content), extra: true }, 'REFERENCE_INVALID'],
  ]
  for (const [reference, code] of cases) {
    const bad = studioBatchNormalize([{
      rowId: 'organize', actionId: 'extension:generate',
      input: { selectedMaterials: '- 杯盖说明' }, references: [reference],
    }])
    assert.equal(bad.valid, false)
    assert.ok(bad.issues.some((issue) => issue.code === code), JSON.stringify(bad.issues))
  }
  const tooMany = studioBatchNormalize([titleRow('r1', { references: Array.from({ length: 7 }, (_, i) => ({ kind: 'product', id: `p${i}`, label: `产品${i}` })) })])
  assert.ok(tooMany.issues.some((issue) => issue.code === 'REFERENCE_TOO_MANY'))
})

test('batch rejects malformed rows, non-AI/blocked actions and caller-injected routing fields', () => {
  assert.equal(studioBatchNormalize([]).issues[0].code, 'BATCH_EMPTY')
  assert.equal(studioBatchNormalize(Array.from({ length: 9 }, (_, i) => titleRow(`r${i}`))).issues[0].code, 'BATCH_TOO_LARGE')
  const badRows = [
    [titleRow('r1', { presetId: 'no996-image' }), 'ROW_INVALID'],
    [titleRow('r1', { skillName: 'other' }), 'ROW_INVALID'],
    [titleRow('r1', { methodId: 'titles' }), 'ROW_INVALID'],
    [titleRow('r1', { actionId: 'copy:save' }), 'ACTION_NOT_AI'],
    [titleRow('r1', { actionId: 'titles:handoff' }), 'ACTION_NOT_AI'],
    [titleRow('r1', { actionId: 'product-images:generate' }), 'ACTION_BLOCKED'],
    [titleRow('r1', { actionId: 'titles:unknown' }), 'ACTION_UNKNOWN'],
    [titleRow('r1', { input: { topic: '通勤杯', audience: '上班族', count: '3', presetId: 'no996-image' } }), 'INPUT_INVALID'],
    [titleRow('r1', { input: { topic: '通勤杯', audience: '上班族' } }), 'INPUT_INVALID'],
    [titleRow('bad row id!'), 'ROW_ID_INVALID'],
    [titleRow('r1', { target: { pageId: 'copy' } }), 'TARGET_INVALID'],
    [titleRow('r1', { instruction: 'x'.repeat(2001) }), 'INSTRUCTION_INVALID'],
  ]
  for (const [row, code] of badRows) {
    const checked = studioBatchNormalize([row])
    assert.equal(checked.valid, false, code)
    assert.ok(checked.issues.some((issue) => issue.code === code), `${code}: ${JSON.stringify(checked.issues)}`)
  }
  assert.ok(studioBatchNormalize([titleRow('r1'), titleRow('r1')]).issues.some((issue) => issue.code === 'ROW_ID_DUPLICATE'))
})

test('batch dependencies reject unknown, self and cyclic references without affecting unrelated rows', () => {
  const a = studioBatchNormalize([titleRow('a', { dependsOn: ['b'] }), titleRow('b', { dependsOn: ['a'] })])
  assert.equal(a.valid, false)
  assert.ok(a.issues.some((issue) => issue.code === 'DEPENDENCY_CYCLE'))
  assert.ok(a.issues.filter((issue) => issue.code === 'DEPENDENCY_CYCLE').length >= 2)
  const unknown = studioBatchNormalize([titleRow('a', { dependsOn: ['missing'] })])
  assert.ok(unknown.issues.some((issue) => issue.code === 'DEPENDENCY_UNKNOWN'))
  const self = studioBatchNormalize([titleRow('a', { dependsOn: ['a'] })])
  assert.ok(self.issues.some((issue) => issue.code === 'DEPENDENCY_SELF'))
})

test('quick/parallel/delivery built-ins expand to ordinary validated batch rows with no private dispatcher', () => {
  assert.deepEqual(STUDIO_BATCH_TEMPLATES.map((item) => [item.id, item.rowCount]), [['quick', 1], ['parallel', 2], ['delivery', 4]])
  const brief = { topic: '雨天通勤杯收纳', draftText: '雨天把杯子放进外层干区，伞和水杯分开放。', criteria: '表达清楚，不夸大功效。' }
  for (const template of STUDIO_BATCH_TEMPLATES) {
    const rows = buildStudioBatchTemplate(template.id, brief)
    assert.equal(rows.length, template.rowCount)
    assert.equal(rows.length, template.rowCount)
    assert.ok(rows.every((row) => !/instruction|presetId/.test(Object.keys(row).join(','))))
    const normalized = studioBatchNormalize(rows)
    assert.equal(normalized.valid, true, `${template.id}: ${JSON.stringify(normalized.issues)}`)
    if (template.id === 'delivery') {
      assert.deepEqual(normalized.rows.map((row) => row.resolvedPresetId), ['no996-text', 'no996-text', 'no996-text', 'no996-review'])
      assert.deepEqual(studioBatchTopoOrder(normalized.normalized), ['planner', 'text', 'image', 'review'])
    }
  }
  const missingDraft = studioBatchNormalize(buildStudioBatchTemplate('delivery', { topic: '雨天通勤杯收纳' }))
  assert.equal(missingDraft.valid, false)
  assert.ok(missingDraft.issues.some((issue) => issue.code === 'INPUT_INVALID' && issue.rowId === 'review'))
  assert.throws(() => buildStudioBatchTemplate('other'), /UNKNOWN_BATCH_TEMPLATE/)
})
