import test from 'node:test'
import assert from 'node:assert/strict'
import { Agent, request as httpRequest } from 'node:http'
import { bootstrapToken, call, setupServer } from './harness.ts'

function getWithAgent(baseUrl: string, path: string, agent: Agent): Promise<number> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(new URL(path, baseUrl), { method: 'GET', agent }, (res) => {
      res.resume()
      res.on('end', () => resolve(res.statusCode ?? 0))
    })
    req.on('error', reject)
    req.end()
  })
}

test('an idle keep-alive HTTP connection does not prevent a clean shutdown', async (t) => {
  const { server, workbench } = await setupServer(t)
  const token = await bootstrapToken(server)
  const agent = new Agent({ keepAlive: true, maxSockets: 1 })
  t.after(() => agent.destroy())

  assert.equal(await getWithAgent(server.origin, '/workbench/', agent), 200)
  // The agent now holds an idle keep-alive socket to the local server.
  const result = await server.close()
  assert.deepEqual(result, { clean: true, forced: false, remainingConnections: 0, remainingSubscriptions: 0 })
  assert.equal(workbench.callsOf('close').length, 0)
  await assert.rejects(call(server.origin, { path: '/local/v1/status', token }))
})
