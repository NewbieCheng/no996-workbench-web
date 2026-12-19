/**
 * 不加班超级工作台 · 最小前端契约与本地预览模型。
 *
 * 这里只定义页面去向和显式标记为示例的数据，不创建 DSH 会话、不启动空间、
 * 不请求业务接口。真实接入时必须由服务端校验空间、工作区、会话与写入权限。
 */

export const SUPER_PREVIEW_PARAM = 'swb'
export const SUPER_PREVIEW_DEFAULT_VIEW = 'control'
export const SUPER_PREVIEW_CLASSIC_PATH = '/workbench/control'

export type SuperNavGroupId =
  | 'home'
  | 'agents'
  | 'tools'
  | 'projects'

export interface SuperNavGroupDefinition {
  id: SuperNavGroupId
  label: string
  description: string
}

export const SUPER_NAV_GROUPS: readonly SuperNavGroupDefinition[] = [
  { id: 'home', label: '总控台', description: '指挥、任务与复核' },
  { id: 'agents', label: '智能体', description: '岗位与团队协作' },
  { id: 'tools', label: '工具', description: '内容、电商与音视频' },
  { id: 'projects', label: '项目', description: '任务、交付与审核' },
] as const

export type SuperCapability =
  | 'page.read'
  | 'reference.preview'
  | 'draft.local'
  | 'space.read'
  | 'workspace.read'
  | 'session.read'
  | 'sdk.submit'

export type SuperPageId =
  | 'control'
  | 'space'
  | 'group'
  | 'team'
  | 'roles'
  | 'architecture'
  | 'projects'
  | 'tasks'
  | 'review'
  | 'persona'
  | 'archive'
  | 'product-hub'
  | 'position'
  | 'titles'
  | 'video-script'
  | 'live-script'
  | 'xiaohongshu'
  | 'wechat-article'
  | 'panels'
  | 'product-images'
  | 'posters'
  | 'poster-remake'
  | 'detail-page'
  | 'moments'
  | 'voice'
  | 'digital-human'
  | 'extension'

export interface SuperPageDefinition {
  id: SuperPageId
  group: SuperNavGroupId
  label: string
  description: string
  /** 现有圆角版中的真实组件挂载点；骨架阶段尚未迁移的页面只保留明确的空态。 */
  migrated: boolean
  requiredCapabilities: readonly SuperCapability[]
  previewNotice: string
}

type PageInput = [id: SuperPageId, group: SuperNavGroupId, label: string, description: string]

const definitions: readonly PageInput[] = [
  ['control', 'home', '平面指挥', '组织协作、任务分配、复核和退回。'],
  ['space', 'home', '3D 空间', '按工作空间查看场景与岗位占位。'],
  ['group', 'agents', '团队沟通', '项目群聊、岗位交接、附件与人工复核。'],
  ['team', 'agents', '我的团队', '团队与成员信息；岗位预设和实际成员分开。'],
  ['roles', 'agents', '岗位预设', '复用工作方法，不自动创建运行会话。'],
  ['architecture', 'agents', '编辑架构', '示例协作图支持新增和调整岗位关系。'],
  ['projects', 'projects', '我的项目', '项目关联工作区、任务、交付与参考资料。'],
  ['tasks', 'projects', '我的任务', '当前空间的任务列表与阶段摘要。'],
  ['review', 'home', '待我审核', '业务成果复核，区别于原生工具授权审批。'],
  ['persona', 'tools', '人设账号卡', '填写创作者定位、表达风格与边界。'],
  ['archive', 'tools', '人设档案', '查看和编辑一份人设的完整内容。'],
  ['product-hub', 'tools', '产品中心', '维护产品基础信息、卖点和母文档。'],
  ['position', 'tools', '产品定位', '梳理核心人群、场景和差异点。'],
  ['titles', 'tools', '爆款标题', '围绕主题探索不同标题切入角度。'],
  ['video-script', 'tools', '视频脚本', '按镜头整理短视频脚本与节奏。'],
  ['live-script', 'tools', '直播脚本', '编排直播段落、要点与互动提示。'],
  ['xiaohongshu', 'tools', '小红书工坊', '图文笔记的正文、图片和发布前检查。'],
  ['wechat-article', 'tools', '公众号工坊', '长文编辑、排版与审稿。'],
  ['panels', 'tools', '我的面板', '把做事方法保存成可复用的工作模板。'],
  ['product-images', 'tools', '产品细节图', '规划白底主图、口感细节与场景图。'],
  ['posters', 'tools', '模板海报', '调整海报模板、标题、尺寸和主视觉。'],
  ['poster-remake', 'tools', '海报复刻', '参考已授权构图，替换产品与文案。'],
  ['detail-page', 'tools', '电商详情页', '从资料到分屏内容和视觉预览。'],
  ['moments', 'tools', '朋友圈运营', '安排一周发圈主题与内容草稿。'],
  ['voice', 'tools', '配音工坊', '稿纸编辑、音色选择与参数试听。'],
  ['digital-human', 'tools', '数字人', '组织口播形象、声音与分段画面。'],
  ['extension', 'tools', '采集与素材', '查看采集插件状态、权限与安装说明。'],
] as const

function define(input: PageInput): SuperPageDefinition {
  const [id, group, label, description] = input
  return {
    id,
    group,
    label,
    description,
    migrated: false,
    requiredCapabilities: ['page.read', 'reference.preview', 'draft.local'],
    previewNotice: '布局已接入，业务组件尚未迁移；此处不提交任务或调用模型。',
  }
}

export const SUPER_PAGES: readonly SuperPageDefinition[] = definitions.map(define)

if (SUPER_PAGES.length !== 27 || new Set(SUPER_PAGES.map((page) => page.id)).size !== 27) {
  throw new Error('超级工作台预览资产必须包含 27 个唯一视图')
}

export function getSuperPage(id: SuperPageId): SuperPageDefinition {
  const found = SUPER_PAGES.find((page) => page.id === id)
  if (!found) throw new Error(`未知的超级工作台页面：${id}`)
  return found
}

export function superPagesForGroup(group: SuperNavGroupId): readonly SuperPageDefinition[] {
  return SUPER_PAGES.filter((page) => page.group === group)
}

export function parseSuperPreviewSearch(search: string): SuperPageId | null {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
  const raw = params.get(SUPER_PREVIEW_PARAM)
  if (raw === null) return null
  if (!raw || raw === '1') return SUPER_PREVIEW_DEFAULT_VIEW
  return SUPER_PAGES.some((page) => page.id === raw) ? (raw as SuperPageId) : null
}

export function superPreviewSearch(id: SuperPageId): string {
  return `?${new URLSearchParams({ [SUPER_PREVIEW_PARAM]: id }).toString()}`
}

export type SpaceState = 'stopped' | 'starting' | 'ready' | 'draining' | 'error'

export type SpaceId = string
export type WorkspaceRef = string
export type SessionRef = string
export type RunId = string

export interface SuperSpace {
  id: SpaceId
  label: string
  state: SpaceState
  sample: true
}

export interface SuperWorkspace {
  ref: WorkspaceRef
  spaceId: SpaceId
  label: string
  sample: true
}

export interface SuperSession {
  ref: SessionRef
  spaceId: SpaceId
  workspaceRef: WorkspaceRef
  title: string
  state: 'empty' | 'draft'
  sample: true
}

export interface ActiveBinding {
  windowId: string
  spaceId: SpaceId
  epoch: number
  workspaceRef: WorkspaceRef | null
  sessionRef: SessionRef | null
}

export interface RunRef {
  spaceId: SpaceId
  workspaceRef: WorkspaceRef
  sessionRef: SessionRef
  runId: RunId
  requestId: string
}

export interface SuperPreviewFixture {
  readonly spaces: readonly SuperSpace[]
  readonly workspaces: readonly SuperWorkspace[]
  /** 首次进入没有历史会话：空间是全新的，不读取个人日常环境。 */
  readonly sessions: readonly SuperSession[]
}

export const SUPER_PREVIEW_FIXTURE: SuperPreviewFixture = {
  spaces: [
    { id: 'sample-space-a', label: '内容工作室（示例空间）', state: 'ready', sample: true },
    { id: 'sample-space-b', label: '新店铺（示例空间）', state: 'stopped', sample: true },
  ],
  workspaces: [
    { ref: 'sample-workspace-a', spaceId: 'sample-space-a', label: '新品上市（示例工作区）', sample: true },
    { ref: 'sample-workspace-b', spaceId: 'sample-space-b', label: '店铺筹备（示例工作区）', sample: true },
  ],
  sessions: [],
}

/** 仅用于说明 UI 的端口形状；本文件不执行这些操作，也不表示后端已实现。 */
export interface SuperWorkbenchPorts {
  spaces: {
    list(): Promise<readonly SuperSpace[]>
    activate(spaceId: SpaceId): Promise<ActiveBinding>
  }
  workspaces: {
    list(spaceId: SpaceId): Promise<readonly SuperWorkspace[]>
    select(workspaceRef: WorkspaceRef): Promise<Pick<ActiveBinding, 'workspaceRef'>>
  }
  sessions: {
    list(spaceId: SpaceId, workspaceRef: WorkspaceRef): Promise<readonly SuperSession[]>
    bind(sessionRef: SessionRef): Promise<Pick<ActiveBinding, 'sessionRef'>>
  }
  execution: {
    /** 唯一执行边界；未提供时只能保存草稿，不能显示已发送。 */
    submit(request: RunRef): Promise<RunRef>
  }
}
