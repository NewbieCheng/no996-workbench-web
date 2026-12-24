import assert from 'node:assert/strict'
import test from 'node:test'
import { buildNativeTeam } from '../../../plugins/workbench-brand/src/client/stage3/nativeTeam.ts'
import { visibleSeats } from '../../../plugins/workbench-brand/src/client/stage3/island/runtime.ts'

const members = ['a', 'b'].map(id => ({ id, label: '同名', agentPreset: 'no996-text', mode: 'continuable' }))
const tasks = [
  { id: 't1', ownerId: 'a', status: 'in_progress', subject: '标题' },
  { id: 't2', ownerId: 'b', status: 'pending', subject: '正文', blockedBy: ['t1'] },
  { id: 't3', ownerName: '同名', status: 'in_progress', subject: '未分派' },
]

test('same-preset, same-label members retain distinct identities, work and dependencies', () => {
  for (const catalog of [members, [...members].reverse()]) {
    const { template, boundMembers } = buildNativeTeam('root', catalog, tasks)
    assert.equal(boundMembers.lead.id, 'root')
    assert.equal(template.roles.length, 3)
    const [a, b] = members.map(({ id }) => template.roles.find(role => boundMembers[role.id].id === id))
    assert.equal(a.id, 'member-a')
    assert.match(a.duty, /标题/)
    assert.match(b.duty, /正文/)
    assert.deepEqual(a.handoffTo, [b.id])
    assert.doesNotMatch(JSON.stringify(template), /未分派/)
  }
})

test('no root, ambiguous IDs and root echoes never become children', () => {
  assert.equal(buildNativeTeam('root', [], [], 'standard').template.roles[0].name, '主会话')
  assert.equal(buildNativeTeam('root', [], [], 'no996-team-lead').template.roles[0].name, '团队主管')
  assert.deepEqual(buildNativeTeam('', members, tasks).template.roles, [])
  const team = buildNativeTeam('root', [...members, members[1], { id: 'root' }, { id: '' }])
  assert.deepEqual(Object.keys(team.boundMembers), ['lead', 'member-a'])
})

test('island draws only active members from the same root and survives catalog overflow', () => {
  const catalog = Array.from({ length: 10 }, (_, n) => ({ id: `c${n}` }))
  const work = [{ id: 'task', status: 'in_progress', ownerId: 'c9' }]
  const { template, bindings } = buildNativeTeam('root', catalog, work)
  assert.equal(template.roles.length, 11)
  assert.equal(bindings.length, 7)
  const seats = rootSessionId => visibleSeats({
    rootSessionId, adopted: true, isPreview: false, roles: template.roles, templateId: template.id,
    tasks: work, members: catalog, bindings, snapshot: { status: 'ready', rootSessionId, templateId: template.id },
  }).seats
  assert.deepEqual(seats('root').map(seat => seat.memberId), ['c9'])
  assert.deepEqual(seats('other'), [])
})
