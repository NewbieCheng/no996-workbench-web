import type {
  CreateConversationResult,
  EventFrame,
  Failure,
  Receipt,
  Snapshot,
  Status,
} from '../../../shared/workbench-contract.ts'
import type {
  ConversationListResponse,
  ConversationMutationResponse,
  ConversationSummary,
} from '../../../shared/conversation-contract.ts'
import type { LocalWorkbenchClient } from './client.ts'
import { asLocalApiError, fallbackFailure, toFailure } from './errors.ts'
import {
  IDLE_CONNECTION,
  LocalEventsSubscriber,
  defaultTimers,
  type ConnectionState,
  type TimerApi,
} from './events.ts'
import { createRequestId, validateInputText } from './input.ts'
import {
  applyEventFrame,
  applyReceipt,
  applySnapshot,
  createProjection,
  isActiveRunState,
  isTerminalRunState,
  type ProjectionState,
} from './state.ts'

export type BootState = 'idle' | 'loading' | 'ready' | 'error'

export interface PendingTurn {
  conversationId: string | null
  requestId: string
  text: string
  runId: string | null
}

export interface UncertainTurn {
  conversationId: string
  requestId: string
  text: string
}

export interface AssistantState {
  panelOpen: boolean
  settingsOpen: boolean
  /** 每次打开面板/要求聚焦自增，视图据此安全聚焦输入框。 */
  focusRequest: number
  draft: string
  inputError: string | null
  boot: BootState
  bootError: Failure | null
  status: Status | null
  statusError: Failure | null
  statusLoading: boolean
  conversationId: string | null
  projection: ProjectionState
  connection: ConnectionState
  pending: PendingTurn | null
  turnPending: boolean
  conversationPending: boolean
  stopPending: boolean
  error: Failure | null
  /** 失败时可一键填回输入框的原输入（不自动发送）。 */
  retryText: string | null
  uncertain: UncertainTurn | null
  /** Real persisted conversation directory; empty when the endpoint is unavailable. */
  conversations: ConversationSummary[]
  conversationsLoading: boolean
  conversationsError: Failure | null
  showHistory: boolean
  /** In-memory drafts keyed by conversation id (or "new" before the first send). */
  conversationDrafts: Record<string, string>
}

export interface LocalAssistantStoreOptions {
  timers?: TimerApi
  createId?: () => string
}

export interface AssistantActions {
  openPanel(options?: { draft?: string }): void
  closePanel(): void
  openSettings(): void
  closeSettings(): void
  setDraft(text: string): void
  send(): Promise<void>
  stop(): Promise<void>
  newConversation(): Promise<void>
  refreshStatus(): Promise<void>
  refreshConversation(): Promise<void>
  manualReconnect(): Promise<void>
  fillRetryText(): void
  dismissError(): void
  loadConversations(includeArchived?: boolean): Promise<void>
  selectConversation(conversationId: string): Promise<void>
  renameConversation(conversationId: string, title: string): Promise<void>
  archiveConversation(conversationId: string, archived: boolean): Promise<void>
  setShowHistory(show: boolean): void
}

const INITIAL_STATE: AssistantState = {
  panelOpen: false,
  settingsOpen: false,
  focusRequest: 0,
  draft: '',
  inputError: null,
  boot: 'idle',
  bootError: null,
  status: null,
  statusError: null,
  statusLoading: false,
  conversationId: null,
  projection: createProjection(),
  connection: IDLE_CONNECTION,
  pending: null,
  turnPending: false,
  conversationPending: false,
  stopPending: false,
  error: null,
  retryText: null,
  uncertain: null,
  conversations: [],
  conversationsLoading: false,
  conversationsError: null,
  showHistory: false,
  conversationDrafts: {},
}

const MAX_STARTING_POLLS = 10

/**
 * 对话状态控制器：把同源客户端、快照投影、事件订阅、发送/停止/新对话
 * 与错误恢复收拢到可订阅的单一状态；React 只消费此状态，不直接访问网络。
 */
export class LocalAssistantStore {
  readonly actions: AssistantActions
  private readonly client: LocalWorkbenchClient
  private readonly timers: TimerApi
  private readonly createId: () => string
  private readonly listeners = new Set<() => void>()
  private readonly subscriber: LocalEventsSubscriber
  private state: AssistantState = INITIAL_STATE
  private active = false
  private lifecycleEpoch = 0
  private conversationEpoch = 0
  private statusRequestSeq = 0
  private conversationsRequestSeq = 0
  private statusTimer: unknown = null
  private startingPolls = 0

  constructor(client: LocalWorkbenchClient, options: LocalAssistantStoreOptions = {}) {
    this.client = client
    this.timers = options.timers ?? defaultTimers
    this.createId = options.createId ?? createRequestId
    const channel = {
      createEventTicket: (conversationId: string, signal?: AbortSignal) =>
        this.client.createEventTicket(conversationId, signal),
      getEventsUrl: () => this.client.getEventsUrl(),
      openWebSocket: (url: string) => this.client.openWebSocket(url),
    }
    this.subscriber = new LocalEventsSubscriber(
      channel,
      {
        onFrame: (frame) => this.handleFrame(frame),
        onResync: () => {
          void this.resyncFromSnapshot(false)
        },
        onConnectionChange: (connection) => this.handleConnectionChange(connection),
      },
      this.timers,
    )
    this.actions = {
      openPanel: (options) => this.openPanel(options),
      closePanel: () => this.closePanel(),
      openSettings: () => this.openSettings(),
      closeSettings: () => this.closeSettings(),
      setDraft: (text) => this.setDraft(text),
      send: () => this.send(),
      stop: () => this.stop(),
      newConversation: () => this.newConversation(),
      refreshStatus: () => this.refreshStatus(),
      refreshConversation: () => this.refreshConversation(),
      manualReconnect: () => this.manualReconnect(),
      fillRetryText: () => this.fillRetryText(),
      dismissError: () => this.dismissError(),
      loadConversations: (includeArchived) => this.loadConversations(includeArchived),
      selectConversation: (conversationId) => this.selectConversation(conversationId),
      renameConversation: (conversationId, title) => this.renameConversation(conversationId, title),
      archiveConversation: (conversationId, archived) => this.archiveConversation(conversationId, archived),
      setShowHistory: (show) => this.setShowHistory(show),
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getState = (): AssistantState => this.state

  /** The single same-origin client owned by this store; feature pages reuse it. */
  getClient(): LocalWorkbenchClient {
    return this.client
  }

  private patch(patch: Partial<AssistantState>): void {
    this.state = { ...this.state, ...patch }
    for (const listener of Array.from(this.listeners)) listener()
  }

  /** Provider 挂载时调用；可被 StrictMode/重新挂载重复调用。 */
  activate(): void {
    if (this.active) return
    this.active = true
    const epoch = ++this.lifecycleEpoch
    void this.runBoot(epoch)
  }

  /** Provider 卸载/抽屉隐藏时清理连接与计时器；绝不停止服务端运行中的轮次。 */
  deactivate(): void {
    if (!this.active) return
    this.active = false
    this.lifecycleEpoch += 1
    this.conversationEpoch += 1
    this.statusRequestSeq += 1
    this.clearStatusTimer()
    this.subscriber.close()
    this.patch({
      pending: null,
      turnPending: false,
      conversationPending: false,
      stopPending: false,
      statusLoading: false,
      conversationsLoading: false,
      showHistory: false,
      connection: { ...IDLE_CONNECTION },
    })
  }

  private isLifecycle(epoch: number): boolean {
    return this.active && epoch === this.lifecycleEpoch
  }

  private clearStatusTimer(): void {
    if (this.statusTimer !== null) {
      this.timers.clearTimeout(this.statusTimer)
      this.statusTimer = null
    }
  }

  private async runBoot(epoch: number): Promise<void> {
    this.patch({ boot: 'loading', bootError: null })
    try {
      await this.client.bootstrapFromLocation()
    } catch (error) {
      if (!this.isLifecycle(epoch)) return
      const failure = toFailure(error)
      this.patch({
        boot: 'error',
        bootError: failure,
        statusError: failure,
        statusLoading: false,
        connection: {
          phase: failure.code === 'LOCAL_AUTH_REQUIRED' ? 'auth-required' : 'offline',
          attempt: 0,
          nextRetryMs: null,
          failure,
          conversationId: null,
        },
      })
      return
    }
    if (!this.isLifecycle(epoch)) return
    await this.refreshStatusInternal(epoch)
  }

  async refreshStatus(): Promise<void> {
    if (!this.active) return
    if (this.state.statusLoading) return
    await this.refreshStatusInternal(this.lifecycleEpoch)
  }

  private async refreshStatusInternal(lifecycle: number): Promise<void> {
    if (!this.isLifecycle(lifecycle)) return
    this.clearStatusTimer()
    const requestSeq = ++this.statusRequestSeq
    this.patch({ statusLoading: true })
    let status: Status
    try {
      status = await this.client.getStatus()
    } catch (error) {
      if (!this.isLifecycle(lifecycle) || requestSeq !== this.statusRequestSeq) return
      const failure = toFailure(error)
      const auth = failure.code === 'LOCAL_AUTH_REQUIRED' || failure.code === 'ORIGIN_DENIED'
      const connection: ConnectionState = auth
        ? {
            phase: 'auth-required',
            attempt: 0,
            nextRetryMs: null,
            failure,
            conversationId: this.state.conversationId,
          }
        : {
            phase: 'offline',
            attempt: 0,
            nextRetryMs: null,
            failure,
            conversationId: this.state.conversationId,
          }
      const keepConnection = !auth && this.state.connection.phase === 'live'
      this.patch({
        statusLoading: false,
        statusError: failure,
        boot: this.state.status ? 'ready' : 'error',
        bootError: this.state.status ? null : failure,
        connection: keepConnection ? this.state.connection : connection,
      })
      return
    }
    if (!this.isLifecycle(lifecycle) || requestSeq !== this.statusRequestSeq) return
    this.patch({
      status,
      statusError: null,
      statusLoading: false,
      boot: 'ready',
      bootError: null,
    })
    if (status.state === 'starting') {
      if (this.startingPolls < MAX_STARTING_POLLS) {
        this.startingPolls += 1
        this.statusTimer = this.timers.setTimeout(() => {
          this.statusTimer = null
          if (this.isLifecycle(lifecycle)) void this.refreshStatusInternal(lifecycle)
        }, 1_000)
      }
    } else {
      this.startingPolls = 0
    }

    const currentConversationId = status.currentConversationId
    if (currentConversationId) {
      if (this.state.conversationId !== currentConversationId) {
        await this.loadConversationInternal(currentConversationId, lifecycle)
      } else if (!this.isSubscriptionHealthy()) {
        await this.loadConversationInternal(currentConversationId, lifecycle)
      }
    }
    void this.loadConversations()
  }

  private isSubscriptionHealthy(): boolean {
    const connection = this.state.connection
    if (connection.conversationId !== this.state.conversationId) return false
    return connection.phase === 'live' || connection.phase === 'connecting' || connection.phase === 'reconnecting'
  }

  private async loadConversationInternal(conversationId: string, lifecycle: number): Promise<void> {
    const convEpoch = ++this.conversationEpoch
    if (this.state.conversationId !== conversationId) {
      this.subscriber.close()
      this.patch({
        conversationId,
        projection: createProjection(conversationId),
        pending: null,
        error: null,
        uncertain: null,
        retryText: null,
      })
    }
    try {
      const snapshot = await this.client.getSnapshot(conversationId)
      if (
        !this.isLifecycle(lifecycle) ||
        convEpoch !== this.conversationEpoch ||
        this.state.conversationId !== conversationId
      ) {
        return
      }
      this.adoptSnapshot(snapshot, true)
    } catch (error) {
      if (
        !this.isLifecycle(lifecycle) ||
        convEpoch !== this.conversationEpoch ||
        this.state.conversationId !== conversationId
      ) {
        return
      }
      const failure = toFailure(error)
      const auth = failure.code === 'LOCAL_AUTH_REQUIRED' || failure.code === 'ORIGIN_DENIED'
      this.patch({
        error: failure,
        ...(auth
          ? {
              statusError: failure,
              connection: {
                phase: 'auth-required' as const,
                attempt: 0,
                nextRetryMs: null,
                failure,
                conversationId,
              },
            }
          : {
              connection: {
                phase: 'offline' as const,
                attempt: 0,
                nextRetryMs: null,
                failure,
                conversationId,
              },
            }),
      })
    }
  }

  private adoptSnapshot(snapshot: Snapshot, subscribe: boolean): void {
    const projection = applySnapshot(snapshot)
    const patch: Partial<AssistantState> = {
      conversationId: snapshot.conversationId,
      projection,
      error: null,
      statusError: this.state.statusError?.code === 'LOCAL_AUTH_REQUIRED' ? null : this.state.statusError,
    }
    const pending = this.state.pending
    if (
      pending &&
      (snapshot.latestRun?.requestId === pending.requestId ||
        (pending.runId !== null && snapshot.messages.some((m) => m.runId === pending.runId)))
    ) {
      patch.pending = null
    }
    const uncertain = this.state.uncertain
    if (uncertain && snapshot.latestRun?.requestId === uncertain.requestId) {
      patch.uncertain = null
      patch.retryText = null
      patch.error = null
    }
    this.patch(patch)
    if (subscribe) this.subscriber.subscribe(snapshot.conversationId, snapshot.lastSeq)
  }

  private handleConnectionChange(connection: ConnectionState): void {
    if (connection.phase === 'idle') {
      this.patch({ connection })
      return
    }
    if (connection.conversationId && connection.conversationId !== this.state.conversationId) return
    this.patch({ connection })
  }

  private handleFrame(frame: EventFrame): 'ok' | 'resync' {
    if (!this.active || frame.conversationId !== this.state.conversationId) return 'ok'
    const result = applyEventFrame(this.state.projection, frame)
    if (result.effect === 'ignored') return 'ok'
    if (result.effect === 'resync') return 'resync'
    const patch: Partial<AssistantState> = { projection: result.state }
    const pending = this.state.pending
    if (
      pending &&
      (pending.runId === frame.runId || (pending.runId === null && pending.requestId === frame.requestId))
    ) {
      patch.pending = null
    }
    if (this.state.uncertain && this.state.uncertain.requestId === frame.requestId) {
      patch.uncertain = null
      patch.retryText = null
      patch.error = null
    }
    this.patch(patch)
    if (
      frame.type === 'completed'
      || frame.type === 'failed'
      || frame.type === 'unknown'
      || frame.type === 'stopped'
    ) {
      // 目录里的 activeRunId 也要在终态后重读，否则总控台会以为会话仍在回复而锁住“发给总管”。
      void this.loadConversations()
    }
    return 'ok'
  }

  private async resyncFromSnapshot(manual: boolean): Promise<void> {
    const conversationId = this.state.conversationId
    if (!conversationId) {
      if (manual) await this.refreshStatus()
      return
    }
    const lifecycle = this.lifecycleEpoch
    const convEpoch = this.conversationEpoch
    if (manual) {
      this.patch({
        error: null,
        connection: {
          ...this.state.connection,
          phase: 'connecting',
          attempt: 0,
          nextRetryMs: null,
          failure: null,
          conversationId,
        },
      })
    }
    try {
      const snapshot = await this.client.getSnapshot(conversationId)
      if (
        !this.isLifecycle(lifecycle) ||
        convEpoch !== this.conversationEpoch ||
        this.state.conversationId !== conversationId
      ) {
        return
      }
      this.adoptSnapshot(snapshot, true)
    } catch (error) {
      if (
        !this.isLifecycle(lifecycle) ||
        convEpoch !== this.conversationEpoch ||
        this.state.conversationId !== conversationId
      ) {
        return
      }
      const failure = toFailure(error)
      const auth = failure.code === 'LOCAL_AUTH_REQUIRED' || failure.code === 'ORIGIN_DENIED'
      const viewFailure = auth
        ? failure
        : { ...failure, message: '重新读取会话状态失败，请手动重新连接。', action: 'reconnect' as const }
      this.patch({
        error: viewFailure,
        ...(auth ? { statusError: failure } : {}),
        connection: {
          phase: auth ? 'auth-required' : 'offline',
          attempt: 0,
          nextRetryMs: null,
          failure: viewFailure,
          conversationId,
        },
      })
    }
  }

  async refreshConversation(): Promise<void> {
    if (!this.active) return
    await this.resyncFromSnapshot(true)
  }

  async manualReconnect(): Promise<void> {
    if (!this.active) return
    if (this.state.conversationId) await this.resyncFromSnapshot(true)
    else await this.refreshStatus()
  }

  openPanel(options?: { draft?: string }): void {
    const patch: Partial<AssistantState> = {
      panelOpen: true,
      focusRequest: this.state.focusRequest + 1,
      inputError: null,
    }
    if (typeof options?.draft === 'string' && options.draft !== '') {
      patch.draft = options.draft
      patch.conversationDrafts = {
        ...this.state.conversationDrafts,
        [this.state.conversationId ?? 'new']: options.draft,
      }
    }
    this.patch(patch)
  }

  closePanel(): void {
    if (!this.state.panelOpen) return
    this.patch({ panelOpen: false, showHistory: false })
  }

  openSettings(): void {
    this.patch({ settingsOpen: true })
  }

  closeSettings(): void {
    if (!this.state.settingsOpen) return
    this.patch({ settingsOpen: false })
  }

  private hasDirectoryClient(): boolean {
    return typeof (this.client as unknown as { listConversations?: unknown }).listConversations === 'function'
  }

  setShowHistory(show: boolean): void {
    if (this.state.showHistory === show) return
    this.patch({ showHistory: show })
  }

  async loadConversations(includeArchived = true): Promise<void> {
    if (!this.hasDirectoryClient()) return
    const seq = ++this.conversationsRequestSeq
    const lifecycle = this.lifecycleEpoch
    this.patch({ conversationsLoading: true, conversationsError: null })
    try {
      const response: ConversationListResponse = await this.client.listConversations({ includeArchived })
      if (!this.isLifecycle(lifecycle) || seq !== this.conversationsRequestSeq) return
      this.patch({
        conversations: response.items,
        conversationsLoading: false,
        conversationsError: null,
      })
    } catch (error) {
      if (!this.isLifecycle(lifecycle) || seq !== this.conversationsRequestSeq) return
      this.patch({ conversationsLoading: false, conversationsError: toFailure(error) })
    }
  }

  async selectConversation(conversationId: string): Promise<void> {
    if (!this.active || !this.hasDirectoryClient()) return
    if (conversationId === this.state.conversationId) {
      this.patch({ showHistory: false, conversationsError: null })
      return
    }
    if (this.isBusy()) {
      this.patch({
        conversationsError: {
          ...fallbackFailure('BUSY'),
          message: '当前还有进行中的回复，请先等待完成或停止，再切换会话。',
        },
      })
      return
    }
    const item = this.state.conversations.find((candidate) => candidate.conversationId === conversationId)
    if (!item) return
    if (item.archived) {
      this.patch({
        conversationsError: {
          ...fallbackFailure('INVALID_INPUT'),
          message: '归档会话需先取消归档才能切换。',
        },
      })
      return
    }
    const lifecycle = this.lifecycleEpoch
    const previousId = this.state.conversationId
    try {
      const result: ConversationMutationResponse = await this.client.selectConversation(conversationId, {
        requestId: this.createId(),
        expectedVersion: item.metadataVersion,
      })
      if (!this.isLifecycle(lifecycle)) return
      const drafts = {
        ...this.state.conversationDrafts,
        [previousId ?? 'new']: this.state.draft,
      }
      this.switchToEmptyConversation(conversationId)
      this.patch({
        draft: drafts[conversationId] ?? '',
        conversationDrafts: drafts,
        conversations: this.state.conversations.map((candidate) =>
          candidate.conversationId === conversationId ? result.item : candidate,
        ),
        conversationsError: null,
        showHistory: false,
        status: this.state.status
          ? { ...this.state.status, currentConversationId: result.currentConversationId ?? conversationId }
          : null,
      })
      await this.loadConversationInternal(conversationId, lifecycle)
    } catch (error) {
      if (!this.isLifecycle(lifecycle)) return
      this.patch({ conversationsError: toFailure(error) })
    }
  }

  async renameConversation(conversationId: string, title: string): Promise<void> {
    if (!this.active || !this.hasDirectoryClient()) return
    const item = this.state.conversations.find((candidate) => candidate.conversationId === conversationId)
    if (!item) return
    const lifecycle = this.lifecycleEpoch
    try {
      const result: ConversationMutationResponse = await this.client.renameConversation(conversationId, {
        requestId: this.createId(),
        expectedVersion: item.metadataVersion,
        title,
      })
      if (!this.isLifecycle(lifecycle)) return
      this.patch({
        conversations: this.state.conversations.map((candidate) =>
          candidate.conversationId === conversationId ? result.item : candidate,
        ),
        conversationsError: null,
      })
    } catch (error) {
      if (!this.isLifecycle(lifecycle)) return
      this.patch({ conversationsError: toFailure(error) })
    }
  }

  async archiveConversation(conversationId: string, archived: boolean): Promise<void> {
    if (!this.active || !this.hasDirectoryClient()) return
    const item = this.state.conversations.find((candidate) => candidate.conversationId === conversationId)
    if (!item) return
    if (this.isBusy() && conversationId === this.state.conversationId) {
      this.patch({
        conversationsError: {
          ...fallbackFailure('BUSY'),
          message: '当前会话仍有进行中的回复，请先等待完成或停止。',
        },
      })
      return
    }
    const lifecycle = this.lifecycleEpoch
    try {
      const result: ConversationMutationResponse = await this.client.archiveConversation(conversationId, {
        requestId: this.createId(),
        expectedVersion: item.metadataVersion,
        archived,
      })
      if (!this.isLifecycle(lifecycle)) return
      this.patch({
        conversations: this.state.conversations.map((candidate) =>
          candidate.conversationId === conversationId ? result.item : candidate,
        ),
        conversationsError: null,
      })
      if (conversationId === this.state.conversationId && result.currentConversationId === null) {
        this.conversationEpoch += 1
        this.subscriber.close()
        this.patch({
          conversationId: null,
          projection: createProjection(null),
          pending: null,
          turnPending: false,
          error: null,
          uncertain: null,
          retryText: null,
          draft: '',
          connection: { ...IDLE_CONNECTION },
          status: this.state.status ? { ...this.state.status, currentConversationId: null } : null,
        })
      }
    } catch (error) {
      if (!this.isLifecycle(lifecycle)) return
      this.patch({ conversationsError: toFailure(error) })
    }
  }

  setDraft(text: string): void {
    if (this.state.draft === text && this.state.inputError === null) return
    this.patch({
      draft: text,
      inputError: null,
      conversationDrafts: { ...this.state.conversationDrafts, [this.state.conversationId ?? 'new']: text },
    })
  }

  fillRetryText(): void {
    if (this.state.retryText === null) return
    this.patch({
      draft: this.state.retryText,
      inputError: null,
      focusRequest: this.state.focusRequest + 1,
    })
  }

  dismissError(): void {
    if (this.state.error === null && this.state.inputError === null) return
    this.patch({ error: null, inputError: null })
  }

  private hasActiveRun(): boolean {
    const latest = this.state.projection.latestRun
    return latest !== null && isActiveRunState(latest.state)
  }

  private isBusy(): boolean {
    return (
      this.state.turnPending ||
      this.state.conversationPending ||
      this.state.pending !== null ||
      this.hasActiveRun()
    )
  }

  private applyReceiptToState(receipt: Receipt): void {
    const projectionConversationId = this.state.projection.conversationId
    if (projectionConversationId !== null && projectionConversationId !== receipt.conversationId) {
      return
    }
    let projection = this.state.projection
    if (projection.conversationId === null) {
      projection = { ...projection, conversationId: receipt.conversationId }
    }
    projection = applyReceipt(projection, receipt)
    const patch: Partial<AssistantState> = { projection }
    const pending = this.state.pending
    if (
      pending &&
      (pending.requestId === receipt.requestId ||
        (pending.runId !== null && pending.runId === receipt.runId))
    ) {
      patch.pending = isTerminalRunState(receipt.state)
        ? null
        : { ...pending, runId: receipt.runId, conversationId: receipt.conversationId }
    }
    this.patch(patch)
  }

  private switchToEmptyConversation(conversationId: string): void {
    this.conversationEpoch += 1
    this.subscriber.close()
    this.patch({
      conversationId,
      projection: createProjection(conversationId),
      pending: null,
      error: null,
      uncertain: null,
      retryText: null,
      connection: { ...IDLE_CONNECTION },
    })
  }

  async send(): Promise<void> {
    if (!this.active) return
    if (this.state.turnPending || this.state.conversationPending) return
    if (this.isBusy()) return
    const status = this.state.status
    if (!status || status.state !== 'ready') {
      let message = '本地模型服务尚未就绪，暂时不能发送。'
      if (status?.state === 'setup_required') {
        message = '尚未完成订阅配置，请先按设置说明在本机完成配置。'
      } else if (status?.state === 'unavailable') {
        message = '模型服务暂不可用，请检查设置说明或稍后刷新状态。'
      } else if (status?.state === 'starting') {
        message = '本地服务正在启动，请稍候再发送。'
      }
      this.patch({ inputError: message })
      return
    }
    if (this.state.connection.phase === 'offline' || this.state.connection.phase === 'auth-required') {
      this.patch({ inputError: '实时连接不可用，请先重新连接。' })
      return
    }
    const validation = validateInputText(this.state.draft)
    if (validation.ok === false) {
      this.patch({ inputError: validation.message })
      return
    }
    const text = this.state.draft
    const requestId = this.createId()
    const lifecycle = this.lifecycleEpoch
    const initialConversationId = this.state.conversationId
    this.patch({
      turnPending: true,
      pending: { conversationId: initialConversationId, requestId, text, runId: null },
      error: null,
      inputError: null,
      retryText: null,
      uncertain: null,
    })

    try {
      let conversationId = initialConversationId
      if (!conversationId) {
        const createRequestId = this.createId()
        let created: CreateConversationResult
        try {
          created = await this.client.createConversation(createRequestId)
        } catch (error) {
          const apiError = asLocalApiError(error)
          if (apiError.uncertain) {
            const recoveredId = await this.recoverCreatedConversation(lifecycle)
            if (recoveredId) created = { conversationId: recoveredId }
            else throw apiError
          } else {
            throw apiError
          }
        }
        if (!this.isLifecycle(lifecycle)) return
        conversationId = created.conversationId
        this.switchToEmptyConversation(conversationId)
        this.patch({
          pending: { conversationId, requestId, text, runId: null },
          status: this.state.status
            ? { ...this.state.status, currentConversationId: conversationId }
            : null,
        })
        this.subscriber.subscribe(conversationId, 0)
      }
      const convEpoch = this.conversationEpoch
      const convId = conversationId

      let receipt: Receipt
      try {
        receipt = await this.client.submitTurn(convId, { requestId, text })
      } catch (error) {
        if (
          !this.isLifecycle(lifecycle) ||
          convEpoch !== this.conversationEpoch ||
          this.state.conversationId !== convId
        ) {
          return
        }
        const apiError = asLocalApiError(error)
        if (apiError.uncertain) {
          await this.recoverAfterUncertainTurn(convId, requestId, text)
          return
        }
        this.patch({
          turnPending: false,
          pending: null,
          error: apiError.failure,
          retryText: text,
        })
        return
      }
      if (
        !this.isLifecycle(lifecycle) ||
        convEpoch !== this.conversationEpoch ||
        this.state.conversationId !== convId
      ) {
        return
      }
      this.applyReceiptToState(receipt)
      const patch: Partial<AssistantState> = { turnPending: false, error: null }
      if (this.state.pending && this.state.pending.requestId === requestId) {
        patch.pending = {
          ...this.state.pending,
          conversationId: convId,
          runId: receipt.runId,
        }
      }
      if (this.state.draft === text) {
        patch.draft = ''
        const nextDrafts = { ...this.state.conversationDrafts }
        delete nextDrafts[convId]
        delete nextDrafts.new
        patch.conversationDrafts = nextDrafts
      }
      this.patch(patch)
      void this.loadConversations()
    } catch (error) {
      if (!this.isLifecycle(lifecycle)) return
      this.patch({
        turnPending: false,
        pending: null,
        error: toFailure(error),
        retryText: text,
      })
    }
  }

  private async recoverCreatedConversation(lifecycle: number): Promise<string | null> {
    try {
      const status = await this.client.getStatus()
      if (!this.isLifecycle(lifecycle)) return null
      this.patch({ status, statusError: null })
      return status.currentConversationId
    } catch {
      return null
    }
  }

  private async recoverAfterUncertainTurn(
    conversationId: string,
    requestId: string,
    text: string,
  ): Promise<void> {
    const lifecycle = this.lifecycleEpoch
    const convEpoch = this.conversationEpoch
    let snapshot: Awaited<ReturnType<LocalWorkbenchClient['getSnapshot']>>
    try {
      snapshot = await this.client.getSnapshot(conversationId)
    } catch (error) {
      if (
        !this.isLifecycle(lifecycle) ||
        convEpoch !== this.conversationEpoch ||
        this.state.conversationId !== conversationId
      ) {
        return
      }
      const failure = toFailure(error)
      const auth = failure.code === 'LOCAL_AUTH_REQUIRED' || failure.code === 'ORIGIN_DENIED'
      const unknownFailure: Failure = {
        ...fallbackFailure('OUTCOME_UNKNOWN'),
        message: '发送请求的受理回执丢失，且暂时无法读取会话快照确认结果。请先核对当前会话，不要立即重复发送。',
        action: 'review',
      }
      this.patch({
        turnPending: false,
        pending: null,
        error: unknownFailure,
        uncertain: { conversationId, requestId, text },
        retryText: text,
        ...(auth ? { statusError: failure } : {}),
        connection: auth
          ? {
              phase: 'auth-required',
              attempt: 0,
              nextRetryMs: null,
              failure,
              conversationId,
            }
          : this.state.connection,
      })
      return
    }
    if (
      !this.isLifecycle(lifecycle) ||
      convEpoch !== this.conversationEpoch ||
      this.state.conversationId !== conversationId
    ) {
      return
    }
    const projection = applySnapshot(snapshot)
    if (snapshot.latestRun && snapshot.latestRun.requestId === requestId) {
      const patch: Partial<AssistantState> = {
        projection,
        turnPending: false,
        pending: null,
        error: null,
        uncertain: null,
        retryText: null,
      }
      if (this.state.draft === text) patch.draft = ''
      this.patch(patch)
      this.subscriber.subscribe(snapshot.conversationId, snapshot.lastSeq)
      return
    }
    const unknownFailure: Failure = {
      ...fallbackFailure('OUTCOME_UNKNOWN'),
      message: '发送请求的受理回执丢失，会话快照暂未显示该请求。请先核对当前会话，不要立即重复发送。',
      action: 'review',
    }
    this.patch({
      projection,
      turnPending: false,
      pending: null,
      error: unknownFailure,
      uncertain: { conversationId, requestId, text },
      retryText: text,
    })
    this.subscriber.subscribe(snapshot.conversationId, snapshot.lastSeq)
  }

  async stop(): Promise<void> {
    if (!this.active || this.state.stopPending) return
    const latest = this.state.projection.latestRun
    const activeRun = latest && isActiveRunState(latest.state) ? latest : null
    const runId = activeRun?.runId ?? this.state.pending?.runId ?? null
    if (!runId) return
    // 已标记停止中：重复点击不触发第二次关闭请求。
    if (activeRun?.state === 'stopping') return
    const lifecycle = this.lifecycleEpoch
    const convEpoch = this.conversationEpoch
    this.patch({ stopPending: true, error: null })
    try {
      const receipt = await this.client.stopRun(runId)
      if (!this.isLifecycle(lifecycle) || convEpoch !== this.conversationEpoch) return
      this.applyReceiptToState(receipt)
      this.patch({ stopPending: false })
    } catch (error) {
      if (!this.isLifecycle(lifecycle) || convEpoch !== this.conversationEpoch) return
      this.patch({ stopPending: false, error: toFailure(error) })
    }
  }

  async newConversation(): Promise<void> {
    if (!this.active || this.isBusy()) return
    if (this.state.conversationPending) return
    const previousId = this.state.conversationId
    // 归档当前会话后 conversationId 为 null（例如用户在“历史会话”里归档了当前会话），
    // 此时仍应允许“新对话”创建一条新的业务会话；不能因为旧状态为空就静默不做事。
    const lifecycle = this.lifecycleEpoch
    const createRequestId = this.createId()
    this.patch({ conversationPending: true, error: null, inputError: null })
    try {
      let created: CreateConversationResult
      try {
        created = await this.client.createConversation(createRequestId)
      } catch (error) {
        const apiError = asLocalApiError(error)
        if (!apiError.uncertain) throw apiError
        const status = await this.client.getStatus()
        if (!this.isLifecycle(lifecycle)) return
        if (status.currentConversationId && status.currentConversationId !== previousId) {
          this.patch({ status, statusError: null })
          created = { conversationId: status.currentConversationId }
        } else {
          throw apiError
        }
      }
      if (!this.isLifecycle(lifecycle)) return
      this.switchToEmptyConversation(created.conversationId)
      this.patch({
        conversationPending: false,
        error: null,
        status: this.state.status
          ? { ...this.state.status, currentConversationId: created.conversationId }
          : null,
      })
      this.subscriber.subscribe(created.conversationId, 0)
      void this.loadConversations()
    } catch (error) {
      if (!this.isLifecycle(lifecycle)) return
      this.patch({ conversationPending: false, error: toFailure(error) })
    }
  }
}
