/**
 * UI-03 新对话页的纯逻辑与文案常量。
 *
 * 不接触 DOM、网络或存储，可被 Node 测试直接导入。所有操作都只改写共享草稿：
 * 不发送消息、不创建会话、不提交任务、不调用模型。
 */
import type { SpaceState } from '../../super-workbench/model.ts'

export type ChatPanel = 'model' | 'memory' | 'knowledge'

export type ChatStatusKind = 'idle' | 'draft-edit' | 'empty' | 'space-not-ready' | 'sdk-not-connected'

export type ChatSendPreviewKind = 'empty' | 'space-not-ready' | 'sdk-not-connected'

export interface ChatRole {
  readonly id: string
  readonly label: string
  /** 仅用于说明该岗位通常协作的方向，不代表已派出任务或已启动成员。 */
  readonly hint: string
}

export const CHAT_ROLES: readonly ChatRole[] = [
  { id: 'operations', label: '运营策划', hint: '活动节奏、内容规划与复盘' },
  { id: 'visual', label: '视觉设计', hint: '主图、海报与版式方向' },
  { id: 'video', label: '视频制作', hint: '脚本、镜头与剪辑节奏' },
  { id: 'data', label: '数据分析', hint: '指标口径、趋势与异常' },
] as const

export interface ChatExamplePrompt {
  readonly id: string
  readonly label: string
  readonly text: string
}

/** 示例提示只是用来填充草稿的界面样例，不是真实回答或已执行结果。 */
export const CHAT_EXAMPLE_PROMPTS: readonly ChatExamplePrompt[] = [
  { id: 'plan', label: '拆解计划', text: '帮我拆解新品上市的内容计划，先列出三周节奏。' },
  { id: 'rewrite', label: '改写开头', text: '把这条产品卖点改写成三版小红书笔记开头。' },
  { id: 'topics', label: '列选题', text: '先列一份本周选题清单，并标明各自的目标人群。' },
] as const

export const CHAT_SPACE_STATE_TEXT: Readonly<Record<SpaceState, string>> = {
  ready: '就绪',
  stopped: '未启动',
  starting: '启动中',
  draining: '收尾中',
  error: '启动失败',
}

export interface ChatModelCopy {
  readonly buttonLabel: string
  readonly eyebrow: string
  readonly title: string
  readonly status: string
  readonly points: readonly string[]
}

export const CHAT_MODEL_COPY: ChatModelCopy = {
  buttonLabel: '模型：未接入',
  eyebrow: '模型选择 · 预览占位',
  title: '当前不会调用任何模型',
  status: '尚未连接模型服务',
  points: [
    '这里只说明未来模型入口的位置：预览页不会请求模型、不会改写设置，也没有可用的真实会话。',
    '接入后由「设置 → 模型与服务」提供可用服务；文本、识图与编排优先使用 dsh-opencode-go · deepseek-v4.1-flash。',
    '图片任务与文本模型分开，按已配置的图片偏好单独选择；当前能力不足时会明确说明替代项，不静默换模型。',
  ],
} as const

export interface ChatReferenceCopy {
  readonly kind: 'memory' | 'knowledge'
  readonly label: string
  readonly eyebrow: string
  readonly title: string
  readonly status: string
  readonly points: readonly string[]
}

export const CHAT_REFERENCES: Readonly<Record<'memory' | 'knowledge', ChatReferenceCopy>> = {
  memory: {
    kind: 'memory',
    label: '记忆',
    eyebrow: '引用说明 · 记忆',
    title: '记忆不会自动全部注入',
    status: '当前未引用任何记忆',
    points: [
      '接入后只读取当前空间的已确认记忆：按「当前空间全局规则 → 已关联的项目/人设 → 本次任务」的范围与预算召回，并在回答中标注来源。',
      'MyBrain 仍是唯一正式库与写入者；自动捕获只能生成待确认提案，不会自动修改价格、规格、有效期或正式规则。',
      '本页是离线预览：不读取真实记忆，也不会触发召回、捕获或任何写入。',
    ],
  },
  knowledge: {
    kind: 'knowledge',
    label: '知识库',
    eyebrow: '引用说明 · 知识库',
    title: '资料按授权与项目取用',
    status: '当前未附带任何文档',
    points: [
      '知识库统一管理产品资料、风格样例与项目手册；全局入口不等于全部资料自动注入。',
      '接入后只在你授权的当前空间范围内，按项目与本次任务取用资料，并标明引用来源。',
      '本页是离线预览：不打开文件、不读取真实知识库，也不会上传或附加任何内容。',
    ],
  },
} as const

export interface DraftEditResult {
  readonly value: string
  readonly caret: number
}

export interface DraftApplyResult extends DraftEditResult {
  readonly changed: boolean
}

function clampSelection(length: number, start?: number | null, end?: number | null): [number, number] {
  const safeStart = typeof start === 'number' && Number.isFinite(start) ? start : length
  const safeEnd = typeof end === 'number' && Number.isFinite(end) ? end : safeStart
  let from = Math.min(length, Math.max(0, Math.round(safeStart)))
  let to = Math.min(length, Math.max(0, Math.round(safeEnd)))
  if (to < from) [from, to] = [to, from]
  return [from, to]
}

/**
 * 在光标/选区处插入 @岗位，并自动补一个分隔空格，返回新草稿与建议光标。
 * 只计算文本，不改动任何状态；角色为空时原样返回。
 */
export function insertMention(
  draft: string,
  roleLabel: string,
  start?: number | null,
  end?: number | null,
): DraftEditResult {
  const label = roleLabel.trim().replace(/^@+/, '')
  const [from, to] = clampSelection(draft.length, start, end)
  if (!label) return { value: draft, caret: from }
  const before = draft.slice(0, from)
  const after = draft.slice(to)
  const leading = before && !/\s$/.test(before) ? ' ' : ''
  const mention = `@${label}`
  const trailing = after ? (/^\s/.test(after) ? '' : ' ') : ' '
  const inserted = `${leading}${mention}${trailing}`
  return {
    value: `${before}${inserted}${after}`,
    caret: (before + inserted).length,
  }
}

/**
 * 把示例提示写进草稿：空草稿直接填入；已有内容时另起一段追加；已包含在末尾时不重复追加。
 */
export function applyExamplePrompt(draft: string, prompt: string): DraftApplyResult {
  const text = prompt.trim()
  if (!text) return { value: draft, caret: draft.length, changed: false }
  if (draft.trim() === '') {
    return { value: text, caret: text.length, changed: draft !== text }
  }
  if (draft.trimEnd().endsWith(text)) {
    return { value: draft, caret: draft.length, changed: false }
  }
  const value = `${draft.trimEnd()}\n${text}`
  return { value, caret: value.length, changed: true }
}

export interface ChatSendPreview {
  readonly kind: ChatSendPreviewKind
  /** 任何情况下草稿都不会被发送或清空。 */
  readonly keepsDraft: true
  readonly message: string
}

/**
 * 发送按钮的行为预览：只返回诚实的提示，不发送、不清空草稿、不创建会话。
 * 即使预览环境声称有更多能力，本函数也没有任何提交通道。
 */
export function previewChatSend(draft: string, spaceState: SpaceState): ChatSendPreview {
  if (!draft.trim()) {
    return {
      kind: 'empty',
      keepsDraft: true,
      message: '草稿还是空的：先写下需求，或点选一条示例提示，再试试发送预览。',
    }
  }
  if (spaceState !== 'ready') {
    return {
      kind: 'space-not-ready',
      keepsDraft: true,
      message: `当前空间尚未就绪（${CHAT_SPACE_STATE_TEXT[spaceState]}）：草稿保留在本页内存，未发送，也不会创建会话。`,
    }
  }
  return {
    kind: 'sdk-not-connected',
    keepsDraft: true,
    message: '尚未连接 SDK：草稿已保留在共享草稿中（未发送、未创建会话）。切页或放大右侧助手不会丢失，刷新页面后会清空。',
  }
}
