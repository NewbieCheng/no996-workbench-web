#!/usr/bin/env node
/**
 * Real-DSH handshake proof for S1 (no login, no model request, no quota).
 *
 * Boots the official SDK `DeepSeekHarness` with a temporary isolated DSH_HOME
 * and our local Cordis patch, waits for the plugin's authenticated loopback
 * hello, prints only sanitized facts, then closes both sides.
 *
 * Usage:
 *   node_modules/node/bin/node.exe --experimental-strip-types ^
 *     tests/local/stream/real-handshake.mjs [--provider deepseek-official] [--model deepseek-v4-flash]
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DeepSeekHarness } from '@deepseek-ai/dsh-sdk-client'
import {
  ASSISTANT_STREAM_TOKEN_ENV,
  ASSISTANT_STREAM_URL_ENV,
  createAssistantStreamBridge,
  findAssistantStreamPatch,
} from '../../../server/runtime/assistant-stream.ts'
import { buildRuntimeEnv } from '../../../server/runtime/environment.ts'
import { safeErrorName, safeRpcCode } from '../../../server/runtime/errors.ts'

function parseArgs(argv) {
  const args = { provider: 'deepseek-official', model: 'deepseek-v4-flash', debug: false }
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--provider') args.provider = argv[++index]
    else if (argv[index] === '--model') args.model = argv[++index]
    else if (argv[index] === '--debug') args.debug = true
    else throw new Error(`unknown argument ${argv[index]}`)
  }
  return args
}

const args = parseArgs(process.argv.slice(2))
const patchPath = findAssistantStreamPatch()
if (patchPath === undefined) {
  console.error('assistant-stream patch not found')
  process.exit(1)
}

const root = mkdtempSync(join(tmpdir(), 'no996-stream-handshake-'))
const dshHome = join(root, 'dsh-home')
const workspace = join(root, 'workspace')
mkdirSync(dshHome, { recursive: true })
mkdirSync(workspace, { recursive: true })

let resolveAuth
let resolveDisconnect
const authenticated = new Promise((resolve) => {
  resolveAuth = resolve
})
const disconnected = new Promise((resolve) => {
  resolveDisconnect = resolve
})
let eventCount = 0
let protocolErrors = 0
const bridge = await createAssistantStreamBridge({
  onAuthenticated: () => resolveAuth(true),
  onDisconnect: () => resolveDisconnect(true),
  onEvent: () => {
    eventCount += 1
  },
  onProtocolError: () => {
    protocolErrors += 1
  },
})

const childEnv = {
  ...buildRuntimeEnv(process.env, { dshHome }),
  [ASSISTANT_STREAM_URL_ENV]: bridge.url,
  [ASSISTANT_STREAM_TOKEN_ENV]: bridge.token,
}
const harness = new DeepSeekHarness({
  profile: 'sdk',
  dshHome,
  cwd: workspace,
  provider: args.provider,
  model: args.model,
  env: childEnv,
  patches: [patchPath],
  initializeTimeoutMs: 30_000,
})

let started = false
let errorName = null
let rpcCode = null
let debugMessage = null
let immediateAuthenticated = false
try {
  await harness.start()
  started = true
  immediateAuthenticated = bridge.authenticated
} catch (error) {
  errorName = safeErrorName(error)
  rpcCode = safeRpcCode(error) ?? null
  if (args.debug) {
    debugMessage = String(error?.message ?? error).split(root).join('<tmp>').slice(0, 1200)
  }
}

const loaded = bridge.authenticated
  || (await Promise.race([
    authenticated.then(() => true),
    new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), 3000)
      timer.unref?.()
    }),
  ]))

let closedCleanly = true
try {
  await harness.close()
} catch {
  closedCleanly = false
}
await bridge.close()
rmSync(root, { recursive: true, force: true })

console.log(JSON.stringify({
  started,
  immediateAuthenticated,
  patchLoaded: loaded,
  authenticated: loaded,
  provider: args.provider,
  model: args.model,
  streamEventsObserved: eventCount,
  protocolErrors,
  closedCleanly,
  errorName,
  rpcCode,
  ...(args.debug ? { debugMessage } : {}),
}))
process.exitCode = started && loaded && closedCleanly ? 0 : 1
