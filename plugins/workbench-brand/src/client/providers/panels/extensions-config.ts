/**
 * Static plugin catalog and display copy for the「预装与扩展插件」settings
 * section. Pure data only: no live package state and no credential handling.
 */
export interface PluginSpecMeta {
  readonly name: string
  readonly title: string
  readonly category: 'preinstalled' | 'optional'
  readonly summary: string
  readonly panelId?: string
}

export const PREINSTALLED_PLUGINS_META: readonly PluginSpecMeta[] = [
  {
    name: 'dsh-codex-subscription',
    title: 'Codex 订阅',
    category: 'preinstalled',
    summary: '提供 ChatGPT / Codex 订阅连接与 codex_image_generate 出图能力。',
  },
  {
    name: 'no996-workbench-memory',
    title: '我的记忆',
    category: 'preinstalled',
    summary: '直连 MyBrain 唯一正式库与记忆引擎，提供记忆面板与会话右栏。',
  },
  {
    name: 'no996-workbench-knowledge',
    title: '知识库',
    category: 'preinstalled',
    summary: '本地资料检索、只读引用与授权归集。',
  },
  {
    name: '@newbiecheng/dsh-no996-editor',
    title: '视频创作台（不加班剪辑）',
    category: 'preinstalled',
    summary: '对话分镜、剪辑、字幕动效与成片导出，自带 openfilm-video-editing 预设。',
    panelId: 'no996-openfilm',
  },
  {
    name: 'no996-workbench-team-presets',
    title: '团队协作预设',
    category: 'preinstalled',
    summary: '提供团队主管、文本创作、图片生成与独立审核四个原生协作预设。',
  },
]

export const OPTIONAL_PLUGINS_META: readonly PluginSpecMeta[] = [
  {
    name: 'dsh-opencode-go',
    title: 'OpenCode Go',
    category: 'optional',
    summary: '可选文本/识图模型插件（默认未预装，按需前往官方「插件」安装）。',
  },
]

export const EXTENSIONS_COPY = {
  eyebrow: '不加班工作台 · 插件说明',
  title: '预装与扩展插件',
  description: '工作台不负责模型接入，也不保管密钥。请按需在官方「插件」安装或启停插件，并在官方「模型」设置页完成登录、API 配置与默认模型选择。',
  refreshIdle: '刷新状态',
  refreshBusy: '刷新中…',
  intro: '新装带界面的插件会自动出现在左侧「插件拓展」分组，纯能力插件会以配置入口形式呈现。',
  openPlugins: '打开「插件」管理',
  openModels: '前往官方「模型」设置',
  preinstalledHeading: '默认预装核心插件',
  optionalHeading: '可选扩展（未预装）',
  userHeading: '已自行安装的扩展',
  openPanel: '打开面板',
  copyIdle: '复制包名',
  copyDone: '已复制',
  errorPrefix: '读取官方插件清单失败：',
  installedNotEnabled: '已安装（未启用）',
  managedPreinstalled: '受管预装',
  loading: '读取中…',
  enabled: '已启用',
  pendingRegistration: '待登记 / 未安装',
  optionalEnabled: '已自行启用',
  optionalInstalled: '已安装',
  optionalAvailable: '可选',
  userEnabled: '已启用',
  userDisabled: '未启用',
} as const
