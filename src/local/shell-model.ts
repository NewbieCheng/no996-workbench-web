/**
 * 本地工作台壳层的纯逻辑（D06 / U0）。
 *
 * 这个模块不依赖 React、DOM、i18n 或任何旧业务服务，便于 Node 测试直接覆盖：
 * - 本地入口开放既有团队演示页；第二批再开放五页 UI 参考（U1–U5）；
 * - 总控台底部草稿何时交给 D05 面板、何时仍是明确标识的演示。
 */

export const LOCAL_TEAM_PAGES = ['control', 'team', 'memory', 'knowledge', 'projects'] as const
export type LocalTeamPage = (typeof LOCAL_TEAM_PAGES)[number]

/** 五页 UI 参考（U1–U5）的本地路由后缀，顺序与 §2.4 / 外部原页一致。 */
export const LOCAL_REFERENCE_PAGES = [
  'persona',
  'product-hub',
  'product-images',
  'template-posters',
  'poster-remake',
  'detail-page',
  'product-position',
  'titles',
  'video-script',
  'live-script',
  'xiaohongshu',
  'wechat-article',
  'moments',
  'voice',
  'digital-human',
  'extension',
  'account',
  'membership',
] as const
export type LocalReferencePage = (typeof LOCAL_REFERENCE_PAGES)[number]

export type LocalShellPage = LocalTeamPage | LocalReferencePage

/** 本地入口的首页 / 品牌链接 / 未知深链的回落目标。 */
export const LOCAL_HOME_PATH = '/workbench/control'

export function localTeamPath(page: LocalTeamPage): string {
  return `/workbench/${page}`
}

export function localReferencePath(page: LocalReferencePage): string {
  return `/workbench/${page}`
}

export type LocalPathDecision =
  | { kind: 'page'; page: LocalShellPage }
  | { kind: 'redirect'; to: string }
  | { kind: 'not-found' }

/**
 * 解析本地入口的 pathname。正常页面是 `/workbench/<team|reference page>`；
 * `/`、`/workbench` 以及直接打开 `local.html` 时回到本地总控台；
 * 其余路径不猜测业务页，按未找到处理。
 */
export function resolveLocalPath(pathname: string): LocalPathDecision {
  const trimmed = pathname.replace(/\/+$/, '') || '/'
  if (
    trimmed === '/' ||
    trimmed === '/workbench' ||
    trimmed === '/local.html' ||
    trimmed === '/workbench/local.html' ||
    trimmed === '/workbench/index.html'
  ) {
    return { kind: 'redirect', to: LOCAL_HOME_PATH }
  }
  const match = trimmed.match(/^\/workbench\/([^/]+)$/)
  if (
    match &&
    ((LOCAL_TEAM_PAGES as readonly string[]).includes(match[1]!) ||
      (LOCAL_REFERENCE_PAGES as readonly string[]).includes(match[1]!))
  ) {
    return { kind: 'page', page: match[1] as LocalShellPage }
  }
  return { kind: 'not-found' }
}

export type ComposeRequest = {
  /** 总控台底部输入框当前文本（可能未 trim 或为空）。 */
  text: string
  /** 当前在“团队沟通”标签：里面的消息属于页面级演示，不交给 AI 面板。 */
  chatting: boolean
  /** 是否处于本地工作台（传入了 onOpenAssistant，允许把普通工作安排作为草稿带出）。 */
  assistantEnabled: boolean
  /** D05 面板当前是否已打开（由 useAssistantPanelOpen 提供）。 */
  assistantOpen: boolean
}

export type ComposeOutcome =
  | { kind: 'ignore' }
  /** 面板已打开：不再通过总控台重复提交，也不清空用户正在写的文字。 */
  | { kind: 'assistant-open' }
  /** 本地普通工作安排：作为草稿交给唯一面板，由用户确认后发送，不自动提交。 */
  | { kind: 'handoff'; draft: string }
  /** 群聊 / @成员：仅页面内演示消息。 */
  | { kind: 'demo-chat'; text: string }
  /** 旧版非本地模式：确认演示方案弹窗。 */
  | { kind: 'demo-plan' }

/**
 * 决定总控台一次提交的去向。这是 D06「草稿→对话不自动发送」和
 * 「群聊/@成员仍为演示」的唯一判定点，组件只负责执行结果。
 */
export function planCompose(request: ComposeRequest): ComposeOutcome {
  const text = request.text.trim()
  if (!text) return { kind: 'ignore' }
  if (request.chatting) return { kind: 'demo-chat', text }
  if (request.assistantOpen) return { kind: 'assistant-open' }
  if (request.assistantEnabled) return { kind: 'handoff', draft: text }
  return { kind: 'demo-plan' }
}
