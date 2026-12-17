import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRuntime, defaultDataRoot } from '../runtime/index.ts'
import { createWorkbench } from '../workbench/index.ts'
import { createLocalServer } from './http.ts'
import { createDomainRouteHandler } from './domain-routes.ts'
import { readSystemOverview } from './system-overview.ts'
import { launch, launchOptionsFromEnv } from './launcher.ts'
import type { LaunchReadyInfo } from './launcher.ts'
import type { LocalServer } from './http.ts'
import type { RuntimePort } from '../../shared/runtime-port.ts'
import { createPanelService, handlePanelRoute } from '../panels/index.ts'
import { createTeamService, handleTeamRoute } from '../team/index.ts'
import { createBrainService, handleBrainRoute } from '../brain/index.ts'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')
const STATIC_DIR = resolve(REPO_ROOT, 'dist', 'local-workbench')
const WORKSPACE_ID = 'local-workbench'
const PRINCIPAL_ID = 'local-owner'

export interface MainOptions {
  env?: NodeJS.ProcessEnv
  rootDir?: string
  staticDir?: string
  runtimeFactory?: () => RuntimePort
  signal?: AbortSignal
  onReady?: (info: LaunchReadyInfo) => void
}

/**
 * The production composition root. It owns construction order only:
 * one native Runtime -> one workbench state owner -> one loopback server -> one launcher.
 * No model credentials or test doubles are read here.
 */
export async function runMain(options: MainOptions = {}) {
  const env = options.env ?? process.env
  const envDefaults = launchOptionsFromEnv(env)
  const dataRoot = resolve(options.rootDir ?? envDefaults.homeDir ?? defaultDataRoot(env))
  const workspaceDir = join(dataRoot, 'workspace')
  const dshHome = join(dataRoot, 'dsh-home')
  const staticDir = resolve(options.staticDir ?? STATIC_DIR)
  let teamService: ReturnType<typeof createTeamService> | null = null
  const runtime = options.runtimeFactory
    ? options.runtimeFactory()
    : createRuntime({
        rootDir: dataRoot,
        workspaceDir,
        dshHome,
        env,
        // First launch of an isolated DSH Home may load plugins longer than the SDK's 10s default.
        initializeTimeoutMs: 30_000,
        onNativeNotification: (rootSessionId, notification) => {
          try {
            teamService?.observeNativeNotification(rootSessionId, notification)
          } catch {
            // Observation is strictly additive and must never disturb chat generation.
          }
        },
      })
  const workbench = createWorkbench({
    runtime,
    rootDir: dataRoot,
    workspaceId: WORKSPACE_ID,
    principalId: PRINCIPAL_ID,
  })
  const panels = createPanelService({ rootDir: dataRoot, principalId: PRINCIPAL_ID })
  const brain = createBrainService({ rootDir: dataRoot, principalId: PRINCIPAL_ID })
  const principalScope = { workspaceId: WORKSPACE_ID, principalId: PRINCIPAL_ID }
  teamService = createTeamService({
    rootDir: dataRoot,
    principalId: PRINCIPAL_ID,
    workspaceId: WORKSPACE_ID,
    getNativeSession: async (conversationId) => {
      if (typeof workbench.getNativeSession !== 'function') return null
      return workbench.getNativeSession(principalScope, conversationId)
    },
    submitTurn: (scope, conversationId, body) => workbench.submit(scope, conversationId, body),
  })
  const extraRoute = createDomainRouteHandler({
    workbench,
    backend: {
      systemOverview: () => readSystemOverview({ rootDir: dataRoot }),
      brainRoute: (request) =>
        handleBrainRoute({
          method: request.method,
          path: request.path,
          body: request.body,
          service: brain,
        }),
      panelRoute: (request) =>
        handlePanelRoute({
          method: request.method,
          path: request.path,
          body: request.body ?? {},
          service: panels,
        }),
      teamRoute: (request) =>
        handleTeamRoute({
          method: request.method,
          path: request.path,
          body: request.body,
          service: teamService!,
        }),
    },
  })
  let server: LocalServer | undefined
  let workbenchClosed = false

  const closeWorkbench = async () => {
    if (workbenchClosed) return
    workbenchClosed = true
    await workbench.close()
  }

  try {
    const running = await launch({
      ...envDefaults,
      homeDir: dataRoot,
      workspaceDir,
      staticDir,
      createServer: async (config) => {
        const created = await createLocalServer({
          workbench,
          staticDir: config.staticDir,
          host: config.host,
          port: config.port,
          bootstrapCode: config.bootstrapCode,
          bootstrapTtlMs: config.bootstrapTtlMs,
          workspaceId: WORKSPACE_ID,
          principalId: PRINCIPAL_ID,
          extraRoute,
          onUnexpectedError: () => {
            // Detailed exceptions are deliberately not written to logs here.
            console.error('[local-workbench] internal request failure')
          },
        })
        server = created
        return {
          get host() {
            return created.host
          },
          get port() {
            return created.port
          },
          get bootstrapCode() {
            return created.bootstrapCode
          },
          close: async () => {
            const report = await created.close()
            let runtimeClean = true
            try {
              await closeWorkbench()
            } catch {
              runtimeClean = false
              console.error('[local-workbench] runtime did not confirm clean shutdown')
            }
            return { ...report, clean: report.clean && runtimeClean }
          },
        }
      },
      onReady: (info) => {
        console.log(`[local-workbench] 已启动：${info.safeUrl}`)
        if (info.manualOpenFile) console.log('[local-workbench] 浏览器未自动打开，请从本机手动打开文件获取入口。')
        options.onReady?.(info)
      },
      signal: options.signal,
    })
    const report = await running.closed
    if (!report.closed) {
      process.exitCode = 1
      console.error('[local-workbench] 退出时有未确认的资源释放项')
    }
    return report
  } catch (error) {
    // Startup can fail before launch() takes ownership of the server. Close both
    // resources without exposing paths, tokens, or upstream content.
    if (server) {
      try {
        await server.close()
      } catch {
        process.exitCode = 1
      }
    }
    try {
      await closeWorkbench()
    } catch {
      process.exitCode = 1
    }
    console.error('[local-workbench] 启动失败；请检查 Node 版本、依赖、数据目录和本机配置。')
    if (process.env.WORKBENCH_DEBUG === '1') console.error(error instanceof Error ? error.message : 'unknown startup error')
    throw error
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runMain().catch(() => {
    process.exitCode = 1
  })
}
