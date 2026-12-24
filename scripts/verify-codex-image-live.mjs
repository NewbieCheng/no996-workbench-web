#!/usr/bin/env node
/**
 * Preparation & verification script for `codex_image_generate`.
 *
 * Usage:
 *   node scripts/verify-codex-image-live.mjs --dry-run
 *     Offline check of the full receipt parsing & event extraction pipeline (zero quota cost).
 *
 *   node scripts/verify-codex-image-live.mjs --live --url http://127.0.0.1:<PORT> [--prompt "..."]
 *     Runs one explicit live check against a running Workbench host AFTER Codex quota resets.
 */
import {
  CODEX_IMAGE_TOOL_NAME,
  classifyCodexImageError,
  createSimulatedCodexImageReceipt,
  extractCodexImageReceiptsFromRecords,
  parseCodexImageReceipt,
} from '../shared/codex-image-receipt.ts'

const args = process.argv.slice(2)
const isLive = args.includes('--live')
const urlIdx = args.indexOf('--url')
const targetUrl = urlIdx >= 0 ? args[urlIdx + 1] : ''
const promptIdx = args.indexOf('--prompt')
const promptText = promptIdx >= 0 ? args[promptIdx + 1] : '极简白底陶瓷保温杯电商主图，柔光棚拍'

if (!isLive) {
  const simulated = createSimulatedCodexImageReceipt(promptText, '1024x1024')
  const parsed = parseCodexImageReceipt(simulated)
  if (!parsed.ok) {
    console.error('DRY_RUN_FAIL:', parsed.code, parsed.message)
    process.exit(1)
  }
  const records = [
    {
      type: 'event',
      event: {
        type: 'tool/result',
        seq: 1,
        data: { name: CODEX_IMAGE_TOOL_NAME, result: simulated },
      },
    },
  ]
  const extracted = extractCodexImageReceiptsFromRecords(records)
  console.log(JSON.stringify({
    mode: 'dry-run',
    ok: extracted.length === 1,
    toolName: CODEX_IMAGE_TOOL_NAME,
    receipt: extracted[0],
    note: 'Offline dry-run only (simulated=true). Run with --live --url <http://127.0.0.1:PORT> after Codex quota resets at 14:00.',
  }, null, 2))
  process.exit(extracted.length === 1 ? 0 : 1)
}

if (!targetUrl || !/^http:\/\/127\.0\.0\.1:\d+/.test(targetUrl)) {
  console.error('Missing or invalid --url http://127.0.0.1:<PORT>')
  process.exit(2)
}

async function rpc(method, requestArgs) {
  const res = await fetch(`${targetUrl.replace(/\/$/, '')}/api/rpc`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      type: 'client-request',
      rpcId: `codex-img-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      method,
      payload: { args: requestArgs },
    }),
  })
  const json = await res.json()
  if (!res.ok || !json?.result?.ok) {
    throw new Error(json?.result?.error?.message || json?.error?.message || `HTTP ${res.status}`)
  }
  return json.result.value
}

try {
  console.log(`Checking live Codex image generation on ${targetUrl} ...`)
  const created = await rpc('session/create', { request: { agentPreset: 'no996-image' } })
  const sessionId = created?.sessionId
  if (!sessionId) throw new Error('session/create returned no sessionId')
  console.log('Created session:', sessionId)

  await rpc('session/prompt', {
    request: {
      sessionId,
      content: [{ type: 'text', text: `请调用 ${CODEX_IMAGE_TOOL_NAME} 生成一张 1024x1024 图片：${promptText}` }],
    },
  })
  await rpc('session/wait', { request: { sessionId, timeoutMs: 90_000 } })
  const eventsPage = await rpc('session/events', { request: { sessionId, maxMessages: 50 } })
  const receipts = extractCodexImageReceiptsFromRecords(eventsPage?.records ?? [])
  console.log(JSON.stringify({
    mode: 'live',
    sessionId,
    receiptCount: receipts.length,
    receipts,
  }, null, 2))
  process.exit(receipts.length > 0 ? 0 : 1)
} catch (error) {
  const info = classifyCodexImageError(error)
  console.error(JSON.stringify({ mode: 'live', ok: false, ...info }, null, 2))
  process.exit(1)
}
