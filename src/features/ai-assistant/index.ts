export {
  LocalAssistantProvider,
  useLocalAssistant,
  useAssistantPanelOpen,
  openAssistant,
  openSettingsGuide,
  getDefaultAssistantStore,
  type LocalAssistantProviderProps,
  type LocalAssistantHookResult,
} from './LocalAssistantProvider.tsx'
export {
  LocalAssistantPanel,
  type LocalAssistantPanelProps,
} from './LocalAssistantPanel.tsx'
export {
  selectAssistantView,
  describeFailure,
  describeService,
  type AssistantView,
  type FailureDescription,
  type ServicePresentation,
  type ConnectionNotice,
  type DisplayItem,
} from './presentation.ts'
export { LocalWorkbenchClient } from '../../services/local-workbench/client.ts'
export { LocalAssistantStore } from '../../services/local-workbench/store.ts'
export type { AssistantActions, AssistantState } from '../../services/local-workbench/store.ts'
