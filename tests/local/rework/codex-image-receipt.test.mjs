import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CODEX_IMAGE_TOOL_NAME,
  classifyCodexImageError,
  createSimulatedCodexImageReceipt,
  extractCodexImageReceiptsFromRecords,
  parseCodexImageReceipt,
} from '../../../shared/codex-image-receipt.ts'

const VALID_DIGEST = 'a'.repeat(64)

test('parseCodexImageReceipt validates real dsh-codex-subscription receipt shape', () => {
  const parsed = parseCodexImageReceipt({
    requestedModel: 'gpt-image-1',
    reportedModel: 'gpt-image-1',
    requestedSize: '1024x1024',
    size: '1024x1024',
    quality: 'high',
    background: 'opaque',
    localPath: '/tmp/original.png',
    image: {
      attachmentId: `sha256:${VALID_DIGEST}`,
      mediaType: 'image/png',
      bytes: 512000,
    },
    original: {
      assetId: 'asset-42',
      width: 1024,
      height: 1024,
      bytes: 512000,
      mediaType: 'image/png',
    },
  })
  assert.equal(parsed.ok, true)
  if (!parsed.ok) return
  assert.equal(parsed.receipt.attachmentId, `sha256:${VALID_DIGEST}`)
  assert.equal(parsed.receipt.bytes, 512000)
  assert.equal(parsed.receipt.size, '1024x1024')
  assert.equal(parsed.receipt.assetId, 'asset-42')
  assert.equal(parsed.receipt.simulated, undefined)
})

test('parseCodexImageReceipt rejects missing attachmentId or zero bytes', () => {
  const missing = parseCodexImageReceipt({ size: '1024x1024', image: { bytes: 100 } })
  assert.equal(missing.ok, false)
  if (!missing.ok) assert.equal(missing.code, 'MISSING_ATTACHMENT_ID')

  const zeroBytes = parseCodexImageReceipt({
    size: '1024x1024',
    image: { attachmentId: `sha256:${VALID_DIGEST}`, bytes: 0 },
  })
  assert.equal(zeroBytes.ok, false)
  if (!zeroBytes.ok) assert.equal(zeroBytes.code, 'INVALID_BYTES')
})

test('extractCodexImageReceiptsFromRecords extracts simulated receipt marked simulated=true', () => {
  const simulated = createSimulatedCodexImageReceipt('极简白底通勤杯主图', '1024x1024')
  const records = [
    { type: 'event', event: { type: 'user/message', seq: 1, data: { text: 'generate' } } },
    {
      type: 'event',
      event: {
        type: 'tool/result',
        seq: 2,
        data: { name: CODEX_IMAGE_TOOL_NAME, result: simulated },
      },
    },
  ]
  const extracted = extractCodexImageReceiptsFromRecords(records)
  assert.equal(extracted.length, 1)
  assert.equal(extracted[0].simulated, true)
  assert.equal(extracted[0].size, '1024x1024')
  assert.ok(extracted[0].bytes > 0)
})

test('classifyCodexImageError identifies quota exhaustion, auth failure, and network error', () => {
  assert.equal(classifyCodexImageError('HTTP 429: Codex usage limit exhausted').kind, 'quota_exhausted')
  assert.equal(classifyCodexImageError('5 小时额度已用尽').retryableAfterReset, true)
  assert.equal(classifyCodexImageError('401 Unauthorized: token expired').kind, 'auth_required')
  assert.equal(classifyCodexImageError('fetch failed: ECONNRESET').kind, 'network')
})
