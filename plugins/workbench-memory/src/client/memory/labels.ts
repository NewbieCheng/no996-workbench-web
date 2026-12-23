/**
 * Memory client display labels and tone maps.
 *
 * Pure configuration only: every value mirrors the original inline maps
 * one-to-one. Unknown codes always fall back to the raw code at the call site
 * (never to a guessed label), so the Host stays the source of truth.
 */

export type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger' | 'muted'

export const SCOPE_LABEL: Record<string, string> = { personal: '个人', workspace: '工作区', project: '项目' }

export const SCOPE_HINT: Record<string, string> = {
  personal: '仅属于本人，不默认跨项目提供',
  workspace: '当前工作区内共用',
  project: '需绑定项目 ID，仅该项目可用',
}

export const PRIVACY_LABEL: Record<string, string> = { private: '私密', internal: '工作台内部', public: '可引用外发' }

export const AUTHORITY_LABEL: Record<string, string> = {
  user_confirmed: '本人确认',
  user_authored: '本人编写',
  imported: '导入',
  ai_proposed: 'AI 提议',
  policy_auto: '策略自动',
}

export const ATTRIBUTION_LABEL: Record<string, string> = { self: '本人', quoted: '引用', derived: '整理', other: '其他', ai: 'AI' }
export const DOC_STATUS_LABEL: Record<string, string> = { active: '生效中', archived: '已归档' }
export const PROPOSAL_KIND_LABEL: Record<string, string> = { new: '新建', update: '修改', conflict: '冲突' }
export const PROPOSAL_STATUS_LABEL: Record<string, string> = { pending: '待确认', accepted: '已接受', rejected: '已拒绝' }
export const OUTCOME_LABEL: Record<string, string> = { provided: '已提供', empty: '无匹配', disabled: '已关闭', degraded: '降级' }
export const OUTCOME_TONE: Record<string, Tone> = { provided: 'ok', empty: 'neutral', disabled: 'muted', degraded: 'warn' }
export const ENGINE_STATE_LABEL: Record<string, string> = { ready: '就绪', degraded: '降级' }

/* M2 native auto-memory labels. Stage names keep retrieved / assembled / carried strictly apart. */
export const AUTO_STATUS_LABEL: Record<string, string> = {
  claimed: '已认领',
  assembled: '已组装',
  carried: '已实际携带',
  completed: '已完成',
  aborted: '已中止',
  failed: '失败',
  skipped: '已跳过',
  degraded: '降级',
}

export const AUTO_STATUS_TONE: Record<string, Tone> = {
  claimed: 'neutral',
  assembled: 'accent',
  carried: 'ok',
  completed: 'ok',
  aborted: 'warn',
  failed: 'danger',
  skipped: 'muted',
  degraded: 'warn',
}

export const AUTO_OUTCOME_LABEL: Record<string, string> = {
  assembled: '已组装',
  empty: '无命中',
  disabled: '已关闭',
  paused: '已暂停',
  skipped: '已跳过',
  degraded: '降级',
}

export const AUTO_OUTCOME_TONE: Record<string, Tone> = {
  assembled: 'accent',
  empty: 'neutral',
  disabled: 'muted',
  paused: 'warn',
  skipped: 'muted',
  degraded: 'danger',
}

export const AUTO_STAGE_LABEL: Record<string, string> = { retrieved: '检索命中', assembled: '已组装', carried: '已实际携带' }
export const AUTO_STAGE_TONE: Record<string, Tone> = { retrieved: 'neutral', assembled: 'accent', carried: 'ok' }
export const AUTO_KIND_LABEL: Record<string, string> = { memory: '记忆', knowledge: '知识库', note: '短摘记' }

export const AUTO_AGGREGATE_LABEL: Record<string, string> = {
  not_requested: '未请求归集',
  not_available: '不可归集',
  aggregated: '已归集到知识库收集箱',
  duplicate: '已归集（幂等去重）',
  failed: '归集失败',
  skipped: '已跳过归集',
}

export const AUTO_AGGREGATE_TONE: Record<string, Tone> = {
  not_requested: 'muted',
  not_available: 'warn',
  aggregated: 'ok',
  duplicate: 'ok',
  failed: 'danger',
  skipped: 'muted',
}

export const AUTO_NOTE_STATE_LABEL: Record<string, string> = {
  active: '生效中',
  stale: '来源失效（陈旧）',
  needsReview: '待复核',
  expired: '已过期',
}

export const AUTO_NOTE_STATE_TONE: Record<string, Tone> = { active: 'ok', stale: 'warn', needsReview: 'warn', expired: 'muted' }

export const AUTO_REASON_LABEL: Record<string, string> = {
  paused: '已暂停（本次不用）',
  not_admitted: '本轮未纳入自动记忆（子代理/回放/未认领）',
  terminal: '本轮已结束，未生成成功摘记',
  runtime_context_required: '缺少原生运行上下文',
  marker_missing: '未在实际请求中观察到本轮标记',
  no_items: '没有可携带的条目',
  degraded: '引擎降级，本轮跳过',
  unknown_turn: '未找到本轮记录',
  session_mismatch: '会话不匹配',
  auto_aggregate_off: '全局归集开关关闭（默认关闭）',
  session_not_enabled: '本会话未开启归集',
  no_short_note: '本轮没有短摘记',
  no_knowledge_provider: '知识库不可用',
  duplicate: '已存在（幂等去重）',
  provider_error: '知识库归集错误',
  offer_failed: '知识库拒收归集',
  not_requested: '未请求',
  completed: '正常完成',
  aborted: '已中止',
  failed: '失败',
  skipped: '已跳过',
}

export const ROOT_SOURCE_LABEL: Record<string, string> = {
  config: 'Host 配置注入 · config.dataRoot',
  'env:WORKBENCH_MEMORY_DATA_ROOT': '环境变量 · WORKBENCH_MEMORY_DATA_ROOT',
  'env:WORKBENCH_DATA_ROOT': '环境变量 · WORKBENCH_DATA_ROOT',
  settings: '插件设置 · 已持久化到 Host 设置文件',
}

export const ROOT_ERROR_MESSAGE: Record<string, string> = {
  DATA_ROOT_UNCONFIGURED: '当前 Host 尚未配置记忆数据根。',
  DATA_ROOT_NOT_ABSOLUTE: '数据根必须是绝对路径（例如 D:\\workbench-data），已拒绝访问。',
  DATA_ROOT_UNSAFE: '数据根不能是磁盘根、用户主目录或 DSH_HOME 本身，已拒绝访问。',
  DATA_ROOT_INSIDE_MYBRAIN: '数据根不能位于 MyBrain 投影目录内，已拒绝访问。',
  DATA_ROOT_INSIDE_ENGINE: '数据根不能位于 workbench/memory-engine 内，已拒绝访问。',
  DATA_ROOT_INSIDE_KNOWLEDGE: '数据根不能位于知识库根（超级AI助理 / .no996 状态）内，已拒绝访问。',
  SETTINGS_DIR_NOT_ABSOLUTE: '插件设置目录必须是绝对路径。',
  SETTINGS_DIR_UNSAFE: '插件设置目录不能是磁盘根。',
  SETTINGS_READ_FAILED: '读取插件设置文件失败，请在 Host 侧检查权限。',
  SETTINGS_INVALID: '插件设置文件内容不合法，可通过下方重新填写数据根修复。',
  SERVICE_INIT_FAILED: '记忆服务初始化失败，请检查数据根与文件权限。',
}
