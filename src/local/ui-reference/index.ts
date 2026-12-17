/**
 * 五页 UI 参考（U1–U5）共同底座统一出口。
 *
 * 纯数据 / 纯函数，无 React、无 DOM、无网络、无持久化；Node 测试可直接导入。
 * React 占位页在 `PageStubs.tsx` 单独导入，不从这里导出，避免 Node 测试读到 TSX。
 */
export type * from './types.ts'
export * from './catalog.ts'
export * from './fixtures.ts'
export * from './assets.ts'
export * from './notices.ts'
