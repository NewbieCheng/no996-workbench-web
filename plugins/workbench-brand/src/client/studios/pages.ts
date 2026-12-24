/** Stable studio navigation IDs. Page readiness does not imply AI execution. */
import type {
  StudioGroupDefinition,
  StudioGroupId,
  StudioIconName,
  StudioPageDefinition,
  StudioPageId,
} from './types.ts'

export const STUDIO_GROUPS: readonly StudioGroupDefinition[] = [
  { id: 'foundation', label: '资料与定位', order: 1 },
  { id: 'visual', label: '视觉设计', order: 2 },
  { id: 'copy', label: '文案内容', order: 3 },
  { id: 'media', label: '音视频', order: 4 },
  { id: 'materials', label: '素材拓展', order: 5 },
]

const GROUP_LABEL: Record<StudioGroupId, string> = {
  foundation: '资料与定位',
  visual: '视觉设计',
  copy: '文案内容',
  media: '音视频',
  materials: '素材拓展',
}

type PageInput = [
  pageId: StudioPageId,
  label: string,
  icon: StudioIconName,
  group: StudioGroupId,
  status: 'ready' | 'planned',
  summary: string,
  availabilityNote: string,
]

const INPUTS: readonly PageInput[] = [
  [
    'persona',
    '建立人设',
    'persona',
    'foundation',
    'ready',
    '填写「我是谁、写给谁、想怎么表达」，管理可撤销的人设引用。',
    '已可用：人设草稿、可取消引用、表达边界折叠与仅内存保存；不保存任何账号密码，不读取正式资料库。',
  ],
  [
    'product-hub',
    '产品中心',
    'product',
    'foundation',
    'ready',
    '维护产品基础信息与卖点，产品母资料仍由知识库持有。',
    '已可用：本地产品草稿、搜索、卖点依据标记、可取消引用与仅内存保存；不新增第二份正式产品库。',
  ],
  [
    'product-images',
    '产品细节图',
    'image',
    'visual',
    'ready',
    '规划白底主图、细节图与场景图，图片必须等待官方生图附件回执。',
    '已可用：构图草稿、参考图引用清单（可取消/排序）与本地版本；未连接真实图片执行时只交接草稿，不伪造图片或回执。',
  ],
  [
    'posters',
    '模板海报',
    'poster',
    'visual',
    'ready',
    '在模板上调整标题、尺寸与主视觉，与海报复刻共用编辑器。',
    '已可用：文字版式模板选择、标题/副标题草稿与本地版本；未连接真实图片执行时只交接草稿，不伪造样张或发布。',
  ],
  [
    'poster-remake',
    '海报复刻',
    'remake',
    'visual',
    'ready',
    '基于有权使用的参考图复刻构图，不能无图复刻。',
    '已可用：有权使用的参考图清单、构图说明与本地版本；无参考图时阻止复刻，未连接真实图片执行时不伪造图片。',
  ],
  [
    'detail-page',
    '电商详情页',
    'detail',
    'visual',
    'ready',
    '分屏编排详情文案与图片，复用内容与图片能力。',
    '已可用：本地分屏编排、逐屏文案草稿与单屏交接；未连接真实图片执行时不生成整页成品或假回执。',
  ],
  [
    'position',
    '产品定位',
    'position',
    'foundation',
    'ready',
    '梳理核心人群、使用场景与差异卖点，作为产品详情的定位模式。',
    '已可用：本地定位草稿、可取消产品与素材引用、事实/假设/建议分开确认；未连接分析时不会自动填写结论。',
  ],
  [
    'titles',
    '爆款标题',
    'titles',
    'copy',
    'ready',
    '围绕一个主题探索多条标题切入角度，逐条编辑、复制与做本地版本。',
    '已可用：表单、本地草稿、复制、本地版本与「带到 AI 对话」；真实生成需宿主提供已授权执行适配器与核验后的标题方法。',
  ],
  [
    'video-script',
    '短视频创作',
    'video',
    'copy',
    'ready',
    '按镜头整理短视频脚本与节奏，只输出文字脚本。',
    '已可用：主题/时长/引用表单、分镜段落（画面建议与口播）增删排序、本地版本与交接；只产文字脚本，不生成视频或配音。',
  ],
  [
    'live-script',
    '直播脚本',
    'live',
    'copy',
    'ready',
    '与视频脚本共用表单，编排直播段落、节奏与互动提示。',
    '已可用：流程段落（开场/讲解/互动/转场/收尾）、商品顺序与本地草稿；不生成直播画面、库存价格或自动开播。',
  ],
  [
    'xiaohongshu',
    '小红书快捷创作',
    'xiaohongshu',
    'copy',
    'ready',
    '图文笔记的标题、正文与发布前检查草稿。',
    '已可用：标题/正文/标签/配图建议、编辑与本地预览、引用取消与本地版本；不登录、不上传、不发布笔记。',
  ],
  [
    'wechat-article',
    '公众号快捷创作',
    'wechat',
    'copy',
    'ready',
    '公众号长文内容与排版草稿，审稿后再决定是否发布。',
    '已可用：标题/导语/小节/结尾、提纲生成小节框架、单节改写对照与本地版本；不自动群发或发布。',
  ],
  [
    'moments',
    '朋友圈快捷创作',
    'moments',
    'copy',
    'ready',
    '安排一条或多条朋友圈草稿，可逐条编辑、复制、做改写对照与本地版本。',
    '已可用：本地草稿、改写准备、复制、本地版本与「带到 AI 对话」；排期只作文字计划，不会自动排期或发布。',
  ],
  [
    'copy',
    '爆款文案',
    'copy',
    'copy',
    'ready',
    '同一内容创作预设下的通用营销文案模式，标题与正文分开。',
    '已可用：投放场景校验、标题与正文分开编辑/复制、引用与本地版本；真实通用文案方法未核验时不自动生成。',
  ],
  [
    'voice',
    '配音工坊',
    'voice',
    'media',
    'ready',
    '稿纸与配音参数；音频能力未接入前不显示试听或合成成功。',
    '已可用：稿纸输入、可核对音色（无则空态）、次要参数与仅内存草稿；真实合成未连接时明确禁用，不显示试听成功。',
  ],
  [
    'digital-human',
    '数字人',
    'avatar',
    'media',
    'ready',
    '整理口播形象与分段稿件；未授权不上传、不渲染。',
    '已可用：分段稿编辑、可核对形象（无则空态）与仅内存草稿；未连接时明确禁用成片，不上传素材、不渲染画面。',
  ],
  [
    'extension',
    '采集与素材',
    'materials',
    'materials',
    'ready',
    '选择已有知识库素材并带入当前业务页，不默认交给模型。',
    '已可用：来自宿主素材引用的搜索、显式勾选/取消、按 ID+版本去重与撤销；无可用素材时显示空态，不伪造采集或下载。',
  ],
]

export const STUDIO_PAGES: readonly StudioPageDefinition[] = INPUTS.map(
  ([pageId, label, icon, group, status, summary, availabilityNote], index) => ({
    pageId,
    label,
    icon,
    group,
    groupLabel: GROUP_LABEL[group],
    order: index + 1,
    status,
    summary,
    availabilityNote,
  }),
)

/**
 * Legacy pages that keep a main-panel route and storage history for old links
 * and deliveries but are merged into another surface and therefore no longer
 * offered as standalone navigation/creation entries. 产品定位 is reachable via
 * 产品中心 (product-hub).
 */
const MERGED_NAV_PAGE_IDS: ReadonlySet<StudioPageId> = new Set(['position'])

/** Whether a Studio page still has its own visible navigation/directory entry. */
export function isStudioNavPage(pageId: StudioPageId): boolean {
  return !MERGED_NAV_PAGE_IDS.has(pageId)
}

/** Visible business navigation list; legacy merged pages stay in STUDIO_PAGES only. */
export const STUDIO_NAV_PAGES: readonly StudioPageDefinition[] = STUDIO_PAGES
  .filter((page) => isStudioNavPage(page.pageId))

export const STUDIO_PAGE_IDS: readonly StudioPageId[] = STUDIO_PAGES.map((page) => page.pageId)

export const READY_STUDIO_PAGE_IDS: readonly StudioPageId[] = STUDIO_PAGES
  .filter((page) => page.status === 'ready')
  .map((page) => page.pageId)

export const STUDIO_PAGE_COUNT = STUDIO_PAGES.length

export function findStudioPage(pageId: string): StudioPageDefinition | undefined {
  return STUDIO_PAGES.find((page) => page.pageId === pageId)
}

export function getStudioPage(pageId: StudioPageId): StudioPageDefinition {
  const page = findStudioPage(pageId)
  if (!page) throw new Error(`未知的创作页面：${pageId}`)
  return page
}

export function pagesForGroup(group: StudioGroupId): readonly StudioPageDefinition[] {
  return STUDIO_NAV_PAGES.filter((page) => page.group === group)
}

export function isStudioPageReady(pageId: StudioPageId): boolean {
  return findStudioPage(pageId)?.status === 'ready'
}
