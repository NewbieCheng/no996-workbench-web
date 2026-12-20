// Step-06 rework: pure visibility rules + real voxel instance filtering.
// Node-only; no three/React/TSX imports beyond the pure helpers, plus the
// Characters class which only builds three.js InstancedMesh matrices.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const islandDir = join(root, 'plugins/workbench-brand/src/client/stage3/island')
const runtime = await import(pathToFileURL(join(islandDir, 'runtime.ts')).href)
const { Characters } = await import(pathToFileURL(join(islandDir, 'characters.ts')).href)

const ROOT_ID = 'root-1'
const TEMPLATE_4 = 't4'
const TEMPLATE_7 = 't7'

const roles4 = [
  { id: 'lead', name: '总指挥', workstation: 0, lead: true, presetId: 'p-lead' },
  { id: 'planner', name: '策划', workstation: 1, presetId: 'p-planner' },
  { id: 'writer', name: '文案', workstation: 2, presetId: 'p-writer' },
  { id: 'reviewer', name: '审核', workstation: 3, reviewer: true, presetId: 'p-reviewer' },
]

const roles7 = [
  { id: 'commander', name: '总指挥', workstation: 0, lead: true, presetId: 'p-commander' },
  { id: 'content', name: '内容主管', workstation: 1, presetId: 'p-content' },
  { id: 'design', name: '设计主管', workstation: 2, presetId: 'p-design' },
  { id: 'copy', name: '文案岗', workstation: 3, presetId: 'p-copy' },
  { id: 'detail', name: '详情页岗', workstation: 4, presetId: 'p-detail' },
  { id: 'visual', name: '主视觉岗', workstation: 5, presetId: 'p-visual' },
  { id: 'review', name: '独立审核岗', workstation: 6, reviewer: true, presetId: 'p-review' },
]

function member(id, label) {
  return { id, label, name: label, mode: 'continuable' }
}

function binding(roleId, memberId, templateId = TEMPLATE_4, extra = {}) {
  return { roleId, memberId, templateId, rootSessionId: ROOT_ID, verified: true, ...extra }
}

function snapshot(templateId = TEMPLATE_4, extra = {}) {
  return { status: 'ready', rootSessionId: ROOT_ID, templateId, ...extra }
}

function base4(overrides = {}) {
  return {
    templateId: TEMPLATE_4,
    roles: roles4,
    adopted: true,
    rootSessionId: ROOT_ID,
    snapshot: snapshot(TEMPLATE_4),
    members: [member('child-reviewer', '小审'), member('child-idle', '空闲甲'), member('child-done', '完结乙')],
    bindings: [
      binding('lead', ROOT_ID),
      binding('planner', 'child-idle'),
      binding('writer', 'child-done'),
      binding('reviewer', 'child-reviewer'),
    ],
    tasks: [
      { id: 'task-root', status: 'in_progress', ownerId: ROOT_ID, ownerName: '总指挥' },
      { id: 'task-review-1', status: 'in_progress', ownerId: 'child-reviewer', ownerName: '小审' },
      { id: 'task-done', status: 'completed', ownerId: 'child-done', ownerName: '完结乙' },
    ],
    ...overrides,
  }
}

describe('visibleSeats: fail-closed default and snapshot states', () => {
  test('default / empty input shows nobody', () => {
    for (const input of [undefined, null, {}, { adopted: false }, { isPreview: true }]) {
      const result = runtime.visibleSeats(input)
      assert.deepEqual(result.seats, [])
      assert.deepEqual(result.seatIndexes, [])
      assert.equal(result.state === 'preview' || result.state === 'unconfigured', true)
    }
  })

  test('preview, missing work snapshot, loading, error, unbound, disabled and stale never guess workers', () => {
    const withBorrowedData = {
      ...base4(),
      roles: roles4,
    }
    const cases = [
      [{ ...withBorrowedData, adopted: false }, 'preview', 'not-adopted'],
      [{ ...withBorrowedData, isPreview: true, snapshot: snapshot(TEMPLATE_4) }, 'preview', 'not-adopted'],
      [{ ...withBorrowedData, snapshot: null }, 'unconfigured', 'work-state-missing'],
      [{ ...withBorrowedData, snapshot: { ...snapshot(TEMPLATE_4), status: 'loading' } }, 'loading', 'work-state-loading'],
      [{ ...withBorrowedData, snapshot: { ...snapshot(TEMPLATE_4), status: 'error', error: 'boom' } }, 'error', 'work-state-error'],
      [{ ...withBorrowedData, snapshot: { ...snapshot(TEMPLATE_4), status: 'unbound' } }, 'unbound', 'work-state-unbound'],
      [{ ...withBorrowedData, snapshot: { ...snapshot(TEMPLATE_4), status: 'disabled' } }, 'disabled', 'work-state-disabled'],
      [{ ...withBorrowedData, snapshot: { ...snapshot(TEMPLATE_4), status: 'stale' } }, 'stale', 'work-state-stale'],
      [{ ...withBorrowedData, rootSessionId: '' }, 'unbound', 'work-state-unbound'],
      [{ ...withBorrowedData, snapshot: snapshot(TEMPLATE_4, { rootSessionId: 'root-old' }) }, 'stale', 'work-state-stale'],
      [{ ...withBorrowedData, snapshot: snapshot(TEMPLATE_4, { templateId: 'other' }) }, 'stale', 'work-state-stale'],
      [{ ...withBorrowedData, snapshot: snapshot(TEMPLATE_4, { requestSeq: 1, latestRequestSeq: 2 }) }, 'stale', 'work-state-stale'],
      [{ ...withBorrowedData, snapshot: snapshot(TEMPLATE_4, { stale: true }) }, 'stale', 'work-state-stale'],
      [{ ...withBorrowedData, snapshot: snapshot(TEMPLATE_4, { spaceId: 'space-b' }), spaceId: 'space-a' }, 'stale', 'work-state-stale'],
    ]
    for (const [input, expectedState, expectedHidden] of cases) {
      const result = runtime.visibleSeats(input)
      assert.equal(result.state, expectedState)
      assert.deepEqual(result.seats, [], `no seats for ${expectedState}`)
      assert.deepEqual(result.seatIndexes, [])
      assert.ok(result.hidden.length >= 1)
      assert.ok(result.hidden.some((entry) => entry.reason === expectedHidden), `reason ${expectedHidden}`)
    }
  })
})

describe('visibleSeats: minimal real-work lifecycle (0 -> 2 -> 2 -> 1 -> switch -> switch back)', () => {
  test('empty -> seats 0/3 working -> same member extra task -> 3 completes -> switch 7 roles -> switch back', () => {
    const empty = runtime.visibleSeats(base4({ bindings: [], tasks: [] }))
    assert.equal(empty.state, 'empty')
    assert.deepEqual(empty.seatIndexes, [])
    assert.ok(empty.hidden.every((entry) => entry.reason === 'no-binding'))

    const working = runtime.visibleSeats(base4())
    assert.equal(working.state, 'visible')
    assert.deepEqual(working.seatIndexes, [0, 3])
    assert.deepEqual(working.seats.map((seat) => [seat.seatIndex, seat.seatId, seat.roleId, seat.memberId]), [
      [0, 'terrace', 'lead', ROOT_ID],
      [3, 'specialist-2', 'reviewer', 'child-reviewer'],
    ])
    assert.deepEqual(working.seats[0].taskIds, ['task-root'])
    assert.deepEqual(working.seats[1].taskIds, ['task-review-1'])
    assert.equal(working.state === 'visible' && working.seatIndexByMemberId['child-reviewer'] === 3, true)
    assert.ok(working.hidden.some((entry) => entry.roleId === 'planner' && entry.reason === 'no-work'))
    assert.ok(working.hidden.some((entry) => entry.roleId === 'writer' && entry.reason === 'no-work'))
    assert.deepEqual(working.ignoredTasks, [{ taskId: 'task-done', reason: 'inactive' }])

    const extraTask = runtime.visibleSeats(base4({
      tasks: [...base4().tasks, { id: 'task-review-2', status: 'pending', ownerId: 'child-reviewer', ownerName: '随便叫什么都行' }],
    }))
    assert.equal(extraTask.state, 'visible')
    assert.deepEqual(extraTask.seatIndexes, [0, 3])
    assert.equal(extraTask.seats.length, 2, 'same member with two tasks still one seat')
    assert.deepEqual(extraTask.seats[1].taskIds, ['task-review-1', 'task-review-2'])

    const completedSeat3 = runtime.visibleSeats(base4({
      tasks: [
        { id: 'task-root', status: 'in_progress', ownerId: ROOT_ID },
        { id: 'task-review-1', status: 'completed', ownerId: 'child-reviewer' },
        { id: 'task-review-2', status: 'deleted', ownerId: 'child-reviewer' },
        { id: 'task-done', status: 'completed', ownerId: 'child-done' },
      ],
    }))
    assert.deepEqual(completedSeat3.seatIndexes, [0])
    assert.equal(completedSeat3.seats.length, 1)
    assert.ok(completedSeat3.hidden.some((entry) => entry.roleId === 'reviewer' && entry.reason === 'no-work'))

    const switched7 = runtime.visibleSeats({
      templateId: TEMPLATE_7,
      roles: roles7,
      adopted: true,
      rootSessionId: ROOT_ID,
      snapshot: snapshot(TEMPLATE_7),
      members: [member('child-copy', '小文'), member('child-review', '小审')],
      bindings: [
        binding('commander', ROOT_ID, TEMPLATE_7),
        binding('copy', 'child-copy', TEMPLATE_7),
        binding('review', 'child-review', TEMPLATE_7),
      ],
      tasks: [
        { id: 'new-root', status: 'in_progress', ownerId: ROOT_ID, rootSessionId: ROOT_ID },
        { id: 'new-copy', status: 'in_progress', ownerId: 'child-copy', rootSessionId: ROOT_ID },
        { id: 'new-review', status: 'completed', ownerId: 'child-review', rootSessionId: ROOT_ID },
      ],
    })
    assert.equal(switched7.state, 'visible')
    assert.deepEqual(switched7.seatIndexes, [0, 3])

    // Late packet from the previous template is rejected for the current one.
    const lateOldPacket = runtime.visibleSeats({
      templateId: TEMPLATE_7,
      roles: roles7,
      adopted: true,
      rootSessionId: ROOT_ID,
      snapshot: snapshot(TEMPLATE_4),
      bindings: [binding('review', 'child-reviewer', TEMPLATE_4)],
      tasks: base4().tasks,
      members: base4().members,
    })
    assert.equal(lateOldPacket.state, 'stale')
    assert.deepEqual(lateOldPacket.seatIndexes, [])

    // Switching back renders according to the old dataset (sparse seats preserved).
    const back = runtime.visibleSeats(base4())
    assert.deepEqual(back.seatIndexes, [0, 3])
  })

  test('switching the bound root clears old people and rejects old-root tasks/snapshots', () => {
    const nextRoot = 'root-2'
    const switched = runtime.visibleSeats({
      ...base4(),
      rootSessionId: nextRoot,
      snapshot: snapshot(TEMPLATE_4, { rootSessionId: nextRoot }),
      bindings: base4().bindings.map((b) => b.roleId === 'lead'
        ? { ...b, rootSessionId: nextRoot, memberId: nextRoot }
        : { ...b, rootSessionId: nextRoot }),
      tasks: [{ id: 'root2-task', status: 'in_progress', ownerId: nextRoot }],
    })
    // Bindings for child members stayed in the old root, so only the new root lead is bound here.
    assert.deepEqual(switched.seatIndexes, [0])
    assert.equal(switched.seats[0].memberId, nextRoot)

    const withOldBindings = runtime.visibleSeats({
      ...base4(),
      rootSessionId: nextRoot,
      snapshot: snapshot(TEMPLATE_4, { rootSessionId: nextRoot }),
      bindings: [
        ...base4().bindings.map((b) => ({ ...b, rootSessionId: nextRoot })).filter((b) => b.roleId !== 'lead'),
        { roleId: 'lead', memberId: nextRoot, templateId: TEMPLATE_4, rootSessionId: nextRoot, verified: true },
      ],
      tasks: [
        { id: 'old-root-task', status: 'in_progress', ownerId: 'child-reviewer', rootSessionId: ROOT_ID },
        { id: 'new-root-task', status: 'in_progress', ownerId: nextRoot, rootSessionId: nextRoot },
      ],
    })
    assert.deepEqual(withOldBindings.seatIndexes, [0])
    assert.ok(withOldBindings.ignoredTasks.some((task) => task.taskId === 'old-root-task' && task.reason === 'other-root'))

    const staleSnapshot = runtime.visibleSeats({
      ...base4(),
      rootSessionId: nextRoot,
      snapshot: snapshot(TEMPLATE_4),
    })
    assert.equal(staleSnapshot.state, 'stale')
    assert.deepEqual(staleSnapshot.seatIndexes, [])
  })
})

describe('visibleSeats: identity, work statuses and sparse seats', () => {
  test('main session (lead) requires actual main-session work, never the position', () => {
    const noRootWork = runtime.visibleSeats(base4({
      tasks: [{ id: 'task-review-1', status: 'in_progress', ownerId: 'child-reviewer' }],
    }))
    assert.deepEqual(noRootWork.seatIndexes, [3], 'lead is not drawn just because it is the commander')

    const mainRunning = runtime.visibleSeats(base4({
      tasks: [],
      activity: { mainSessionRunning: true },
    }))
    assert.deepEqual(mainRunning.seatIndexes, [0])
    assert.deepEqual(mainRunning.seats[0].workReasons, ['session-running:root'])

    const runningRoot = runtime.visibleSeats(base4({
      tasks: [],
      activity: { runningSessionIds: [ROOT_ID] },
    }))
    assert.deepEqual(runningRoot.seatIndexes, [0])

    const childRunning = runtime.visibleSeats(base4({
      tasks: [],
      activity: { runningSessionIds: ['child-idle'] },
    }))
    assert.deepEqual(childRunning.seatIndexes, [1])
    assert.deepEqual(childRunning.seats[0].workReasons, ['session-running'])

    const leadBoundToChild = runtime.visibleSeats(base4({
      bindings: base4().bindings.map((b) => b.roleId === 'lead' ? { ...b, memberId: 'child-reviewer' } : b),
    }))
    assert.equal(leadBoundToChild.seatIndexes.includes(0), false)
    assert.deepEqual(leadBoundToChild.seatIndexes, [3], 'reviewer seat remains valid; only the invalid lead binding is hidden')
    assert.ok(leadBoundToChild.hidden.some((entry) => entry.roleId === 'lead' && entry.reason === 'lead-not-root'))
  })

  test('names/ownerName/presets/array order never identify a member', () => {
    const namedOnly = runtime.visibleSeats(base4({
      tasks: [{ id: 'fake', status: 'in_progress', ownerId: 'not-a-member', ownerName: '小审' }],
    }))
    assert.deepEqual(namedOnly.seatIndexes, [])
    assert.ok(namedOnly.hidden.some((entry) => entry.roleId === 'reviewer' && entry.reason === 'no-work'))

    const wrongNames = runtime.visibleSeats(base4({
      tasks: [{ id: 'task-root', status: 'in_progress', ownerId: ROOT_ID, ownerName: '完全不同的名字' }],
    }))
    assert.deepEqual(wrongNames.seatIndexes, [0])

    const reversedBindings = runtime.visibleSeats(base4({ bindings: [...base4().bindings].reverse() }))
    const reversedTasks = runtime.visibleSeats(base4({ tasks: [...base4().tasks].reverse() }))
    assert.deepEqual(reversedBindings.seatIndexes, [0, 3])
    assert.deepEqual(reversedTasks.seatIndexes, [0, 3])
    assert.deepEqual(reversedBindings.seats.map((s) => s.memberId), base4() && runtime.visibleSeats(base4()).seats.map((s) => s.memberId))
  })

  test('active statuses include assigned pending, review/approval waits and open rework; samples and closed tasks do not count', () => {
    const active = [
      { id: 'a', status: 'in_progress', ownerId: 'child-reviewer' },
      { id: 'b', status: 'pending', ownerId: 'child-reviewer' },
      { id: 'c', status: 'awaiting_review', ownerId: 'child-reviewer' },
      { id: 'd', status: 'awaiting_approval', ownerId: 'child-reviewer' },
      { id: 'e', status: 'completed', ownerId: 'child-reviewer', openRework: true },
      { id: 'f', status: 'completed', ownerId: 'child-reviewer', awaitingApproval: true },
    ]
    const visible = runtime.visibleSeats(base4({ tasks: active }))
    assert.deepEqual(visible.seatIndexes, [3])
    assert.deepEqual(visible.seats[0].taskIds, ['a', 'b', 'c', 'd', 'e', 'f'])

    const nonWork = [
      { id: 'unowned', status: 'pending', ownerId: null, ownerName: '小审' },
      { id: 'completed', status: 'completed', ownerId: 'child-reviewer' },
      { id: 'deleted', status: 'deleted', ownerId: 'child-reviewer' },
      { id: 'cancelled', status: 'cancelled', ownerId: 'child-reviewer' },
      { id: 'unknown', status: 'some_new_state', ownerId: 'child-reviewer' },
      { id: 'sample-1', status: 'in_progress', ownerId: 'child-reviewer', sample: true },
      { id: 'sample-2', status: 'in_progress', ownerId: 'child-reviewer', example: true },
      { id: 'sample-3', status: 'in_progress', ownerId: 'child-reviewer', source: 'sample' },
      { id: 'other-template', status: 'in_progress', ownerId: 'child-reviewer', templateId: 'other' },
    ]
    const hidden = runtime.visibleSeats(base4({ tasks: nonWork }))
    assert.deepEqual(hidden.seatIndexes, [])
    assert.ok(hidden.hidden.some((entry) => entry.roleId === 'reviewer' && entry.reason === 'no-work'))
    const ignored = Object.fromEntries(hidden.ignoredTasks.map((t) => [t.taskId, t.reason]))
    assert.equal(ignored.unowned, 'unowned')
    assert.equal(ignored.completed, 'inactive')
    assert.equal(ignored.deleted, 'inactive')
    assert.equal(ignored['sample-1'], 'sample')
    assert.equal(ignored['sample-3'], 'sample')
    assert.equal(ignored['other-template'], 'other-template')
  })

  test('open rework activity can mark the bound owner as working', () => {
    const result = runtime.visibleSeats(base4({
      tasks: [],
      activity: { openRework: [{ taskId: 'task-rework', ownerId: 'child-reviewer', rootSessionId: ROOT_ID, templateId: TEMPLATE_4 }] },
    }))
    assert.deepEqual(result.seatIndexes, [3])
    assert.deepEqual(result.seats[0].taskIds, ['task-rework'])
    assert.ok(result.seats[0].workReasons.includes('rework:task-rework'))

    const otherRoot = runtime.visibleSeats(base4({
      tasks: [],
      activity: { openRework: [{ taskId: 'x', ownerId: 'child-reviewer', rootSessionId: 'root-old' }] },
    }))
    assert.deepEqual(otherRoot.seatIndexes, [])
  })

  test('sparse seat indexes stay exact for 7 roles and never use slice/fill', () => {
    const sparse = runtime.visibleSeats({
      templateId: TEMPLATE_7,
      roles: roles7,
      adopted: true,
      rootSessionId: ROOT_ID,
      snapshot: snapshot(TEMPLATE_7),
      members: [member('c-review', '小审'), member('c-copy', '小文')],
      bindings: [
        binding('review', 'c-review', TEMPLATE_7),
        binding('copy', 'c-copy', TEMPLATE_7),
        binding('commander', ROOT_ID, TEMPLATE_7),
      ],
      tasks: [
        { id: 'tr', status: 'in_progress', ownerId: 'c-review' },
        { id: 'tc', status: 'in_progress', ownerId: 'c-copy' },
      ],
    })
    assert.deepEqual(sparse.seatIndexes, [3, 6])
    assert.deepEqual(sparse.seats.map((seat) => seat.seatId), ['specialist-2', 'court'])
    assert.deepEqual(sparse.seats.map((seat) => seat.seatLabel), ['专家位二', '球场'])
  })
})

describe('visibleSeats: binding integrity and ambiguity fail closed', () => {
  test('unverified, wrong-scope, missing-member and raw binding records are rejected', () => {
    const variants = [
      { verified: false, reason: 'unverified-binding' },
      { verified: undefined, reason: 'unverified-binding' },
      { verified: true, templateId: 'other', reason: 'template-mismatch' },
      { verified: true, rootSessionId: 'other-root', reason: 'root-mismatch' },
      { verified: true, memberId: 'ghost-member', reason: 'member-not-in-root' },
      { verified: true, memberId: ROOT_ID, roleId: 'reviewer', reason: 'member-is-root' },
      { verified: true, workstation: 4, reason: 'workstation-mismatch' },
    ]
    for (const variant of variants) {
      const bindings = base4().bindings.map((b) => b.roleId === 'reviewer' ? { ...b, ...variant } : b)
      const result = runtime.visibleSeats(base4({ bindings }))
      assert.equal(result.seatIndexes.includes(3), false, `reviewer hidden for ${variant.reason}`)
      assert.ok(result.hidden.some((entry) => entry.roleId === 'reviewer' && entry.reason === variant.reason), `expected ${variant.reason}`)
    }
    const unverifiedStatus = runtime.visibleSeats(base4({
      bindings: base4().bindings.map((b) => b.roleId === 'reviewer' ? { ...b, status: 'unbound', verified: true } : b),
    }))
    assert.equal(unverifiedStatus.seatIndexes.includes(3), false)
  })

  test('resolved routing role shape (status bound) is accepted; unresolved statuses are rejected', () => {
    const resolved = base4().bindings.map((b) => ({
      roleId: b.roleId,
      memberId: b.memberId,
      templateId: b.templateId,
      rootSessionId: b.rootSessionId,
      status: 'bound',
      workstation: roles4.find((r) => r.id === b.roleId).workstation,
    }))
    const ok = runtime.visibleSeats(base4({ bindings: resolved }))
    assert.deepEqual(ok.seatIndexes, [0, 3])

    for (const status of ['unbound', 'ambiguous', 'conflict', 'stale', 'disabled', 'missing-member', 'invalid']) {
      const rejected = runtime.visibleSeats(base4({
        bindings: resolved.map((b) => b.roleId === 'reviewer' ? { ...b, status } : b),
      }))
      assert.equal(rejected.seatIndexes.includes(3), false, `status ${status} must not show`)
    }
  })

  test('duplicate member across roles, conflicting role bindings, and seat conflicts hide instead of guessing', () => {
    const duplicateMember = runtime.visibleSeats(base4({
      members: [member('child-reviewer', '小审'), member('child-idle', '空闲甲'), member('child-done', '完结乙'), member('shared', '同名')],
      bindings: [
        ...base4().bindings.filter((b) => b.roleId !== 'planner' && b.roleId !== 'reviewer'),
        binding('planner', 'shared'),
        binding('reviewer', 'shared'),
      ],
      tasks: [
        { id: 'root-task', status: 'in_progress', ownerId: ROOT_ID },
        { id: 't1', status: 'in_progress', ownerId: 'shared' },
      ],
    }))
    assert.deepEqual(duplicateMember.seatIndexes, [0])
    assert.ok(duplicateMember.hidden.some((entry) => entry.roleId === 'planner' && entry.reason === 'duplicate-member'))
    assert.ok(duplicateMember.hidden.some((entry) => entry.roleId === 'reviewer' && entry.reason === 'duplicate-member'))

    const duplicateRoleBinding = runtime.visibleSeats(base4({
      members: [...base4().members, member('second-reviewer', '小审二')],
      bindings: [
        ...base4().bindings.filter((b) => b.roleId !== 'reviewer'),
        binding('reviewer', 'child-reviewer'),
        binding('reviewer', 'second-reviewer'),
      ],
      tasks: [
        { id: 't1', status: 'in_progress', ownerId: 'child-reviewer' },
        { id: 't2', status: 'in_progress', ownerId: 'second-reviewer' },
      ],
    }))
    assert.equal(duplicateRoleBinding.seatIndexes.includes(3), false)
    assert.ok(duplicateRoleBinding.hidden.some((entry) => entry.roleId === 'reviewer' && entry.reason === 'duplicate-binding'))

    const sameBindingTwice = runtime.visibleSeats(base4({
      bindings: [...base4().bindings, binding('reviewer', 'child-reviewer')],
    }))
    assert.deepEqual(sameBindingTwice.seatIndexes, [0, 3], 'identical duplicate binding entries are idempotent')

    const seatConflictRoles = [
      ...roles4,
      { id: 'reviewer-two', name: '审核二', workstation: 3, presetId: 'p-reviewer2' },
    ]
    const seatConflict = runtime.visibleSeats(base4({
      roles: seatConflictRoles,
      members: [...base4().members, member('child-reviewer-two', '小审二')],
      bindings: [
        ...base4().bindings,
        binding('reviewer-two', 'child-reviewer-two'),
      ],
      tasks: [
        ...base4().tasks,
        { id: 't-2', status: 'in_progress', ownerId: 'child-reviewer-two' },
      ],
    }))
    assert.equal(seatConflict.seatIndexes.includes(3), false)
    assert.ok(seatConflict.hidden.some((entry) => entry.roleId === 'reviewer' && entry.reason === 'seat-conflict'))
    assert.ok(seatConflict.hidden.some((entry) => entry.roleId === 'reviewer-two' && entry.reason === 'seat-conflict'))
  })

  test('invalid workstations and extra bindings go to hidden instead of shifting seats', () => {
    const roles = [
      ...roles4,
      { id: 'bad-seat', name: '坏工位', workstation: 9, presetId: 'p-bad' },
      { id: 'fraction-seat', name: '小数工位', workstation: 1.5, presetId: 'p-frac' },
    ]
    const result = runtime.visibleSeats(base4({
      roles,
      bindings: [
        ...base4().bindings,
        binding('bad-seat', 'child-idle'),
        binding('not-a-role', 'child-done'),
      ],
    }))
    assert.deepEqual(result.seatIndexes, [0, 3])
    assert.ok(result.hidden.some((entry) => entry.roleId === 'bad-seat' && entry.reason === 'invalid-workstation'))
    assert.ok(result.hidden.some((entry) => entry.roleId === 'fraction-seat' && entry.reason === 'invalid-workstation'))
    assert.ok(result.hidden.some((entry) => entry.roleId === 'not-a-role' && entry.reason === 'invalid-role'))
  })
})

describe('Characters.draw filters actual voxel mesh instances by visible seat', () => {
  test('empty/default draws zero instances; only requested poses contribute', () => {
    const characters = new Characters()
    characters.draw(0, -1)
    assert.equal(characters.voxels.mesh.count, 0)
    characters.draw(0, -1, [])
    assert.equal(characters.voxels.mesh.count, 0)
    characters.draw(0, -1, new Set())
    assert.equal(characters.voxels.mesh.count, 0)

    const perSeat = []
    for (let index = 0; index < 7; index += 1) {
      characters.draw(0, -1, [index])
      perSeat.push(characters.voxels.mesh.count)
      assert.ok(perSeat[index] > 0)
    }
    characters.draw(0, -1, [0, 3])
    assert.equal(characters.voxels.mesh.count, perSeat[0] + perSeat[3])
    characters.draw(0, -1, [1, 2, 4, 5, 6])
    assert.equal(characters.voxels.mesh.count, perSeat[1] + perSeat[2] + perSeat[4] + perSeat[5] + perSeat[6])
    characters.draw(0, -1, [0, 1, 2, 3, 4, 5, 6])
    assert.equal(characters.voxels.mesh.count, perSeat.reduce((sum, count) => sum + count, 0))
  })

  test('selection outline is skipped for a hidden seat and drawn for a visible one', () => {
    const characters = new Characters()
    characters.draw(0, -1, [0, 3])
    const base = characters.voxels.mesh.count
    characters.draw(0, 2, [0, 3])
    assert.equal(characters.voxels.mesh.count, base, 'hidden selected seat adds no selection box')
    characters.draw(0, 3, [0, 3])
    assert.ok(characters.voxels.mesh.count > base, 'visible selected seat keeps the selection outline')
  })
})
