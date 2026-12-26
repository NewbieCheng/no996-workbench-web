/**
 * Host handoff payload builder and notification bridge shared by the restored
 * studio pages. Pure payload construction plus optional host calls only; no
 * network, model invocation or automatic sending.
 */
import type { StudioActions, StudioHandoff, StudioPageId, StudioPageProps } from '../../../types.ts'

export interface RestoredHandoffInput {
  readonly pageId: StudioPageId
  readonly methodId: string
  readonly title: string
  readonly draftText: string
  readonly context?: StudioPageProps['context']
  readonly items?: readonly { readonly id: string; readonly text: string }[]
  readonly selectedItemIds?: readonly string[]
  readonly targetItemId?: string | null
  readonly mode?: StudioHandoff['mode']
  /** Source Session already verified by the calling page; never guessed here. */
  readonly targetSessionId?: string | null
}

/** Build the existing host handoff payload without inventing execution data. */
export function buildRestoredHandoff(input: RestoredHandoffInput): StudioHandoff {
  const draftText = input.draftText.trim()
  return {
    kind: 'no996-studio-handoff',
    pageId: input.pageId,
    presetId: 'content-creation',
    methodId: input.methodId,
    mode: input.mode ?? 'generate',
    title: input.title,
    draftId: `restored-${input.pageId}`,
    version: 1,
    projectId: input.context?.projectId ?? null,
    spaceId: input.context?.spaceId ?? null,
    selectedItemIds: input.selectedItemIds ?? [],
    targetItemId: input.targetItemId ?? null,
    form: {
      topic: draftText,
      productRefId: '',
      productText: '',
      personaRefId: '',
      personaText: '',
      goal: '',
      platform: '',
      params: {},
    },
    items: input.items ?? [],
    draftText,
  }
}

export async function handoffDraft(
  actions: StudioActions | undefined,
  input: RestoredHandoffInput,
): Promise<boolean> {
  if (!actions?.bringToConversation) return false
  try {
    const targetSessionId = typeof input.targetSessionId === 'string' && input.targetSessionId.trim()
      ? input.targetSessionId.trim()
      : undefined
    const result = targetSessionId === undefined
      ? await actions.bringToConversation(buildRestoredHandoff(input))
      : await actions.bringToConversation(buildRestoredHandoff(input), { targetSessionId })
    return result !== false
  } catch {
    return false
  }
}

export function notify(
  actions: StudioActions | undefined,
  message: string,
  tone: 'info' | 'success' | 'warning' | 'error' | 'ok' = 'info',
): void {
  const hostTone: 'info' | 'success' | 'error' =
    tone === 'ok' ? 'success' : tone === 'warning' ? 'info' : tone
  try {
    actions?.notify?.(message, hostTone)
  } catch {
    // The host notification surface is optional.
  }
}
