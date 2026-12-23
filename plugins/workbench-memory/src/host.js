/**
 * No996 Workbench Memory — official DSH Web Host half.
 *
 * This is a thin transport adapter, not a second memory service:
 * - it constructs the SAME `server/brain` (MyBrain single writer) and
 *   `server/memory-engine` (No996 Memory Engine) services used by the local
 *   workbench, against an explicitly configured space data root;
 * - the data root comes from `config.dataRoot` > `WORKBENCH_MEMORY_DATA_ROOT` >
 *   `WORKBENCH_DATA_ROOT` > the plugin's persisted settings file
 *   `no996-workbench-memory.json` (directory: `NO996_MEMORY_SETTINGS_DIR` or
 *   `<DSH_HOME>/plugin-data`; no guessed real user HOME is ever used);
 * - `POST /config` lets the owner persist a new data root and rebinds the
 *   services (old engine timers are closed, in-flight requests drain first);
 * - it forwards `/api/workbench-memory/brain/*` to the existing
 *   `handleBrainRoute` and `/api/workbench-memory/engine/*` to the existing
 *   `handleMemoryRoute`, so every read/write keeps the original domain
 *   validation, CAS, idempotency, single-writer and tombstone behaviour;
 * - the route is registered on the official `webServer` with the default
 *   `required` auth policy and additionally checks the admitted Peer is a live
 *   `owner` (Origin/Host fence and credential verification stay official).
 *
 * Implementation is split by responsibility under `src/server/`:
 *   contract.js      root/settings validation, meta payload, identifiers
 *   http.js          JSON framing, bounded body parsing, route classification
 *   http-adapter.js  admission + HTTP dispatch (Brain/Engine/Auto)
 *   settings-store.js  atomic persistence of the owner-configured root
 *   runtime.js       MyBrain/engine wiring, timer shutdown, request/rebind gate
 *   auto.js          knowledge bridge, auto overview and `/auto/*` actions
 *   native-bridge.js official turn hooks (recall, carried evidence, assembly)
 *
 * This file is bundled by `scripts/build.mjs` into `lib/host.js`; the bundle
 * contains the compiled existing services and only Node built-ins stay external.
 */
import {
  API_PREFIX,
  DATA_ROOT_ENV,
  FALLBACK_DATA_ROOT_ENV,
  PLUGIN_ID,
  PLUGIN_NAME,
  PLUGIN_VERSION,
  PRINCIPAL_ID,
  ROOT_ERROR_TEXT,
  SETTINGS_DIR_ENV,
  SETTINGS_DSH_SUBDIR,
  SETTINGS_FILE_NAME,
  buildMeta,
  resolveDataRoot,
  resolveRootState,
  resolveSettingsLocation,
  validateDataRoot,
} from './server/contract.js'
import { sendError, sendJson } from './server/http.js'
import { createMemoryHttpHandler } from './server/http-adapter.js'
import { createKnowledgeProvider, handleAutoRoute } from './server/auto.js'
import { createNativeBridge, retireExistingMemorySnapshots } from './server/native-bridge.js'
import { closeRuntime, createRequestGate, createRuntimeFactory } from './server/runtime.js'
import {
  restoreSettingsFile,
  snapshotSettingsFile,
  writeSettings,
} from './server/settings-store.js'
import { isSubagentSession } from './native.js'

export const name = PLUGIN_NAME
export const inject = ['webServer', 'connection']

export {
  API_PREFIX,
  DATA_ROOT_ENV,
  FALLBACK_DATA_ROOT_ENV,
  PLUGIN_ID,
  PLUGIN_VERSION,
  PRINCIPAL_ID,
  SETTINGS_DIR_ENV,
  SETTINGS_DSH_SUBDIR,
  SETTINGS_FILE_NAME,
  resolveDataRoot,
  resolveSettingsLocation,
  validateDataRoot,
}

export function apply(ctx, config = {}) {
  const configSnapshot = config && typeof config === 'object' ? { ...config } : {}
  const env = process.env
  const platform = process.platform
  const settingsLocation = resolveSettingsLocation(env, platform)
  const readOnly = configSnapshot.allowWrites === false

  let nativeHooksActive = false

  const knowledgeProvider = createKnowledgeProvider(() => ctx.get('no996KnowledgeV1') ?? null)
  const createRuntime = createRuntimeFactory({
    allowWrites: configSnapshot.allowWrites,
    env,
    knowledgeProvider,
  })

  let current = createRuntime(resolveRootState(configSnapshot, env, platform, settingsLocation))
  const gate = createRequestGate()

  async function beginRequest() {
    return gate.acquire(() => current)
  }

  function withRuntime(work) {
    return (async () => {
      const lease = await beginRequest()
      if (!lease) return null
      try {
        const { runtime } = lease
        if (!runtime.auto || !runtime.engine || !runtime.brain) return null
        return await work(runtime)
      } finally {
        lease.end()
      }
    })()
  }

  const bridge = createNativeBridge({
    withRuntime,
    knowledgeProvider,
    getWorkspaceRoot: (session) => String(session?.header?.cwd ?? current.resolution.root ?? '.'),
    getSpaceId: () => env.NO996_SPACE_ID || 'default',
  })

  const meta = () =>
    buildMeta({
      resolution: current.resolution,
      settingsLocation,
      readOnly,
      nativeHooksActive,
      hasAuto: Boolean(current.runtime?.auto ?? current.auto),
    })

  async function handleConfig(request, response, body) {
    if (readOnly) {
      sendError(response, 403, 'READ_ONLY', '当前插件配置为只读模式')
      return
    }
    if (current.resolution.pinned) {
      sendError(
        response,
        403,
        'ROOT_LOCKED',
        '当前数据根由 Host 配置行或环境变量指定，不能在插件设置中修改。',
        'use-config',
      )
      return
    }
    if (!settingsLocation.dir || !settingsLocation.file) {
      sendError(
        response,
        503,
        'SETTINGS_STORE_UNAVAILABLE',
        '当前 Host 未提供设置存储目录：需要显式 DSH_HOME（写入 plugin-data）或 NO996_MEMORY_SETTINGS_DIR。',
        'use-config',
      )
      return
    }
    if (settingsLocation.error) {
      sendError(response, 503, settingsLocation.error, ROOT_ERROR_TEXT[settingsLocation.error] ?? '设置目录不可用。', 'use-config')
      return
    }
    const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : null
    if (!payload || typeof payload.dataRoot !== 'string' || payload.dataRoot.trim().length === 0) {
      sendError(response, 400, 'INVALID_INPUT', '请提供 { dataRoot }：数据根的绝对路径。', 'none')
      return
    }
    const validated = validateDataRoot(payload.dataRoot, env, platform)
    if (!validated.ok) {
      sendError(response, 400, validated.code, ROOT_ERROR_TEXT[validated.code] ?? '数据根不合法。', 'none')
      return
    }

    await gate.beginRebind()
    try {
      if (gate.isDisposed()) {
        sendError(response, 503, 'PLUGIN_DISPOSED', '记忆插件已停止。', 'none')
        return
      }
      const file = settingsLocation.file
      const previous = snapshotSettingsFile(file)
      let saved = false
      try {
        writeSettings(file, validated.root)
        saved = true
        const next = createRuntime({ configured: true, root: validated.root, source: 'settings', code: null, pinned: false })
        if (!next.engine || next.resolution.code === 'SERVICE_INIT_FAILED') {
          throw Object.assign(new Error('记忆服务初始化失败'), { code: 'REBIND_FAILED' })
        }
        const old = current
        current = next
        bridge.clear()
        closeRuntime(old)
        sendJson(response, 200, { ok: true, ...meta() })
      } catch (error) {
        if (saved) restoreSettingsFile(file, previous)
        if (error && (error.code === 'SETTINGS_WRITE_FAILED' || error.code === 'REBIND_FAILED')) {
          sendError(response, 500, error.code, error.message ?? '数据根切换失败。', 'retry')
        } else {
          sendError(response, 500, 'CONFIG_FAILED', '数据根切换失败，已保留原有设置。', 'retry')
        }
      }
    } finally {
      gate.endRebind()
    }
  }

  const handler = createMemoryHttpHandler({
    connection: ctx.connection,
    readOnly,
    getMeta: meta,
    handleConfig,
    beginRequest,
    handleAuto: (method, rest, body, url, runtime) =>
      handleAutoRoute({
        method,
        rest,
        body,
        url,
        auto: runtime.auto,
        knowledgeProvider,
        nativeTurnInjection: nativeHooksActive,
      }),
  })

  /* --------------------------- native turn bridge -------------------------- */
  if (typeof ctx.on === 'function') {
    nativeHooksActive = true
    ctx.effect(
      () =>
        ctx.on('agent/inbox/claimed', ({ agent, message, turn } = {}) => {
          try {
            bridge.prepareClaim(agent, message, turn)
          } catch {
            // Memory preparation must never block the official turn.
          }
        }),
      'workbench-memory: claim native user turns',
    )
    ctx.effect(
      () =>
        ctx.on('system-prompt/assemble', async (_assembly, info, next) => {
          const assembly = await next()
          try {
            const agent = info?.agent
            const session = agent?.session ?? info?.session
            if (!session || isSubagentSession(session)) return assembly
            return await bridge.assembleNative(session, assembly)
          } catch {
            // Fail open: normal conversation must continue if recall degrades.
            return assembly
          }
        }),
      'workbench-memory: native recall context',
    )
    ctx.effect(
      () =>
        ctx.on('session/event', (session, event) => {
          try {
            bridge.observeSessionEvent(session, event)
          } catch {
            // Observability is best-effort; the official session commits first.
          }
        }),
      'workbench-memory: observe carried evidence and turn completion',
    )
    ctx.effect(
      () =>
        ctx.on('agent/created', ({ agent } = {}) => {
          const session = agent?.session
          if (!session || isSubagentSession(session)) return
          setTimeout(() => retireExistingMemorySnapshots(session), 0).unref?.()
        }),
      'workbench-memory: retire stale snapshots on session resume',
    )
  }

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'prefix',
        path: API_PREFIX,
        // Default auth policy is `required`; the official connection service
        // verifies the credential and enforces the same-origin Host/Origin fence.
        auth: 'required',
        handler,
      }),
    'workbench-memory: authenticated API routes',
  )
  ctx.effect(
    () => () => {
      gate.dispose()
      nativeHooksActive = false
      bridge.clear()
      closeRuntime(current)
    },
    'workbench-memory: release memory engine timers',
  )
}
