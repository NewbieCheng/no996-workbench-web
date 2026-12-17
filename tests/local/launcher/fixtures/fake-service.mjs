// 供 tests/local/launcher/start-local.test.ts 监督测试使用的假服务子进程。
import { writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const pidFile = process.env.FAKE_SERVICE_PID_FILE
if (pidFile) writeFileSync(pidFile, String(process.pid))

if (args.includes('--crash')) {
  setTimeout(() => process.exit(Number(process.env.FAKE_SERVICE_EXIT_CODE ?? 3)), 30)
} else if (args.includes('--exit-zero')) {
  setTimeout(() => process.exit(0), 20)
} else if (args.includes('--ignore-shutdown')) {
  // 故意不响应 IPC 关闭通知，用来验证父进程不会强杀也不假报干净退出。
  setInterval(() => undefined, 1000)
} else {
  let closing = false
  process.on('message', (message) => {
    if (!message || message.type !== 'workbench:shutdown' || closing) return
    closing = true
    if (process.env.FAKE_SERVICE_MARKER) {
      writeFileSync(process.env.FAKE_SERVICE_MARKER, JSON.stringify({ reason: message.reason }))
    }
    setTimeout(() => process.exit(0), 25)
  })
  setInterval(() => undefined, 1000)
}
