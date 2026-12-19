/**
 * P3 多空间最小控制面公共入口。
 *
 * 典型接线（由 lead / 启动器完成）：
 * ```ts
 * const manager = createSpaceManager({ rootDir, runtimeFactory, activityProbe })
 * const control = await createControlServer({ manager, port: 40986 })
 * // control.bootstrapUrl 交给启动器打开；control.url 是用户可见的本地入口
 * // 退出：await control.close(); await manager.shutdown()
 * ```
 * 官方原生 Host 的 runtimeFactory 返回带 endpoint/pid/startedAt/issueEntry 的 SpaceInstance
 * （见 server/control/README.md）；控制面只做选择页 + 空间管理，不代理官方 Host。
 */
export { createControlServer, CONTROL_HOST, DEFAULT_CONTROL_PORT } from './server.ts'
export type { ControlServerHandle, ControlServerOptions } from './server.ts'
export { createSpaceControlPlane } from './plane.ts'
export type { SpaceControlPlane, SpaceControlPlaneOptions } from './plane.ts'
export { createControlAuth, DEFAULT_CONTROL_ACCESS_TTL_MS, DEFAULT_CONTROL_BOOTSTRAP_TTL_MS } from './auth.ts'
export type {
  ControlAccessGrant,
  ControlAuth,
  ControlAuthOptions,
  ControlBootstrapGrant,
} from './auth.ts'
export { isValidSpaceEndpoint, validateEntryGrant } from './entry.ts'
export {
  commitActivationFailure,
  commitNewActivation,
  createWindowRecord,
  detachSpace,
  moveActiveToRetained,
  reactivateRetained,
  updateActiveBindingRefs,
  windowView,
} from './bindings.ts'
export type { BindingRefs, BoundLease, WindowRecord } from './bindings.ts'
export {
  CONTROL_LOOPBACK_HOST,
  isValidSpaceLoopbackHost,
  loopbackOrigin,
  nextLoopbackHost,
  spaceLoopbackCandidates,
} from '../spaces/loopback.ts'
export { CONTROL_PAGE_CSS, CONTROL_PAGE_HTML, CONTROL_PAGE_JS } from './page.ts'
