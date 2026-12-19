/**
 * UI-01 → UI-02..07 页面内容插接契约。
 *
 * 页面 owner 在自己目录下新增 `register.tsx`
 * （推荐 `src/features/super-workbench-pages/uiXX/register.tsx`），默认导出
 * `defineSuperPages([{ pageId, component }])` 即可；外壳用 Vite 的
 * `import.meta.glob` 自动发现，不需要改本文件或 model.ts。
 *
 * 本文件只有类型与纯函数，可被 Node 测试直接导入；不要在这里接触 DOM 或网络。
 */
import type { ComponentType } from 'react'
import {
  SUPER_PAGES,
  type SessionRef,
  type SpaceId,
  type SpaceState,
  type SuperCapability,
  type SuperPageDefinition,
  type SuperPageId,
  type WorkspaceRef,
} from './model.ts'
import { SUP_PREVIEW_CAPABILITIES } from './shell-model.ts'

export { SUP_PREVIEW_CAPABILITIES } from './shell-model.ts'

export interface SuperPageScope {
  readonly spaceId: SpaceId
  readonly spaceLabel: string
  readonly spaceState: SpaceState
  readonly workspaceRef: WorkspaceRef | null
  readonly workspaceLabel: string | null
  /** 预览不绑定真实会话，固定为 null。 */
  readonly sessionRef: SessionRef | null
}

export interface SuperPageAppearance {
  readonly dark: boolean
  readonly glow: boolean
}

export interface SuperAssistantControls {
  readonly open: boolean
  readonly expanded: boolean
  openPanel(): void
  closePanel(): void
  expand(): void
  restore(): void
}

/** 外壳注入给每个已注册页面组件的唯一 props。页面组件不得自行创建根、会话或全局监听。 */
export interface SuperPageProps {
  readonly page: SuperPageDefinition
  readonly scope: SuperPageScope
  readonly appearance: SuperPageAppearance
  /** 当前预览环境实际可用的能力；不是服务端授权，也不代表已接通真实业务。 */
  readonly capabilities: readonly SuperCapability[]
  /** 页面声明的额外能力中当前缺少的项；非空时外壳不会渲染该组件。 */
  readonly missingCapabilities: readonly SuperCapability[]
  /** 当前空间的共享草稿；右侧助手与页面编辑同一份内容。 */
  readonly draft: string
  setDraft(next: string | ((previous: string) => string)): void
  readonly assistant: SuperAssistantControls
  /** 只更新外壳的预览提示，不发送、不写库、不产生真实回执。 */
  notify(message: string): void
  /** 浮层挂载容器：portal 到这里，避免被圆角或滚动区域裁切。 */
  readonly overlayContainer: HTMLElement | null
  /** 恒为 true：所有内容均为离线预览样例。 */
  readonly preview: true
}

export type SuperPageComponent = ComponentType<SuperPageProps>

export interface SuperPageRegistration {
  readonly pageId: SuperPageId
  readonly component: SuperPageComponent
  /** 页面额外需要的能力；预览环境未授予时显示缺少能力说明而不是模拟成功。 */
  readonly requiredCapabilities?: readonly SuperCapability[]
}

export type SuperPageRegistrationList = readonly SuperPageRegistration[]

export interface SuperPageRegistrationModule {
  default?: SuperPageRegistrationList | SuperPageRegistration
  superPages?: SuperPageRegistrationList | SuperPageRegistration
}

/** 类型辅助：让 register.tsx 的默认导出保持字面量校验。 */
export function defineSuperPages(...registrations: SuperPageRegistration[]): SuperPageRegistration[] {
  return registrations
}

export interface SuperPageRegistry {
  readonly byPageId: ReadonlyMap<SuperPageId, SuperPageRegistration>
  readonly issues: readonly string[]
}

function entriesOf(value: SuperPageRegistrationModule): SuperPageRegistrationList {
  const candidate = value.superPages ?? value.default
  if (!candidate) return []
  return Array.isArray(candidate) ? candidate : [candidate as SuperPageRegistration]
}

/**
 * 汇总所有 owner 的注册模块。未知页面、重复注册、以及试图占用外壳自带的 index
 * 都记为 issue 并忽略，不让单个 owner 破坏整个壳。
 */
export function collectSuperPageRegistrations(modules: Record<string, unknown>): SuperPageRegistry {
  const known = new Set<string>(SUPER_PAGES.map((page) => page.id))
  const byPageId = new Map<SuperPageId, SuperPageRegistration>()
  const issues: string[] = []
  for (const [source, raw] of Object.entries(modules)) {
    if (!raw || typeof raw !== 'object') {
      issues.push(`${source}: 注册模块必须导出页面数组`)
      continue
    }
    const entries = entriesOf(raw as SuperPageRegistrationModule)
    if (entries.length === 0) {
      issues.push(`${source}: 未导出 superPages 或默认页面数组`)
      continue
    }
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object' || typeof entry.pageId !== 'string') {
        issues.push(`${source}: 页面注册缺少 pageId`)
        continue
      }
      if (entry.pageId === 'index') {
        issues.push(`${source}: index 由外壳自带，页面 owner 不能注册`)
        continue
      }
      if (!known.has(entry.pageId)) {
        issues.push(`${source}: 未知页面 ${entry.pageId}`)
        continue
      }
      const component = entry.component as unknown
      const componentOk = typeof component === 'function'
        || (typeof component === 'object' && component !== null)
      if (!componentOk) {
        issues.push(`${source}: 页面 ${entry.pageId} 缺少可渲染的 component`)
        continue
      }
      if (byPageId.has(entry.pageId)) {
        issues.push(`${source}: 页面 ${entry.pageId} 被重复注册，已忽略后一项`)
        continue
      }
      byPageId.set(entry.pageId, entry)
    }
  }
  return { byPageId, issues }
}

export type SuperPageContent =
  | { readonly kind: 'placeholder' }
  | { readonly kind: 'missing-capabilities'; readonly registration: SuperPageRegistration; readonly missing: readonly SuperCapability[] }
  | { readonly kind: 'registered'; readonly registration: SuperPageRegistration }

export function findMissingCapabilities(
  page: SuperPageDefinition,
  registration: SuperPageRegistration | null,
  granted: readonly SuperCapability[] = SUP_PREVIEW_CAPABILITIES,
): SuperCapability[] {
  const grantedSet = new Set<SuperCapability>(granted)
  const required = new Set<SuperCapability>([
    ...page.requiredCapabilities,
    ...(registration?.requiredCapabilities ?? []),
  ])
  return [...required].filter((capability) => !grantedSet.has(capability))
}

/** 决定一个页面 id 渲染什么：已注册组件、缺少能力说明，或诚实的未迁入占位。 */
export function resolveSuperPageContent(
  page: SuperPageDefinition,
  registry: SuperPageRegistry,
  granted: readonly SuperCapability[] = SUP_PREVIEW_CAPABILITIES,
): SuperPageContent {
  if (page.id === 'index') return { kind: 'placeholder' }
  const registration = registry.byPageId.get(page.id) ?? null
  if (!registration) return { kind: 'placeholder' }
  const missing = findMissingCapabilities(page, registration, granted)
  if (missing.length > 0) return { kind: 'missing-capabilities', registration, missing }
  return { kind: 'registered', registration }
}
