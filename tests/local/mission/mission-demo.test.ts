import test from 'node:test'
import assert from 'node:assert/strict'
import { CAPABILITY_EMPLOYEES } from '../../../src/features/mission/capability-roster.ts'
import { createMissionDemoSnapshot } from '../../../src/features/mission/mission-demo.ts'
import { countTeam, buildMemberTree, buildTaskGraph } from '../../../src/features/mission/mission-model.ts'

test('mission demo snapshot turns all 18 capability employees into read-only demo members and tasks', () => {
  const snapshot = createMissionDemoSnapshot()
  assert.equal(snapshot.native.observed, false)
  assert.equal(snapshot.capabilities.sendToLead, false)
  assert.equal(snapshot.capabilities.note, false)
  assert.equal(snapshot.members.length, CAPABILITY_EMPLOYEES.length + 1)
  assert.equal(snapshot.tasks.length, CAPABILITY_EMPLOYEES.length)
  assert.equal(snapshot.tasks.every((task) => task.source === 'native'), true)
  assert.equal(snapshot.members.every((member) => member.source === 'native'), true)

  const tree = buildMemberTree(snapshot.members)
  assert.equal(tree.length, snapshot.members.length)
  assert.equal(tree.filter((node) => node.depth === 1).length, CAPABILITY_EMPLOYEES.length)
  assert.equal(tree.some((node) => node.orphan), false)

  const graph = buildTaskGraph(snapshot.tasks)
  assert.equal(graph.hasCycle, false)
  assert.ok(graph.levels.length >= 3)
  assert.equal(Object.keys(graph.unknownDependencyRefs).length, 0)

  const counts = countTeam(snapshot)
  assert.equal(counts.members, 19)
  assert.equal(counts.roots, 1)
  assert.equal(counts.subagents, 18)
  assert.equal(counts.runningSubagents, 5)
  assert.equal(counts.tasks, 18)
  assert.equal(counts.completed, 2)
  assert.equal(counts.inProgress, 5)
  assert.equal(counts.pending, 11)
  assert.equal(counts.ready, 5)
  assert.equal(counts.blocked, 6)

  for (const employee of CAPABILITY_EMPLOYEES) {
    assert.ok(snapshot.members.some((member) => member.displayName === employee.name))
    assert.ok(snapshot.tasks.some((task) => task.subject.includes(employee.name)))
  }
  assert.ok(snapshot.messages.length > 0)
  assert.equal(snapshot.room.id, 'demo')
  assert.match(snapshot.room.title, /演示/)
})
