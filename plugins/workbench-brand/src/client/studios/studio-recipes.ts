/** Display metadata only. Execution is exclusively bound by actionId. */
import { studioPage, STUDIO_ACTIONS, CAPABILITY_ROUTES } from '../../../../../shared/studio-actions.ts'
import type { StudioPageId } from './types.ts'

export function getStudioRecipe(pageId:StudioPageId) {
  const action=STUDIO_ACTIONS.find(item=>item.pageId===pageId && item.kind==='skill-ai')
  if (action?.kind!=='skill-ai') throw Error('未注册的创作页面')
  return {
    pageId, label:studioPage(pageId).label, presetId:CAPABILITY_ROUTES[action.capability].presetId,
    presetLabel:'文本创作', estimatedRange:'约 10–60 秒',
  }
}
