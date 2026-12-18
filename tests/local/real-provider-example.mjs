// Manual only. No paid requests on import, on offline CI, or without an explicit mode.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DeepSeekHarness } from '@deepseek-ai/dsh-sdk-client'
import { resolveWorkbenchPaths } from '../../server/runtime/config.ts'
import { buildRuntimeEnv } from '../../server/runtime/environment.ts'

const provider = 'dsh-opencode-go'
const model = 'deepseek-v4.1-flash'

async function example(mode) {
  const { dshHome, workspaceDir } = resolveWorkbenchPaths()
  const harness = new DeepSeekHarness({
    profile: 'sdk', dshHome, cwd: workspaceDir, provider, model,
    env: buildRuntimeEnv(process.env, { dshHome }), approvalRequests: true,
    onUserQuestion: async () => ({ cancelled: true }),
  })
  harness.client.start()
  harness.client.onRequest(async () => ({ outcome: 'rejected' }))
  try {
    await harness.start()
    if (mode === '--text') {
      const result = await harness.run('Do not use tools. Reply with exactly WORKBENCH_OK.')
      if (result.finalResponse?.trim() !== 'WORKBENCH_OK') throw Error('text')
      console.log(provider, model, 'WORKBENCH_OK')
      return
    }
    const images = new Set()
    let called = false
    function inspect(value) {
      if (!value || typeof value !== 'object') return
      if (value.name === 'codex_image_generate' || value.toolName === 'codex_image_generate') called = true
      if (typeof value.attachmentId === 'string' && /^sha256:[a-f0-9]{64}$/.test(value.attachmentId)) images.add(value.attachmentId)
      for (const child of Object.values(value)) inspect(child)
    }
    const result = await harness.run('请直接且仅调用一次 codex_image_generate 工具生成一张正方形图片：纯白背景上放一颗蓝色圆角立方体，极简产品摄影，无字。沿用图片默认设置。不使用其他工具，不重试。成功只回复 IMAGE_OK；失败简短说明原因。', { onNotification: inspect })
    inspect(result)
    if (!called || images.size !== 1) throw Error('receipt')
    const hash = [...images][0].slice(7)
    // Diagnostic for the pinned local attachment store only. Never expose paths in the UI.
    const bytes = readFileSync(join(dshHome, 'attachments', 'v1', 'objects', hash.slice(0, 2), hash))
    if (createHash('sha256').update(bytes).digest('hex') !== hash || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw Error('image')
    console.log('codex_image_generate PNG', bytes.readUInt32BE(16), bytes.readUInt32BE(20), bytes.length, 'SHA256_OK')
  } finally {
    await harness.close()
  }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3 || !['--text', '--image'].includes(process.argv[2])) {
    console.log('No call. Select --text or --image for one real SDK session; consumes quota.')
  } else {
    try { await example(process.argv[2]) } catch {
      console.error('No verified result. Check profile, model, quota and native receipts before any retry.')
      process.exitCode = 1
    }
  }
}
