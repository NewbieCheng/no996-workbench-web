/**
 * P4-19 插件准入：按空间核对包版本、启用、作用域、工具权限、适配与回执能力。
 */

import { CODEX_IMAGE_TOOL_NAME } from './codex-image-receipt.ts'
import {
  IMAGE_PRO_PAGES, IMAGE_PLUGIN_PACKAGE, IMAGE_PLUGIN_VERSION_RANGE,
  IMAGE_ADAPTER_CONTRACT_VERSION, IMAGE_RECEIPT_CONTRACT_VERSION,
} from './image-generation-contract.ts'

export type ImagePluginStatus = 'not-installed' | 'disabled' | 'native-only' | 'linked' | 'needs-review'
export interface ImagePluginToolObservation { readonly name: string; readonly available: boolean; readonly granted: boolean }
export interface ImagePluginAdapterObservation { readonly id: string; readonly version: string; readonly contractVersion: string; readonly supportedPages: readonly string[] }
export interface ImagePluginReceiptObservation {
  readonly parserVersion: string; readonly supportsAttachmentId: boolean; readonly supportsMediaType: boolean
  readonly supportsBytes: boolean; readonly supportsDimensions: boolean; readonly supportsOwnership: boolean
}
export interface ImagePluginObservation {
  readonly spaceId: string; readonly installed: boolean; readonly packageName: string; readonly packageVersion: string | null
  readonly enabled: boolean; readonly configScope: string | null; readonly tools: readonly ImagePluginToolObservation[]
  readonly adapter: ImagePluginAdapterObservation | null; readonly receipt: ImagePluginReceiptObservation | null
}
export interface ImagePluginAdmission {
  readonly spaceId: string; readonly status: ImagePluginStatus; readonly linked: boolean
  readonly nativeConversationAvailable: boolean; readonly newGenerationAllowed: boolean
  /** 停用/复核只禁止新调用，既有工程与交付引用不被删除或改写。 */
  readonly existingProjectsPreserved: true; readonly existingDeliveriesPreserved: true
  readonly fingerprint: string | null; readonly reasonCode: string; readonly reason: string
}

function parseSemver(raw: unknown): readonly [number, number, number] | null {
  if (typeof raw !== 'string') return null
  const m = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(raw.trim())
  if (!m) return null
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}
function semverAtLeast(v: readonly [number, number, number], min: readonly [number, number, number]): boolean {
  return v[0] !== min[0] ? v[0] > min[0] : v[1] !== min[1] ? v[1] > min[1] : v[2] >= min[2]
}
function semverBefore(v: readonly [number, number, number], max: readonly [number, number, number]): boolean {
  return v[0] !== max[0] ? v[0] < max[0] : v[1] !== max[1] ? v[1] < max[1] : v[2] < max[2]
}

/** 观察值规范化指纹；任何版本、作用域、权限、适配或回执能力变化都会改变指纹。 */
export function imagePluginFingerprint(observation: ImagePluginObservation): string {
  const tools = (Array.isArray(observation.tools) ? observation.tools : [])
    .map((tool) => ({ name: String(tool?.name ?? ''), available: tool?.available === true, granted: tool?.granted === true }))
    .sort((a, b) => `${a.name}|${a.available}|${a.granted}`.localeCompare(`${b.name}|${b.available}|${b.granted}`))
  const adapter = observation.adapter
    ? {
        id: String(observation.adapter.id ?? ''),
        version: String(observation.adapter.version ?? ''),
        contractVersion: String(observation.adapter.contractVersion ?? ''),
        supportedPages: [...(Array.isArray(observation.adapter.supportedPages) ? observation.adapter.supportedPages : [])].sort(),
      }
    : null
  const receipt = observation.receipt
    ? {
        parserVersion: String(observation.receipt.parserVersion ?? ''),
        supportsAttachmentId: observation.receipt.supportsAttachmentId === true,
        supportsMediaType: observation.receipt.supportsMediaType === true,
        supportsBytes: observation.receipt.supportsBytes === true,
        supportsDimensions: observation.receipt.supportsDimensions === true,
        supportsOwnership: observation.receipt.supportsOwnership === true,
      }
    : null
  return JSON.stringify({
    spaceId: typeof observation.spaceId === 'string' ? observation.spaceId.trim() : '',
    installed: observation.installed === true,
    packageName: String(observation.packageName ?? ''),
    packageVersion: observation.packageVersion ?? null,
    enabled: observation.enabled === true,
    configScope: observation.configScope ?? null,
    tools,
    adapter,
    receipt,
  })
}

/**
 * 按当前空间观察值判定准入。传入 previous 表示“上次已通过的准入”，用于升级/切空间/
 * 停用后重启用时强制返回 needs-review；不传 previous 即一次全新的核验。
 */
export function evaluateImagePluginAdmission(
  observation: ImagePluginObservation,
  previous?: ImagePluginAdmission | null,
): ImagePluginAdmission {
  const spaceId = typeof observation?.spaceId === 'string' ? observation.spaceId.trim() : ''
  const make = (
    status: ImagePluginStatus,
    reasonCode: string,
    reason: string,
    fingerprint: string | null,
    nativeConversationAvailable: boolean,
  ): ImagePluginAdmission =>
    Object.freeze({
      spaceId,
      status,
      linked: status === 'linked',
      nativeConversationAvailable,
      newGenerationAllowed: status === 'linked',
      existingProjectsPreserved: true,
      existingDeliveriesPreserved: true,
      fingerprint,
      reasonCode,
      reason,
    })
  if (!spaceId) return make('needs-review', 'INVALID_SPACE', '缺少所属空间，无法核验插件准入。', null, false)
  if (observation.installed !== true) {
    return make('not-installed', 'NOT_INSTALLED', '当前空间未安装官方生图插件。', null, false)
  }
  const fingerprint = imagePluginFingerprint(observation)
  if (observation.packageName !== IMAGE_PLUGIN_PACKAGE) {
    return make('needs-review', 'PACKAGE_MISMATCH', `当前插件不是 ${IMAGE_PLUGIN_PACKAGE}，需人工复核。`, fingerprint, false)
  }
  if (observation.enabled !== true) {
    return make('disabled', 'DISABLED', '插件已停用：只禁止新调用，保留原工程与交付引用。', fingerprint, false)
  }
  const tools = Array.isArray(observation.tools) ? observation.tools : []
  const tool = tools.find((candidate) => candidate?.name === CODEX_IMAGE_TOOL_NAME)
  const toolReady = tool?.available === true && tool?.granted === true
  const version = parseSemver(observation.packageVersion)
  if (!version || !semverAtLeast(version, [3, 4, 0]) || !semverBefore(version, [4, 0, 0])) {
    return make(
      'needs-review',
      'UNSUPPORTED_PLUGIN_VERSION',
      `插件版本 ${String(observation.packageVersion ?? '未知')} 不在已核验范围 ${IMAGE_PLUGIN_VERSION_RANGE.minInclusive}–<${IMAGE_PLUGIN_VERSION_RANGE.maxExclusive}，升级后需复核。`,
      fingerprint,
      toolReady,
    )
  }
  if (observation.configScope !== 'space') {
    return make('needs-review', 'CONFIG_SCOPE_NOT_SPACE', '配置作用域不是当前空间，可能跨空间串用，需复核。', fingerprint, toolReady)
  }
  if (!tool || tool.available !== true) {
    return make('needs-review', 'TOOL_UNAVAILABLE', `当前空间未提供实际工具 ${CODEX_IMAGE_TOOL_NAME}。`, fingerprint, false)
  }
  if (tool.granted !== true) {
    return make('needs-review', 'TOOL_NOT_GRANTED', `工具 ${CODEX_IMAGE_TOOL_NAME} 未获当前空间授权。`, fingerprint, false)
  }
  if (!observation.adapter) {
    return make('native-only', 'NO_ADAPTER', '仅原生可用：官方会话可直接使用，但未安装业务适配，不联动工作台。', fingerprint, true)
  }
  const adapter = observation.adapter
  const adapterPages = Array.isArray(adapter.supportedPages) ? adapter.supportedPages : []
  const adapterVersion = parseSemver(adapter.version)
  if (
    !String(adapter.id ?? '').trim() ||
    !adapterVersion ||
    adapter.contractVersion !== IMAGE_ADAPTER_CONTRACT_VERSION ||
    !IMAGE_PRO_PAGES.every((page) => adapterPages.includes(page))
  ) {
    return make('needs-review', 'ADAPTER_INCOMPATIBLE', '适配器标识、版本、合同或四专业页覆盖不匹配，需复核。', fingerprint, true)
  }
  if (!observation.receipt) {
    return make('native-only', 'NO_RECEIPT_CAPABILITY', '仅原生可用：缺少回执核验能力，不能登记工作台成品。', fingerprint, true)
  }
  const receipt = observation.receipt
  if (
    receipt.parserVersion !== IMAGE_RECEIPT_CONTRACT_VERSION ||
    receipt.supportsAttachmentId !== true ||
    receipt.supportsMediaType !== true ||
    receipt.supportsBytes !== true ||
    receipt.supportsDimensions !== true ||
    receipt.supportsOwnership !== true
  ) {
    return make('needs-review', 'RECEIPT_CAPABILITY_INCOMPLETE', '回执解析版本或附件核验能力不完整，需复核。', fingerprint, true)
  }
  if (previous) {
    if (previous.spaceId !== spaceId) {
      return make('needs-review', 'SPACE_CHANGED', '空间已切换，旧空间准入不能沿用，需重新核验。', fingerprint, true)
    }
    if (previous.status === 'disabled') {
      return make('needs-review', 'RE_ENABLED', '插件曾停用并重新启用，需重新核验后才能再次联动。', fingerprint, true)
    }
    if (previous.status !== 'linked') {
      return make('needs-review', 'PREVIOUS_NOT_LINKED', '上次准入未通过联动核验，需重新核验。', fingerprint, true)
    }
    if (previous.fingerprint !== fingerprint) {
      return make('needs-review', 'PLUGIN_STATE_CHANGED', '插件版本、作用域、权限、适配或回执能力已变化，需重新核验。', fingerprint, true)
    }
  }
  return make('linked', 'LINKED', '插件、工具权限、适配与回执能力均已核验，可联动四专业页单张入口。', fingerprint, true)
}

export interface ImagePluginAdmissionStore {
  /** 每个空间独立保存最近一次联动准入；变化后的首次核验返回 needs-review，再次核验才更新基线。 */
  verify(observation: ImagePluginObservation): ImagePluginAdmission
  get(spaceId: string): ImagePluginAdmission | null
}
export function createImagePluginAdmissionStore(): ImagePluginAdmissionStore {
  const approved = new Map<string, ImagePluginAdmission>()
  const pending = new Set<string>()
  return {
    verify(observation) {
      const spaceId = typeof observation?.spaceId === 'string' ? observation.spaceId.trim() : ''
      const fresh = evaluateImagePluginAdmission(observation)
      if (!spaceId) return fresh
      if (fresh.status === 'not-installed') {
        approved.delete(spaceId)
        pending.delete(spaceId)
        return fresh
      }
      if (fresh.status !== 'linked') {
        pending.add(spaceId)
        return fresh
      }
      const prior = approved.get(spaceId)
      if (prior && !pending.has(spaceId)) {
        const againstPrior = evaluateImagePluginAdmission(observation, prior)
        if (againstPrior.status !== 'linked') {
          pending.add(spaceId)
          return againstPrior
        }
      }
      approved.set(spaceId, fresh)
      pending.delete(spaceId)
      return fresh
    },
    get(spaceId) {
      return approved.get(spaceId) ?? null
    },
  }
}
