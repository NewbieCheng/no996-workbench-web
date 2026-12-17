import { MAX_INPUT_CODE_POINTS, type Failure } from '../../../shared/workbench-contract.ts'
import { countCodePoints } from '../../services/local-workbench/input.ts'
import { isActiveRunState, type MessageStatus } from '../../services/local-workbench/state.ts'
import type { AssistantState } from '../../services/local-workbench/store.ts'

export interface DisplayItem {
  key: string
  runId: string
  role: 'user' | 'assistant'
  text: string
  status: MessageStatus
  pending?: boolean
}

export interface FailureDescription {
  title: string
  message: string
  hint: string
  action: Failure['action'] | 'reenter'
}

export interface ServicePresentation {
  tone: 'ok' | 'warn' | 'error' | 'muted'
  label: string
  detail: string
}

export interface ConnectionNotice {
  tone: 'info' | 'warn' | 'error'
  text: string
  action: 'none' | 'reconnect' | 'settings'
  actionLabel: string | null
}

export interface AssistantView {
  items: DisplayItem[]
  isGenerating: boolean
  showStop: boolean
  showTyping: boolean
  thinkingLabel: string
  runStatusLabel: string | null
  canSend: boolean
  sendDisabled: boolean
  sendDisabledReason: string | null
  canStop: boolean
  stopDisabled: boolean
  stopLabel: string
  canNewConversation: boolean
  newLabel: string
  isEmpty: boolean
  overLimit: boolean
  codePointCount: number
  maxCodePoints: number
  serviceReady: boolean
  connectionNotice: ConnectionNotice | null
  service: ServicePresentation
}

export function describeFailure(failure: Failure): FailureDescription {
  const message = failure.message
  switch (failure.code) {
    case 'LOCAL_AUTH_REQUIRED':
    case 'ORIGIN_DENIED':
      return {
        title: '本地访问授权需要恢复',
        message,
        hint: '请从本机启动入口重新打开工作台页面；本地访问票据过期不代表订阅失效。',
        action: 'reenter',
      }
    case 'SETUP_REQUIRED':
    case 'SUBSCRIPTION_AUTH':
    case 'MODEL_UNAVAILABLE':
      return {
        title: '订阅配置需要处理',
        message,
        hint: '在本机运行设置向导，并在原生 DSH 设置页的 Codex 订阅中完成登录、选择可用模型。工作台不接收 API Key。',
        action: 'setup',
      }
    case 'QUOTA_EXHAUSTED':
      return {
        title: '订阅额度可能不足',
        message,
        hint: '仅在本机原生设置页核对用量与重置窗口，由你决定后续操作；不会自动切换账号或重试。',
        action: 'setup',
      }
    case 'RATE_LIMITED':
      return {
        title: '请求过于频繁',
        message,
        hint: '请稍后由你手动重试，工作台不会自动循环请求。',
        action: 'none',
      }
    case 'BUSY':
      return {
        title: '当前会话仍在生成',
        message,
        hint: '等待当前回复完成，或先点击停止；不要同时提交新的请求。',
        action: 'wait',
      }
    case 'REQUEST_CONFLICT':
      return {
        title: '请求标识冲突',
        message,
        hint: '同一请求标识不能用于不同内容；请修改输入后重新发送（会作为新的明确操作）。',
        action: 'none',
      }
    case 'INVALID_INPUT':
      return {
        title: '输入需要调整',
        message,
        hint: '请修改输入后再发送；斜杠命令等控制输入不会发到模型。',
        action: 'none',
      }
    case 'INPUT_TOO_LARGE':
      return {
        title: '输入超过上限',
        message,
        hint: '请缩短文本后重新发送；工作台不会截断你的内容。',
        action: 'none',
      }
    case 'NOT_FOUND':
      return {
        title: '会话或轮次不存在',
        message,
        hint: '它可能已不在当前工作区；请刷新会话状态或新建对话。',
        action: 'review',
      }
    case 'OUTCOME_UNKNOWN':
      return {
        title: '本次结果暂时无法确认',
        message,
        hint: '先刷新并核对当前会话，不要立即重复发送；可能已经产生消耗。',
        action: 'review',
      }
    case 'RESUME_FAILED':
      return {
        title: '恢复原生会话失败',
        message,
        hint: '工作台没有自动创建替代会话；请查看本机服务诊断后再决定下一步。',
        action: 'review',
      }
    case 'STORAGE_UNAVAILABLE':
      return {
        title: '本地存储暂不可写',
        message,
        hint: '已停止自动推进；请检查本机工作台数据目录的权限与磁盘空间后重试。',
        action: 'review',
      }
    case 'RUNTIME_FAILED':
      return {
        title: '本地服务暂时无法连接',
        message,
        hint: '请确认本机工作台服务仍在运行，然后手动重新连接。',
        action: 'reconnect',
      }
    case 'INTERNAL_ERROR':
    default:
      return {
        title: '本地服务出现异常',
        message,
        hint: '请先刷新会话状态；若持续出现，请查看本机服务诊断。',
        action: 'review',
      }
  }
}

export function describeService(state: AssistantState): ServicePresentation {
  if (state.boot === 'idle' || state.boot === 'loading') {
    return { tone: 'muted', label: '正在连接本地工作台…', detail: '正在读取本地授权与服务状态。' }
  }
  if (state.statusError) {
    const failure = state.statusError
    if (failure.code === 'LOCAL_AUTH_REQUIRED' || failure.code === 'ORIGIN_DENIED') {
      return {
        tone: 'error',
        label: '需要从本机启动入口重新进入',
        detail: failure.message,
      }
    }
    if (state.connection.phase === 'reconnecting') {
      return {
        tone: 'warn',
        label: '实时连接重连中',
        detail: failure.message,
      }
    }
    return { tone: 'error', label: '本地服务暂时无法连接', detail: failure.message }
  }
  const status = state.status
  if (!status) {
    return { tone: 'muted', label: '尚未取得服务状态', detail: '请刷新状态。' }
  }
  switch (status.state) {
    case 'starting':
      return { tone: 'warn', label: '本地服务启动中…', detail: '等待模型与订阅服务就绪。' }
    case 'setup_required':
      return { tone: 'warn', label: '未完成订阅配置', detail: '需要在本机设置向导中完成配置后才能发送。' }
    case 'unavailable':
      return {
        tone: 'error',
        label: '模型暂不可用',
        detail: status.error?.message ?? '模型服务或订阅暂不可用，请查看设置说明。',
      }
    case 'ready':
    default:
      return {
        tone: 'ok',
        label: '模型已就绪',
        detail: `来源：${status.provider ?? '未知'} · 模型：${status.model ?? '未选择'}`,
      }
  }
}

export function selectAssistantView(state: AssistantState): AssistantView {
  const projection = state.projection
  const items: DisplayItem[] = projection.messages.map((message) => ({
    key: `${message.runId}:${message.role}`,
    runId: message.runId,
    role: message.role,
    text: message.text,
    status: message.status,
  }))

  const pending = state.pending
  if (pending) {
    const confirmed = pending.runId !== null && projection.messages.some((m) => m.runId === pending.runId)
    if (!confirmed) {
      items.push({
        key: `pending:${pending.requestId}:user`,
        runId: pending.runId ?? `pending:${pending.requestId}`,
        role: 'user',
        text: pending.text,
        status: 'pending',
        pending: true,
      })
    }
  }

  const latestRun = projection.latestRun
  const activeRun = latestRun && isActiveRunState(latestRun.state) ? latestRun : null
  const latestAssistant = activeRun
    ? projection.messages.find((m) => m.runId === activeRun.runId && m.role === 'assistant')
    : undefined
  const hasPartialText = Boolean(latestAssistant && latestAssistant.text !== '')
  const submitting = state.turnPending || state.conversationPending
  const isGenerating = Boolean(activeRun) || submitting || pending !== null || state.stopPending
  const showStop = isGenerating
  const pendingRunId = pending?.runId ?? null
  const stopTargetRunId = activeRun?.runId ?? pendingRunId
  const stopping = state.stopPending || activeRun?.state === 'stopping'
  const canStop = Boolean(stopTargetRunId) && !stopping && state.connection.phase !== 'auth-required'
  let stopLabel = stopping ? '停止中…' : '停止'
  if (!stopTargetRunId) {
    stopLabel = state.conversationPending ? '新建中…' : state.turnPending ? '发送中…' : '停止'
  }

  const showTyping =
    !hasPartialText && (activeRun !== null || submitting || (pending !== null && !confirmedPendingWithAssistant(items, pending.runId)))
  let thinkingLabel = '正在回复…'
  if (stopping) thinkingLabel = '正在停止…'
  else if (activeRun) {
    thinkingLabel = state.status?.streamMode === 'final' ? '正在生成，完成后显示完整回复…' : '正在回复…'
  } else if (submitting || pending) {
    thinkingLabel = '正在发送…'
  }

  let runStatusLabel: string | null = null
  if (latestRun) {
    switch (latestRun.state) {
      case 'stopping':
        runStatusLabel = '停止中…'
        break
      case 'accepted':
      case 'running':
        runStatusLabel = state.status?.streamMode === 'final' ? '生成中…' : '回复生成中…'
        break
      case 'stopped':
        runStatusLabel = '已停止 · 未完成'
        break
      case 'failed':
        runStatusLabel = '回复失败 · 未完成'
        break
      case 'unknown':
        runStatusLabel = '结果未知 · 未完成'
        break
      default:
        runStatusLabel = null
    }
  }

  const status = state.status
  const serviceReady = status?.state === 'ready'
  const busy = state.turnPending || state.conversationPending || pending !== null || activeRun !== null || state.stopPending
  const connectionBlocked =
    state.connection.phase === 'offline' || state.connection.phase === 'auth-required'
  const codePointCount = countCodePoints(state.draft)
  const overLimit = codePointCount > MAX_INPUT_CODE_POINTS
  const blank = state.draft.trim().length === 0
  let sendDisabledReason: string | null = null
  if (!serviceReady) sendDisabledReason = '本地模型服务尚未就绪'
  else if (connectionBlocked) sendDisabledReason = '实时连接不可用，请先重新连接'
  else if (overLimit) sendDisabledReason = `已超过 ${MAX_INPUT_CODE_POINTS} 字上限`
  const canSend = Boolean(serviceReady && !busy && !connectionBlocked && !blank && !overLimit)
  const sendDisabled = !canSend
  const canNewConversation = !busy && (state.conversationId === null || serviceReady)
  const newLabel = state.conversationPending ? '新建中…' : '新对话'

  let connectionNotice: ConnectionNotice | null = null
  if (state.connection.phase === 'auth-required') {
    connectionNotice = {
      tone: 'error',
      text: '需要从本机启动入口重新进入工作台，以恢复本地访问授权。',
      action: 'none',
      actionLabel: null,
    }
  } else if (status?.state === 'setup_required') {
    connectionNotice = {
      tone: 'warn',
      text: '尚未完成订阅配置，暂时不能发送。可在设置说明中查看本机配置命令。',
      action: 'settings',
      actionLabel: '查看设置说明',
    }
  } else if (status?.state === 'unavailable') {
    connectionNotice = {
      tone: 'error',
      text: status.error?.message ?? '模型服务暂不可用，请查看设置说明。',
      action: 'settings',
      actionLabel: '查看设置说明',
    }
  } else if (status?.state === 'starting') {
    connectionNotice = {
      tone: 'info',
      text: '本地服务正在启动，就绪后即可发送。',
      action: 'none',
      actionLabel: null,
    }
  } else if (state.connection.phase === 'reconnecting') {
    connectionNotice = {
      tone: 'warn',
      text: `实时连接中断，正在重连（第 ${state.connection.attempt} 次）…`,
      action: 'none',
      actionLabel: null,
    }
  } else if (state.connection.phase === 'offline') {
    connectionNotice = {
      tone: 'error',
      text: '实时连接已断开，发送暂不可用。已停止自动重连。',
      action: 'reconnect',
      actionLabel: '重新连接',
    }
  } else if (state.boot === 'error' && state.bootError) {
    connectionNotice = {
      tone: 'error',
      text: state.bootError.message,
      action: state.bootError.code === 'LOCAL_AUTH_REQUIRED' ? 'none' : 'reconnect',
      actionLabel: state.bootError.code === 'LOCAL_AUTH_REQUIRED' ? null : '重试连接',
    }
  }

  return {
    items,
    isGenerating,
    showStop,
    showTyping,
    thinkingLabel,
    runStatusLabel,
    canSend,
    sendDisabled,
    sendDisabledReason,
    canStop,
    stopDisabled: !canStop,
    stopLabel,
    canNewConversation,
    newLabel,
    isEmpty: items.length === 0 && !showTyping,
    overLimit,
    codePointCount,
    maxCodePoints: MAX_INPUT_CODE_POINTS,
    serviceReady,
    connectionNotice,
    service: describeService(state),
  }
}

function confirmedPendingWithAssistant(items: DisplayItem[], runId: string | null): boolean {
  if (!runId) return false
  return items.some((item) => item.role === 'assistant' && item.runId === runId && item.text !== '')
}
