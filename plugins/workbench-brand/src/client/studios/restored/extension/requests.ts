/**
 * 采集与素材页的两类显式请求构造：官方 AI 文本整理与「仅带到 AI 对话」素材引用。
 *
 * 两者都只接收显式勾选的素材引用，不读取教程步骤、不采集、不上传、不发布。
 */
import type { StudioExecutionInput } from '../../types.ts'
import type { ExtensionDraft } from './options.ts'
import { clampLimit, platformNameOf } from './options.ts'
import { materialTextOf, type MaterialEntry } from './materials.ts'

export interface OrganizeRequestArgs {
  readonly draft: ExtensionDraft
  readonly chosen: readonly MaterialEntry[]
  readonly projectName: string
  readonly projectId: string | null
  readonly spaceId: string | null
}

export interface OrganizeRequest {
  readonly actionId: 'extension:generate' | 'extension:rewrite'
  readonly input: StudioExecutionInput
}

/** Build the official text-organize request; tutorial/grid/list state never enters it. */
export function buildOrganizeRequest(args: OrganizeRequestArgs): OrganizeRequest {
  const { draft, chosen, projectName, projectId, spaceId } = args
  const platformName = platformNameOf(draft.platform)
  const selectedText = chosen
    .map((entry) => `- ${materialTextOf(entry).replace(/[\r\n]+/g, ' ')}`)
    .join('\n')
  const previousText = draft.organizedText.trim()
  const actionId: OrganizeRequest['actionId'] = previousText ? 'extension:rewrite' : 'extension:generate'
  const params: Record<string, string> = {
    captureMode: draft.captureMode,
    platform: platformName,
    keyword: draft.keyword.trim(),
    limit: String(clampLimit(draft.limitInput)),
    strategy: draft.strategy,
    sortType: draft.sortType,
    publishTime: draft.publishTime,
    minLikes: draft.minLikes,
    minComments: draft.minComments,
    links: draft.urlInput.trim(),
    selectedMaterials: selectedText,
    query: draft.query.trim(),
    projectName,
  }
  const goalLabelText = '素材引用文本整理（仅文本）'
  const form = {
    topic: draft.keyword.trim() || chosen.map((entry) => entry.label).join('、') || '素材整理',
    productRefId: '',
    productText: '',
    personaRefId: '',
    personaText: '',
    goal: goalLabelText,
    platform: platformName,
    params,
  }
  const input: StudioExecutionInput = {
    pageId: 'extension',
    actionId,
    methodId: 'extension',
    mode: previousText ? 'rewrite' : 'generate',
    form,
    product: null,
    persona: null,
    ...(chosen.length > 0 ? { materials: chosen.map((entry) => entry.ref) } : {}),
    goal: 'organize-materials',
    goalLabel: goalLabelText,
    platform: platformName,
    params,
    projectId,
    spaceId,
    ...(previousText ? { targetItemId: 'extension:organized', targetText: previousText } : {}),
  }
  return { actionId, input }
}

export interface MaterialHandoffPayload {
  readonly draftText: string
  readonly items: readonly { readonly id: string; readonly text: string }[]
  readonly selectedItemIds: readonly string[]
}

/** Build the explicit reference handoff; only the chosen entries are listed. */
export function buildMaterialHandoff(chosen: readonly MaterialEntry[]): MaterialHandoffPayload {
  const draftText = [
    `素材引用清单（来自「采集与素材」页，仅包含显式勾选的 ${chosen.length} 条）：`,
    ...chosen.map((entry) => `- ${materialTextOf(entry)}`),
  ].join('\n')
  return {
    draftText,
    items: chosen.map((entry) => ({ id: entry.key, text: materialTextOf(entry) })),
    selectedItemIds: chosen.map((entry) => entry.key),
  }
}
