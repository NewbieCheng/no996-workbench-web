import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { launch } from '../../../../server/local/launcher.ts'

const home = process.env.TEST_LAUNCH_HOME
const resultPath = process.env.TEST_LAUNCH_RESULT
if (!home || !resultPath) throw new Error('TEST_LAUNCH_HOME / TEST_LAUNCH_RESULT required')

const logs: string[] = []
let closeCalls = 0
const running = await launch({
  homeDir: home,
  workspaceDir: join(home, 'workspace'),
  staticDir: join(home, 'dist'),
  openBrowser: false,
  logger: (line) => logs.push(line),
  manageProcessSignals: true,
  createServer: async () => ({
    host: '127.0.0.1',
    port: 43225,
    close: async () => {
      closeCalls += 1
      return { clean: true, forced: false, remainingConnections: 0, remainingSubscriptions: 0 }
    },
  }),
})

if (typeof process.send === 'function') {
  process.send({ type: 'ready', url: running.url, safeUrl: running.safeUrl, pid: process.pid })
}
const report = await running.closed
writeFileSync(resultPath, JSON.stringify({ report, closeCalls, logs }))
process.exitCode = report.closed ? 0 : 1
if (typeof process.disconnect === 'function') process.disconnect()
