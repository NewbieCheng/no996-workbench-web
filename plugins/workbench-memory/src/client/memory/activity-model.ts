/**
 * Pure builders for the official session-panel activities (`记忆` / `召回` /
 * `运行`). They convert the shared session store snapshot into row models the
 * Host's activity slots render; no React or store import lives here.
 */
import {
  AUTO_AGGREGATE_LABEL,
  AUTO_KIND_LABEL,
  AUTO_OUTCOME_LABEL,
  AUTO_REASON_LABEL,
  AUTO_STAGE_LABEL,
  ROOT_ERROR_MESSAGE,
  ROOT_SOURCE_LABEL,
} from './labels'
import {
  autoStageCounts,
  autoTurnTimestamp,
  collectReviewSources,
  describeScope,
  formatTime,
  latestAutoTurn,
  latestTurnItems,
  parseTimestampMs,
  receiptEffectiveStatus,
  sortedAutoNotes,
  sortedAutoReceipts,
  sortedAutoTurns,
  stageShortLabel,
  turnActivityStatus,
  turnStatusLabel,
} from './auto-model'
import type { MemoryActivityItemStatus, MemoryIntent, MemorySessionState } from './types'

export function memoryAutoItem(state: MemorySessionState): any {
  const auto = state.auto
  const autoError = state.autoError
  if (state.phase === 'loading') {
    return {
      id: 'auto',
      status: 'waiting' as const,
      text: '正在读取会话记忆…',
      time: null,
      details: { title: '自动记忆', statusText: '读取中', description: ['正在读取当前会话的记忆状态…'] },
    }
  }
  if (state.phase === 'error') {
    return {
      id: 'auto',
      status: 'failed' as const,
      text: '记忆状态读取失败',
      time: null,
      action: { kind: 'expand' as const },
      details: {
        title: '自动记忆',
        statusText: '读取失败',
        description: [state.error ? `错误：${state.error}` : '无法读取当前会话的记忆状态。'],
      },
    }
  }
  if (state.phase === 'unconfigured') {
    const detail = ROOT_ERROR_MESSAGE[state.meta?.rootError] ?? '当前 Host 尚未配置记忆数据根。'
    const description = [detail]
    if (state.meta?.rootLocked === true) {
      description.push(`数据根由 Host 配置锁定（${ROOT_SOURCE_LABEL[state.meta?.rootSource] ?? state.meta?.rootSource ?? '—'}），请在 Host 侧修正后重启。`)
    } else {
      description.push('点击打开记忆面板 · 设置数据根')
    }
    return {
      id: 'auto',
      status: 'inactive' as const,
      text: '记忆未连接',
      time: null,
      action: { kind: 'goto' as const, onClick: () => {} },
      details: { title: '记忆未连接', statusText: '未连接', description },
    }
  }
  const paused = auto?.paused === true
  const autoRecallOff = auto?.settings?.autoRecall === false
  const nativeOnline = auto ? auto.native === true && auto.nativeTurnInjection === true : false
  let status: MemoryActivityItemStatus = 'done'
  let time: string | null = '已开启'
  let statusText = '已连接 · 原生每轮注入在线'
  if (!auto) {
    status = autoError ? 'failed' : 'inactive'
    time = autoError ? '状态未知' : null
    statusText = autoError ? '连接状态未知' : '等待读取'
  } else if (paused) {
    status = 'canceled'
    time = '已暂停'
    statusText = '已连接 · 已暂停（本次不用）'
  } else if (autoRecallOff) {
    status = 'inactive'
    time = '已关闭'
    statusText = '已连接 · 自动召回长期关闭'
  } else if (!nativeOnline) {
    status = 'attention'
    time = '未生效'
    statusText = '已连接 · 原生每轮注入未生效'
  }
  const description: string[] = [
    !auto ? `原生每轮注入：${autoError ? '状态未知' : '读取中'}` : `原生每轮注入：${nativeOnline ? '在线' : '未生效'}`,
    `自动召回：${autoRecallOff ? '关闭' : '开启'}${paused ? '（本次已暂停）' : ''}`,
    `知识库：${auto?.knowledgeAvailable ? '可用' : '不可用'}`,
  ]
  if (autoError) description.push(`读取提示：${autoError}`)
  if (auto && autoRecallOff && !paused) {
    description.push('自动召回长期关闭；可在「记忆 → 召回记录 → 自动记忆设置」开启。')
  }
  return {
    id: 'auto',
    status,
    text: '自动记忆',
    time,
    action: { kind: 'expand' as const },
    details: { title: '自动记忆', statusText, description },
  }
}

export function buildMemoryActivityItems(state: MemorySessionState, openMain: (intent: MemoryIntent) => void): any[] {
  if (state.phase === 'loading' || state.phase === 'error') return [memoryAutoItem(state)]
  if (state.phase === 'unconfigured') {
    const item = memoryAutoItem(state)
    return [
      {
        ...item,
        action: state.meta?.rootLocked === true ? undefined : { kind: 'goto' as const, onClick: () => openMain({ kind: 'setup' }) },
      },
    ]
  }
  const items: any[] = [memoryAutoItem(state)]
  const auto = state.auto
  if (auto) {
    const aggregateEnabled = auto.aggregateEnabled === true
    const latestTurn = latestAutoTurn(auto.turns)
    const aggregateDescription = [`本会话归集：${aggregateEnabled ? '已开启' : '未开启（默认关闭）'}`]
    if (auto.settings?.autoAggregate === false) aggregateDescription.push('全局“允许归集”默认关闭；需在自动记忆设置中允许后才会写入知识库收集箱。')
    if (aggregateEnabled && auto.knowledgeAvailable !== true) aggregateDescription.push('知识库当前不可用：本轮会记为不可归集或跳过，不偷偷补传或写入正式资料。')
    if (latestTurn) aggregateDescription.push(`最新一轮：${AUTO_AGGREGATE_LABEL[latestTurn.aggregate?.state] ?? latestTurn.aggregate?.state ?? '—'}`)
    items.push({
      id: 'aggregate',
      status: aggregateEnabled ? 'done' : 'inactive',
      text: '知识库归集',
      time: aggregateEnabled ? '已开启' : '未开启',
      action: { kind: 'expand' as const },
      details: {
        title: '知识库归集',
        statusText: aggregateEnabled ? '本会话已开启' : '本会话未开启（默认关闭）',
        description: aggregateDescription,
      },
    })
  }
  if (!state.bindingUnavailable) {
    let scopeStatus: MemoryActivityItemStatus = 'inactive'
    let scopeTime = '通用'
    let scopeStatusText = '未绑定（通用范围）'
    if (state.bindingError) {
      scopeStatus = 'failed'
      scopeTime = '读取失败'
      scopeStatusText = '会话记忆作用域读取失败'
    } else if (state.binding) {
      scopeStatus = 'done'
      scopeTime = '已绑定'
      scopeStatusText = '已绑定会话记忆作用域'
    }
    const scopeDescription = state.bindingError
      ? [`读取失败：${state.bindingError}`]
      : state.binding
        ? [describeScope(state.binding.scope), `绑定 rev ${state.binding.revision} · 更新 ${formatTime(state.binding.updatedAt)} · 只读`]
        : ['尚无绑定记录（通用范围）']
    items.push({
      id: 'scope',
      status: scopeStatus,
      text: '会话记忆作用域',
      time: scopeTime,
      action: { kind: 'expand' as const },
      details: { title: '会话记忆作用域', statusText: scopeStatusText, description: scopeDescription },
    })
  } else {
    items.push({
      id: 'scope',
      status: 'attention',
      text: '会话记忆作用域',
      time: '不可绑定',
      action: { kind: 'expand' as const },
      details: {
        title: '会话记忆作用域',
        statusText: '当前会话不可绑定',
        description: ['当前会话 ID 格式不受支持，无法绑定会话记忆作用域。'],
      },
    })
  }
  if (state.pendingCount !== null || state.snapshotError) {
    const count = state.pendingCount
    items.push({
      id: 'pending',
      status: state.snapshotError ? 'failed' : (count ?? 0) > 0 ? 'attention' : 'done',
      text: '待审提案',
      time: state.snapshotError ? '读取失败' : `${count ?? 0} 条`,
      action: state.snapshotError ? { kind: 'expand' as const } : { kind: 'goto' as const, onClick: () => openMain({ kind: 'pending' }) },
      details: {
        title: '待审提案',
        statusText: state.snapshotError ? '读取失败' : (count ?? 0) > 0 ? `${count} 条待确认` : '暂无待审提案',
        description: state.snapshotError
          ? [`读取失败：${state.snapshotError}`]
          : (count ?? 0) > 0
            ? [`${count} 条提案等待确认`, '点击打开记忆面板 · 待确认']
            : ['点击打开记忆面板 · 待确认'],
      },
    })
  }
  const notes = sortedAutoNotes(auto)
  if (notes.length > 0) {
    const needsReview = notes.some((note: any) => note.needsReview === true || note.state === 'needsReview' || note.state === 'stale')
    items.push({
      id: 'notes',
      status: needsReview ? 'attention' : 'done',
      text: '规则短摘记',
      time: `${notes.length} 条`,
      action: { kind: 'expand' as const },
      details: {
        title: '规则短摘记',
        statusText: needsReview ? '含待复核或来源失效条目' : '最近短摘记',
        description: ['仅成功完成的用户轮会异步生成目标/结果/未完成项；私有短期、可过期，不写正式记忆库。'],
      },
    })
  }
  const receipts = sortedAutoReceipts(auto)
  if (receipts.length > 0) {
    const failed = receipts.some((receipt: any) => receiptEffectiveStatus(receipt) === 'failed')
    items.push({
      id: 'receipts',
      status: failed ? 'attention' : 'done',
      text: '绘图回执',
      time: `${receipts.length} 条`,
      action: { kind: 'expand' as const },
      details: {
        title: '绘图回执',
        statusText: failed ? '含未交付回执' : '最近绘图回执',
        description: ['仅成功工具回执且带有真实附件引用记为已交付；缺附件不算成功。'],
      },
    })
  }
  const reviewSources = collectReviewSources(auto)
  if (reviewSources.length > 0) {
    items.push({
      id: 'sources',
      status: 'attention',
      text: '知识源待复核',
      time: `${reviewSources.length} 条`,
      action: { kind: 'expand' as const },
      details: {
        title: '知识源待复核',
        statusText: `${reviewSources.length} 条待复核或不可用`,
        description: ['来源失效不会自动恢复；需显式「重新确认」并经 Host 实时核验。'],
      },
    })
  }
  if (state.traceError || state.traces.length > 0 || state.traceTotal > 0) {
    items.push({
      id: 'legacy',
      status: state.traceError ? 'failed' : 'done',
      text: '历史召回记录',
      time: state.traceError ? '读取失败' : `${state.traceTotal} 条`,
      action: { kind: 'expand' as const },
      details: {
        title: '历史召回记录',
        statusText: state.traceError ? '读取失败' : '只读历史审计',
        description: state.traceError
          ? [`读取失败：${state.traceError}`]
          : ['来自旧引擎历史审计记录，仅作历史参考；当前轮次真实证据以「运行」为准。'],
      },
    })
  }
  return items
}

export function buildRecallActivityItems(state: MemorySessionState): any[] {
  const latest = latestAutoTurn(state.auto?.turns)
  const items = latestTurnItems(state.auto)
  if (!latest || items.length === 0) return []
  return items.map((item: any, index: number) => {
    const stage = item.stage
    const stale = item.stale === true || item.needsReview === true
    const status: MemoryActivityItemStatus = stale
      ? 'attention'
      : stage === 'carried'
        ? 'done'
        : stage === 'assembled'
          ? 'waiting'
          : 'inactive'
    const kindLabel = AUTO_KIND_LABEL[item.kind] ?? '条目'
    const chars = Number.isFinite(Number(item.chars)) ? Number(item.chars) : 0
    const stageFull = AUTO_STAGE_LABEL[stage] ?? stage ?? '已检索'
    const statusText = [stageFull, item.referenced === true ? '回答已引用' : null, item.stale === true ? '来源已失效' : null, item.needsReview === true ? '待复核' : null]
      .filter(Boolean)
      .join(' · ')
    const description = [`${kindLabel} · ${chars} 字符`]
    if (item.rel) description.push(item.rel)
    else if (item.id) description.push(item.id)
    if (item.reason) description.push(`原因：${AUTO_REASON_LABEL[item.reason] ?? item.reason}`)
    if (latest.recallOutcome) description.push(`本轮召回：${AUTO_OUTCOME_LABEL[latest.recallOutcome] ?? latest.recallOutcome}`)
    const title = item.title || item.rel || item.id || '未命名条目'
    return {
      id: `recall-${index}`,
      status,
      text: title,
      time: stageShortLabel(stage),
      action: { kind: 'expand' as const },
      details: { title, statusText, description },
    }
  })
}

export function buildRunActivityItems(state: MemorySessionState): any[] {
  const turns = sortedAutoTurns(state.auto)
  return turns.map((turn: any, index: number) => {
    const counts = autoStageCounts(turn)
    const status = turnActivityStatus(turn)
    const statusLabel = turnStatusLabel(turn)
    const turnNo = typeof turn.turn === 'number' || (typeof turn.turn === 'string' && turn.turn !== '') ? turn.turn : null
    const text = turnNo !== null ? `第 ${turnNo} 轮 · ${statusLabel}` : `自动记忆 · ${statusLabel}`
    const stamp = autoTurnTimestamp(turn)
    const ms = parseTimestampMs(stamp)
    const time = ms ?? (stamp ? formatTime(stamp) : null)
    const outcome = turn.recallOutcome
    const description = [
      `检索命中 ${counts.retrieved} · 已组装 ${counts.assembled} · 已实际携带 ${counts.carried} · 回答引用 ${counts.referenced}`,
    ]
    if (outcome) description.push(`召回结果：${AUTO_OUTCOME_LABEL[outcome] ?? outcome}`)
    if (turn.completedReason) description.push(`结束原因：${AUTO_REASON_LABEL[turn.completedReason] ?? turn.completedReason}`)
    if (turn.aggregate?.state) description.push(`知识库归集：${AUTO_AGGREGATE_LABEL[turn.aggregate.state] ?? turn.aggregate.state}`)
    const title = turnNo !== null ? `第 ${turnNo} 轮 · 原生自动记忆` : '原生自动记忆'
    return {
      id: String(turn.turnKey || `run-${index}`),
      status,
      text,
      time,
      action: { kind: 'expand' as const },
      details: { title, statusText: statusLabel, description },
    }
  })
}
