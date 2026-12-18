#!/usr/bin/env node
/**
 * Manual end-to-end smoke for the Doubao CLI Cordis plugin through the real
 * DSH SDK (no offline CI usage; requires a logged-in local `doubao` CLI).
 *
 * Usage:
 *   node --experimental-strip-types tests/local/doubao-cli/real-smoke.mjs --model seed-2-2-preview
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRuntime } from '../../../server/runtime/index.ts'
import { writeSubscriptionConfig, DOUBAO_CLI_PROVIDER_ID } from '../../../server/runtime/config.ts'

const modelArgIndex = process.argv.indexOf('--model')
const model = modelArgIndex >= 0 ? process.argv[modelArgIndex + 1] : 'seed-2-2-preview'
if (!model) throw new Error('missing --model value')

const root = mkdtempSync(join(tmpdir(), 'no996-doubao-smoke-'))
writeSubscriptionConfig(join(root, 'subscription.json'), model, DOUBAO_CLI_PROVIDER_ID)
const runtime = createRuntime({ rootDir: root, env: process.env, initializeTimeoutMs: 30_000 })
let output = ''
let errorMessage = null
try {
  const started = await runtime.start()
  if (started.state !== 'ready') throw new Error(`start not ready: ${started.state} / ${started.error?.code ?? 'no code'}`)
  const opened = await runtime.open({})
  const end = await runtime.run(
    { nativeSessionId: opened.nativeSessionId, runId: 'doubao-smoke-1', text: '只回复六个字：豆包插件接入成功。不要使用工具。' },
    (part) => { output += part.text ?? '' },
  )
  const finalText = end.kind === 'ok' ? end.text : ''
  console.log(JSON.stringify({ provider: started.provider, model: started.model, state: started.state, end: end.kind, output, finalText, error: end.kind === 'ok' ? null : end.error?.code }))
  if (end.kind !== 'ok' || !(finalText || output).includes('豆包插件接入成功')) errorMessage = 'unexpected output'
} catch (error) {
  errorMessage = String(error?.message ?? error)
  console.log(JSON.stringify({ ok: false, error: errorMessage }))
} finally {
  try { await runtime.close() } catch {}
  rmSync(root, { recursive: true, force: true })
}
if (errorMessage) process.exitCode = 1
