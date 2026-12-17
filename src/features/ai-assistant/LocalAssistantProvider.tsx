import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { LocalWorkbenchClient } from '../../services/local-workbench/client.ts'
import {
  LocalAssistantStore,
  type AssistantActions,
  type AssistantState,
} from '../../services/local-workbench/store.ts'

const AssistantContext = createContext<LocalAssistantStore | null>(null)

let defaultStore: LocalAssistantStore | null = null

/** 默认模块级单例：壳层的 openAssistant/openSettingsGuide 与默认 Provider 共享它。 */
export function getDefaultAssistantStore(): LocalAssistantStore {
  if (!defaultStore) defaultStore = new LocalAssistantStore(new LocalWorkbenchClient())
  return defaultStore
}

/** 打开右侧抽屉，把 draft 作为当次输入建议写入输入框；不自动发送。 */
export function openAssistant(options?: { draft?: string }): void {
  getDefaultAssistantStore().openPanel(options)
}

/** 打开只读设置说明（真实来源/模型/状态 + 原生设置入口/命令）。 */
export function openSettingsGuide(): void {
  getDefaultAssistantStore().openSettings()
}

export interface LocalAssistantProviderProps {
  children?: ReactNode
  /** 测试或个性化注入；默认使用同源相对 /local/v1 客户端。 */
  client?: LocalWorkbenchClient
  store?: LocalAssistantStore
}

/**
 * 对话状态 Provider：不依赖路由 Hook，可放在 BrowserRouter 内或外。
 * 挂载时激活（读取 #bootstrap 授权、取状态、订阅快照）；卸载只清理本页连接，
 * 不停止服务端正在生成的轮次。
 */
export function LocalAssistantProvider({ children, client, store }: LocalAssistantProviderProps) {
  const injectedStoreRef = useRef<LocalAssistantStore | null>(null)
  if (!store && client && injectedStoreRef.current === null) {
    injectedStoreRef.current = new LocalAssistantStore(client)
  }
  const activeStore = store ?? (client ? injectedStoreRef.current! : getDefaultAssistantStore())

  useEffect(() => {
    activeStore.activate()
    return () => {
      activeStore.deactivate()
    }
  }, [activeStore])

  return <AssistantContext.Provider value={activeStore}>{children}</AssistantContext.Provider>
}

export interface LocalAssistantHookResult {
  state: AssistantState
  actions: AssistantActions
  store: LocalAssistantStore
}

export function useLocalAssistant(): LocalAssistantHookResult {
  const store = useContext(AssistantContext)
  if (!store) {
    throw new Error('useLocalAssistant 必须在 LocalAssistantProvider 子树内使用')
  }
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const result = useMemo(
    () => ({ state, actions: store.actions, store }),
    [state, store],
  )
  return result
}

/** 壳层只读订阅面板开合（用于收起总控台草稿区的重复入口）。 */
export function useAssistantPanelOpen(): boolean {
  const store = useContext(AssistantContext)
  if (!store) {
    throw new Error('useAssistantPanelOpen 必须在 LocalAssistantProvider 子树内使用')
  }
  return useSyncExternalStore(
    store.subscribe,
    () => store.getState().panelOpen,
    () => store.getState().panelOpen,
  )
}

export { AssistantContext }
