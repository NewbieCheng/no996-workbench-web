/**
 * media-studios 纯函数：模板引用、稿纸整理、时长估算、排期筛选与权限汇总。
 * 不接触 DOM、网络、存储或真实业务服务；Node 测试与页面组件共用。
 */
import {
  EXTENSION_BROWSERS,
  MOMENT_ACCOUNTS,
  MOMENT_DAYS,
  PANEL_DELIVERABLES,
  PANEL_TEMPLATES,
  VOICE_OPTIONS,
  type ExtensionBrowser,
  type ExtensionBrowserId,
  type ExtensionStep,
  type ExtensionSite,
  type MomentDayId,
  type MomentPost,
  type PanelCategoryFilter,
  type PanelDeliverable,
  type PanelTemplate,
  type VoiceOption,
} from './data.ts'

/* ------------------------------ 我的面板 ------------------------------ */

export function filterPanelTemplates(category: PanelCategoryFilter): readonly PanelTemplate[] {
  if (category === 'all') return PANEL_TEMPLATES
  return PANEL_TEMPLATES.filter((item) => item.category === category)
}

export function resolvePanelTemplate(
  templates: readonly PanelTemplate[],
  selectedId: string | null,
): PanelTemplate {
  return templates.find((item) => item.id === selectedId) ?? templates[0] ?? PANEL_TEMPLATES[0]
}

export function panelDeliverableLabel(value: PanelDeliverable): string {
  return PANEL_DELIVERABLES.find((item) => item.value === value)?.label ?? PANEL_DELIVERABLES[0].label
}

export function buildTemplateReference(
  template: PanelTemplate,
  project: string,
  deliverable: PanelDeliverable,
  requirement: string,
): string {
  const projectText = project.trim() || template.defaultProject
  const requirementText = requirement.trim() || template.defaultRequirement
  return [
    `> 引用面板《${template.name}》｜${template.fields.join('、')}`,
    `- 目标项目：${projectText}`,
    `- 交付形式：${panelDeliverableLabel(deliverable)}`,
    `- 本次要求：${requirementText}`,
  ].join('\n')
}

/** 仅在共享草稿尾部追加一份模板引用；已有相同引用时不重复追加。 */
export function appendTemplateReference(
  previous: string,
  template: PanelTemplate,
  project: string,
  deliverable: PanelDeliverable,
  requirement: string,
): { readonly draft: string; readonly added: boolean } {
  const snippet = buildTemplateReference(template, project, deliverable, requirement)
  if (previous.includes(snippet)) return { draft: previous, added: false }
  const base = previous.replace(/\s+$/u, '')
  return { draft: base ? `${base}\n\n${snippet}\n` : `${snippet}\n`, added: true }
}

/* ------------------------------ 通用开关 ------------------------------ */

export function toggleFlag(
  current: Readonly<Record<string, boolean>>,
  id: string,
): Readonly<Record<string, boolean>> {
  return { ...current, [id]: !current[id] }
}

/* ------------------------------ 配音工坊 ------------------------------ */

export function voiceChars(text: string): number {
  return Array.from(String(text ?? '').replace(/\s+/gu, '')).length
}

export function estimateVoiceSeconds(text: string, rate: number): number {
  const chars = voiceChars(text)
  if (!chars) return 0
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : 1
  return Math.max(1, Math.round(chars / 4.2 / safeRate))
}

export function formatVoiceDuration(seconds: number): string {
  const total = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0))
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export function rangePercent(value: number, min: number, max: number): number {
  if (!(max > min) || !Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, Math.round(((value - min) / (max - min)) * 100)))
}

export function formatRate(rate: number): string {
  return `${(Number.isFinite(rate) ? rate : 1).toFixed(1)}×`
}

export function voiceById(id: string): VoiceOption {
  return VOICE_OPTIONS.find((voice) => voice.id === id) ?? VOICE_OPTIONS[1]
}

/** 给每一非空段加上两个全角空格作为首行缩进；已缩进的行保持不变。 */
export function indentFirstLines(text: string): string {
  return String(text ?? '')
    .replace(/\r\n?/gu, '\n')
    .split('\n')
    .map((line) => {
      const trimmed = line.replace(/^[ \t\u3000]+/u, '')
      if (!trimmed) return ''
      if (line.startsWith('\u3000\u3000')) return line
      return `\u3000\u3000${trimmed}`
    })
    .join('\n')
}

/** 合并多余空行、去掉行尾空白与首尾空行；保留段落之间的一条空行。 */
export function tidyBlankLines(text: string): string {
  return String(text ?? '')
    .replace(/\r\n?/gu, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t\u3000]+$/u, ''))
    .join('\n')
    .replace(/\n{3,}/gu, '\n\n')
    .replace(/^\n+/u, '')
    .replace(/\n+$/u, '')
}

/* ------------------------------ 朋友圈运营 ------------------------------ */

export function resolveMomentDay(dayId: MomentDayId | string) {
  return MOMENT_DAYS.find((day) => day.id === dayId) ?? MOMENT_DAYS[0]
}

export function postsForDay(
  posts: readonly MomentPost[],
  filter: MomentDayId | 'all',
): readonly MomentPost[] {
  if (filter === 'all') return posts
  return posts.filter((post) => post.dayId === filter)
}

export function countPostsByDay(posts: readonly MomentPost[]): Readonly<Record<MomentDayId, number>> {
  const counts = { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 } as Record<MomentDayId, number>
  for (const post of posts) counts[post.dayId] += 1
  return counts
}

export function resolveMomentPost(
  posts: readonly MomentPost[],
  selectedId: string | null,
): MomentPost | null {
  return posts.find((post) => post.id === selectedId) ?? posts[0] ?? null
}

export function momentAccountLabel(accountId: string): string {
  return MOMENT_ACCOUNTS.find((account) => account.id === accountId)?.label ?? MOMENT_ACCOUNTS[0].label
}

export function buildMomentReference(post: MomentPost, copy: string, accountId: string): string {
  const day = resolveMomentDay(post.dayId)
  return [
    `> 朋友圈排期｜${day.label} ${post.time} · ${post.kind}`,
    copy.trim() || post.defaultCopy,
    `- 示例人设：${momentAccountLabel(accountId)}`,
  ].join('\n')
}

export function appendMomentReference(
  previous: string,
  post: MomentPost,
  copy: string,
  accountId: string,
): { readonly draft: string; readonly added: boolean } {
  const snippet = buildMomentReference(post, copy, accountId)
  if (previous.includes(snippet)) return { draft: previous, added: false }
  const base = previous.replace(/\s+$/u, '')
  return { draft: base ? `${base}\n\n${snippet}\n` : `${snippet}\n`, added: true }
}

/* ------------------------------ 数字人 ------------------------------ */

export type DigitalHumanCheckId = 'look' | 'voice' | 'script' | 'lip'

export interface DigitalHumanCheckItem {
  readonly id: DigitalHumanCheckId
  readonly label: string
  readonly detail: string
  readonly state: 'ok' | 'attention' | 'pending'
}

export function buildDigitalHumanChecklist(input: {
  readonly lookId: string
  readonly voiceId: string
  readonly script: string
  readonly rate: number
  readonly checked: boolean
}): readonly DigitalHumanCheckItem[] {
  const look = input.lookId.trim()
  const voice = input.voiceId.trim()
  const chars = voiceChars(input.script)
  const duration = formatVoiceDuration(estimateVoiceSeconds(input.script, input.rate))
  return [
    {
      id: 'look',
      label: '数字形象',
      detail: look ? `已选示例形象（${look}）` : '尚未选择示例形象',
      state: look ? 'ok' : 'attention',
    },
    {
      id: 'voice',
      label: '示例配音',
      detail: voice ? `已选示例音色（${voice}），语速 ${formatRate(input.rate)}` : '尚未选择示例音色',
      state: voice ? 'ok' : 'attention',
    },
    {
      id: 'script',
      label: '口播文稿',
      detail: chars >= 12 ? `${chars} 字 · 预计约 ${duration}` : '文稿过短，建议至少写满一句口播',
      state: chars >= 12 ? 'ok' : 'attention',
    },
    {
      id: 'lip',
      label: '口型预览',
      detail: input.checked ? '页内检查已完成，未合成视频、未调用模型' : '待预览：仅检查配置，不生成画面',
      state: input.checked ? 'ok' : 'pending',
    },
  ]
}

export function firstScriptLine(script: string): string {
  const line = String(script ?? '')
    .split(/\r?\n/u)
    .map((item) => item.trim())
    .find(Boolean)
  return line ?? ''
}

/* ------------------------------ 采集与素材 ------------------------------ */

export function extensionBrowserById(id: ExtensionBrowserId | string): ExtensionBrowser {
  return EXTENSION_BROWSERS.find((browser) => browser.id === id) ?? EXTENSION_BROWSERS[0]
}

export function extensionStepsFor(browserId: ExtensionBrowserId | string): readonly ExtensionStep[] {
  const browser = extensionBrowserById(browserId)
  const firefox = browser.id === 'firefox'
  return [
    {
      title: '下载并解压知源安装包',
      badge: '约 20 秒',
      desc: `点击左侧「获取知源安装包」，选择 ${browser.label} 版本下载后，解压到固定的文件夹。`,
    },
    {
      title: '打开浏览器扩展管理页',
      badge: '地址栏输入',
      desc: firefox
        ? '在地址栏输入下面的地址并回车，进入临时附加组件调试页。'
        : '在地址栏输入下面的地址并回车，进入扩展程序管理页。',
    },
    {
      title: '开启「开发者模式」',
      badge: '1 个开关',
      desc: firefox
        ? '在调试页顶部确认允许临时载入附加组件；首次使用请勾选已了解提示。'
        : '在扩展管理页的右上角打开「开发者模式」开关，页面会出现加载按钮。',
    },
    {
      title: firefox ? '临时载入附加组件并固定' : '加载已解压的扩展程序并固定',
      badge: '完成示例',
      desc: firefox
        ? `点击「临时载入附加组件」，选中 ${browser.folder}/manifest.json；再把知源固定到工具栏。重启浏览器后需重新载入。`
        : `点击「加载已解压的扩展程序」，选中 ${browser.folder} 文件夹；再把知源固定到工具栏，打开小红书或抖音就能采集。`,
    },
  ]
}

export function extensionZipName(browserId: ExtensionBrowserId | string): string {
  return `zhiyuan-${extensionBrowserById(browserId).id}-v3.7.9.zip`
}

export function clampExtensionStep(step: number, total = 4): number {
  if (!Number.isFinite(step)) return 0
  return Math.max(0, Math.min(Math.max(0, total - 1), Math.round(step)))
}

export function summarizeSitePermissions(
  sites: readonly ExtensionSite[],
  granted: Readonly<Record<string, boolean>>,
): { readonly granted: number; readonly total: number; readonly label: string } {
  const total = sites.length
  const count = sites.filter((site) => granted[site.id]).length
  const names = sites.filter((site) => granted[site.id]).map((site) => site.label)
  const label = count === 0
    ? `尚未选择站点（0 / ${total}）`
    : `已选 ${count} / ${total} 个站点：${names.join('、')}（仅页内示意）`
  return { granted: count, total, label }
}
