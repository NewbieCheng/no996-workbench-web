import type { MutableRefObject } from 'react'
import type { EditorState } from './model'
import type { KnowledgeCategory } from '../overview-model'
import type { Tab } from './sidebar-runtime'
import type { UiMode } from '../../../../../shared/workbench-ui/client/ui-mode'

export interface UseKnowledgeEditorOptions {
  aliveRef: MutableRefObject<boolean>
  genRef: MutableRefObject<number>
  metaRef: MutableRefObject<any>
  editorRef: MutableRefObject<EditorState | null>
  openDocSeqRef: MutableRefObject<number>
  savingRef: MutableRefObject<boolean>
  busyRef: MutableRefObject<boolean>
  queryRef: MutableRefObject<string>
  includeArchiveRef: MutableRefObject<boolean>
  searchSeqRef: MutableRefObject<number>
  newProjectRef: MutableRefObject<{ name: string; category: string; owner: string; goal: string; next: string }>
  tabRef: MutableRefObject<Tab>
  revRef: MutableRefObject<number>
  userInteractedRef: MutableRefObject<boolean>
  expanding: boolean
  uiMode: UiMode
  newDocDir: string
  newDocName: string
  newFolderParent: string
  newFolderName: string
  setTab: (tab: Tab) => void
  setMobileDetail: (value: boolean) => void
  setError: (value: string | null) => void
  setNotice: (value: string | null) => void
  setSaveError: (value: string | null) => void
  setEditorNotice: (value: string | null) => void
  setEditor: (value: EditorState | null) => void
  setSelectedProjectId: (value: string | null) => void
  setSettingsOpen: (value: boolean) => void
  setSaving: (value: boolean) => void
  setShowNewDoc: (value: boolean) => void
  setNewDocName: (value: string) => void
  setBusy: (value: boolean) => void
  setShowNewFolder: (value: boolean) => void
  setNewFolderName: (value: string) => void
  setNewFolderParent: (value: string) => void
  setNewProject: (value: any) => void
  setShowNewProject: (value: boolean) => void
  setDeliveryPick: (updater: (prev: Record<string, string>) => Record<string, string>) => void
  setResults: (value: any[] | null) => void
  setSearching: (value: boolean) => void
  setSyncError: (value: string | null) => void
  setExpanding: (value: boolean) => void
  setReconfiguring: (value: boolean) => void
  setShowSetup: (value: boolean) => void
  setCategoryFilter: (value: KnowledgeCategory) => void
  runSearchRef: MutableRefObject<(() => Promise<void>) | null>
  reloadAll: (reason?: string) => Promise<void>
}

export interface KnowledgeEditorActions {
  openDoc: (rel: string) => Promise<void>
  reloadDoc: () => Promise<void>
  handleOpFailure: (e: unknown) => void
  saveDoc: () => Promise<void>
  createDoc: () => Promise<void>
  createFolder: () => Promise<void>
  openNewFolderDialog: () => void
  moveDoc: (rel: string, toDir: string, newName?: string) => Promise<boolean>
  deleteDoc: (rel: string) => Promise<void>
  createProject: () => Promise<void>
  setDelivery: (projectId: string, rel: string) => Promise<void>
  runSearch: (includeOverride?: boolean, queryOverride?: string) => Promise<void>
  syncNow: () => Promise<void>
  expandSubdirs: () => Promise<void>
  handleSetupDone: (result: any) => Promise<void>
  switchTab: (next: Tab) => boolean
}
