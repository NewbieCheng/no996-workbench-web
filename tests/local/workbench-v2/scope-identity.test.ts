import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ScopeIdentityGate,
  parseLoopbackOrigin,
  resolveScopeIdentity,
} from '../../../shared/scope-identity.ts'
import { readNativeWorkspace } from '../../../plugins/workbench-brand/src/client/stage3/home/scopeIdentity.ts'

const host = 'http://127.0.0.1:43123'

test('three identities stay distinct; same Host changing native workspace never changes space', () => {
  const before = resolveScopeIdentity({
    hostOrigin: host,
    space: { spaceId: 'space-north', label: '北岸' },
    nativeWorkspace: { workspaceId: 'ws-a', title: '内容制作' },
    project: null,
  })
  const after = resolveScopeIdentity({
    hostOrigin: host,
    space: { spaceId: 'space-north', label: '北岸' },
    nativeWorkspace: { workspaceId: 'ws-b', title: '视频工程' },
    project: { projectId: 'prj-spring', name: '春季新品发布' },
  })
  assert.equal(before.verified, true)
  assert.deepEqual(before.space, { spaceId: 'space-north', label: '北岸', hostOrigin: host })
  assert.equal(after.space?.spaceId, before.space?.spaceId)
  assert.equal(after.labels.nativeWorkspace, '视频工程')
  assert.equal(before.labels.project, '未选项目')
  assert.equal(after.labels.project, '春季新品发布')
})

test('non-loopback, malformed or missing host/space cannot become writable identity', () => {
  assert.equal(parseLoopbackOrigin('http://127.0.0.1:43123'), host)
  assert.equal(parseLoopbackOrigin('http://localhost:43123/path'), null)
  assert.equal(parseLoopbackOrigin('http://user:pass@127.0.0.1:43123'), null)
  assert.equal(parseLoopbackOrigin('https://example.com'), null)
  assert.equal(parseLoopbackOrigin('javascript:alert(1)'), null)
  const unresolved = resolveScopeIdentity({
    hostOrigin: 'https://example.com',
    space: { spaceId: 'space-north', label: '北岸' },
  })
  assert.equal(unresolved.verified, false)
  assert.equal(unresolved.writable, false)
  assert.equal(unresolved.space, null)
  assert.equal(unresolved.labels.space, '空间未核验')
})

test('late response from an older epoch is discarded; same-name space on another Host is never attached', () => {
  const gate = new ScopeIdentityGate(host)
  const first = gate.begin()
  const second = gate.begin()
  const late = gate.commit(first, { space: { spaceId: 'space-south', label: '南岸' } })
  assert.equal(late, null)
  assert.equal(gate.snapshot(), null)
  const current = gate.commit(second, { space: { spaceId: 'space-south', label: '南岸' } })
  assert.equal(current?.space?.spaceId, 'space-south')
  gate.invalidate()
  assert.equal(gate.snapshot(), null)
  assert.equal(gate.commit(second, { space: { spaceId: 'space-south', label: '南岸' } }), null)
  const otherHost = new ScopeIdentityGate('http://127.0.0.1:49999')
  const epoch = otherHost.begin()
  const sameName = otherHost.commit(epoch, { space: { spaceId: 'space-south', label: '南岸' } })
  assert.equal(sameName?.space?.hostOrigin, 'http://127.0.0.1:49999')
  assert.notEqual(sameName?.space?.hostOrigin, current?.space?.hostOrigin)
})

test('native workspace label comes only from root session membership, never first-row guess', () => {
  const service = {
    list: {
      getSnapshot: () => ({
        items: [
          { workspaceId: 'ws-a', title: '甲', sessionIds: ['other'] },
          { workspaceId: 'ws-b', title: '乙', sessionIds: ['root-1'] },
        ],
      }),
    },
  }
  assert.deepEqual(readNativeWorkspace(service, 'root-1'), { workspaceId: 'ws-b', title: '乙' })
  assert.equal(readNativeWorkspace(service, 'root-missing'), null)
  assert.equal(readNativeWorkspace(service, ''), null)
})
