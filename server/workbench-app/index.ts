/**
 * 不加班 AI 工作台 V3.0 · 应用装配入口（P1–P4 底座）。
 *
 * 一个用户入口（控制面 127.0.0.1:<port>）→ 每个空间一个官方 DSH Web Host：
 * - 官方 Host 独占该空间 AI 执行、会话、流式消息、工具、审批、模型、原生设置与插件管理；
 * - 控制面只负责空间生命周期、窗口绑定与受控跳转，不代理官方 /api 或 WebSocket；
 * - 自有插件（品牌 / 记忆 / 知识库 / 业务）由适配器装配到每个空间 Host；开发预览资产包不再默认装载。
 */
import { resolve } from 'node:path'
import type { SpaceActivityProbe, SpaceManager } from '../../shared/space-contract.ts'
import { createControlServer } from '../control/index.ts'
import type { ControlServerHandle } from '../control/index.ts'
import { createSpaceManager } from '../spaces/index.ts'
import { createOfficialRuntimeFactory, resolveDefaultDataRoot } from './adapter.ts'
import type { OfficialRuntimeFactoryResult, WorkbenchPluginSpec } from './adapter.ts'
import { initializeV2Root } from '../workbench-v2/paths.ts'
import { createFileSpaceActivityProbe } from '../workbench-v2/activity.ts'

export interface WorkbenchServiceEvent {
  readonly type: 'space-created' | 'plugin-skipped' | 'bundle-registered' | 'bundle-enabled' | 'bundle-disabled' | 'bundle-failed' | 'error'
  readonly detail?: string
}

export interface StartWorkbenchOptions {
  readonly repoRoot: string
  /** 显式数据根；缺省使用产品默认数据根（不能是真实用户 home）。 */
  readonly dataRoot?: string
  /** 用户唯一入口端口；默认 40986，测试可传 0。 */
  readonly port?: number
  readonly disabledPlugins?: readonly string[]
  readonly disableAllPlugins?: boolean
  readonly pluginSpecs?: readonly WorkbenchPluginSpec[]
  readonly basePatches?: readonly string[]
  readonly extraPatches?: readonly string[]
  /** 默认 true：启动器一次性入口换票后自动进入默认空间（空间不存在则先创建）。 */
  readonly autoEnter?: boolean
  readonly idleTtlMs?: number
  readonly maxActive?: number
  /** 真实活跃任务/待审批探测；尚未接入官方运行时统计时默认 0 并需在文档标注未验。 */
  readonly activityProbe?: SpaceActivityProbe
  readonly envForSpace?: (request: import('../../shared/space-contract.ts').SpaceStartRequest) => Readonly<Record<string, string | undefined>>
  readonly onEvent?: (event: WorkbenchServiceEvent) => void
  /** 测试可注入固定 bootstrap code；正式启动不传。 */
  readonly bootstrapCode?: string
}

export interface WorkbenchService {
  readonly dataRoot: string
  readonly controlUrl: string
  readonly bootstrapUrl: string
  readonly port: number
  readonly defaultSpaceId: string | null
  readonly pluginSummary: OfficialRuntimeFactoryResult['pluginSummary']
  readonly manager: SpaceManager
  readonly control: ControlServerHandle
  issueOpenUrl(options?: { readonly auto?: boolean }): string
  close(): Promise<void>
}

export async function startWorkbenchService(options: StartWorkbenchOptions): Promise<WorkbenchService> {
  const repoRoot = resolve(options.repoRoot)
  const dataRoot = resolve(options.dataRoot ?? resolveDefaultDataRoot())
  const rootInitialization = initializeV2Root(dataRoot)
  if (!rootInitialization.ok) {
    throw new Error(`WORKBENCH_V2_ROOT_REJECTED: ${rootInitialization.message}`)
  }

  let controlOriginForSpaces: string | null = null
  const runtime = createOfficialRuntimeFactory({
    repoRoot,
    basePatches: options.basePatches,
    pluginSpecs: options.pluginSpecs,
    disabledPlugins: options.disabledPlugins,
    disableAllPlugins: options.disableAllPlugins,
    extraPatches: options.extraPatches,
    envForSpace: (request) => ({
      ...(options.envForSpace?.(request) ?? {}),
      ...(controlOriginForSpaces ? { NO996_CONTROL_ORIGIN: controlOriginForSpaces } : {}),
    }),
    onEvent: (event) => {
      if (event.type === 'plugin-skipped') options.onEvent?.({ type: 'plugin-skipped', detail: event.detail })
      else if (event.type === 'host-error' || event.type === 'bundle-failed') options.onEvent?.({ type: 'error', detail: event.detail })
      else if (event.type === 'bundle-registered' || event.type === 'bundle-enabled' || event.type === 'bundle-disabled') options.onEvent?.({ type: event.type, detail: event.detail })
    },
  })
  // Host 内业务插件按真实官方服务写入活动快照；缺失、畸形、超时或过期都
  // 由文件探针评估为 unknown，SpaceManager 据此 fail-closed，绝不冒充零。
  const activityProbe: SpaceActivityProbe = options.activityProbe
    ?? createFileSpaceActivityProbe({ dataRoot })
  const manager = createSpaceManager({
    rootDir: dataRoot,
    runtimeFactory: runtime.runtimeFactory,
    idleTtlMs: options.idleTtlMs ?? 30 * 60 * 1000,
    maxActive: options.maxActive ?? 4,
    activityProbe,
  })

  let control: ControlServerHandle | null = null
  try {
    const listed = await manager.list()
    if (!listed.ok) throw new Error(`WORKBENCH_SPACE_LIST_FAILED: ${listed.error.message}`)
    let defaultSpaceId: string | null = null
    if (listed.value.length === 0) {
      const created = await manager.create({ id: 'space-main', label: '默认工作区' })
      if (!created.ok) throw new Error(`WORKBENCH_DEFAULT_SPACE_FAILED: ${created.error.message}`)
      defaultSpaceId = created.value.id
      options.onEvent?.({ type: 'space-created', detail: created.value.label })
    } else {
      const main = listed.value.find((space) => space.id === 'space-main' && space.mounted)
      defaultSpaceId = main?.id ?? listed.value.find((space) => space.mounted)?.id ?? null
    }
    control = await createControlServer({
      manager,
      port: options.port ?? 40986,
      host: '127.0.0.1',
      bootstrapCode: options.bootstrapCode,
      onUnexpectedError: (error) => {
        options.onEvent?.({ type: 'error', detail: error instanceof Error ? error.message : String(error) })
      },
    })
    const controlHandle: ControlServerHandle = control
    // Injected read-only into each space's official Host after the loopback
    // control listener exists; plugins expose only this origin, never a token.
    controlOriginForSpaces = new URL(controlHandle.url).origin
    const auto = options.autoEnter !== false
    const bootstrapUrl = auto ? controlHandle.issueBootstrapUrl({ auto: true }).url : controlHandle.bootstrapUrl
    let closed = false
    const handle: WorkbenchService = {
      dataRoot,
      controlUrl: controlHandle.url,
      bootstrapUrl,
      port: controlHandle.port,
      defaultSpaceId,
      pluginSummary: runtime.pluginSummary,
      manager,
      control: controlHandle,
      issueOpenUrl(issueOptions) {
        return controlHandle.issueBootstrapUrl({ auto: issueOptions?.auto ?? auto }).url
      },
      async close() {
        if (closed) return
        closed = true
        let firstError: unknown = null
        try { await controlHandle.close() } catch (error) { firstError = error }
        try { await manager.shutdown() } catch (error) { if (firstError === null) firstError = error }
        if (firstError !== null) throw firstError
      },
    }
    return handle
  } catch (error) {
    if (control !== null) await control.close().catch(() => undefined)
    await manager.shutdown().catch(() => undefined)
    throw error
  }
}

export { resolveDefaultDataRoot } from './adapter.ts'
export type { WorkbenchPluginSpec, OfficialRuntimeFactoryOptions } from './adapter.ts'
