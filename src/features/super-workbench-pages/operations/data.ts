/**
 * operations 离线示例数据：平面指挥、3D 空间、团队沟通、我的团队、岗位预设、
 * 编辑架构、我的项目、我的任务、待我审核九个视图共用。
 *
 * 所有人物、消息、附件、项目、任务与审核内容均为虚构样例，不来自真实会话、
 * 数据库或网络；页面只在当前页内存中演示交互，不写回任何正式数据。
 */

export type MissionTabId = 'control' | 'space' | 'group' | 'team'

export interface MissionTab {
  readonly id: MissionTabId
  readonly label: string
}

export const MISSION_TABS: readonly MissionTab[] = [
  { id: 'control', label: '平面指挥' },
  { id: 'space', label: '3D 空间' },
  { id: 'group', label: '团队沟通' },
  { id: 'team', label: '我的团队' },
]

/* ------------------------------------------------------------------ */
/* 像素头像（12×12 职业形象，虚构示例）                                 */
/* ------------------------------------------------------------------ */

export interface PixelPerson {
  readonly id: string
  readonly color: string
  readonly role: string
  readonly name: string
  readonly sub: string
  readonly pal: Readonly<Record<string, string>>
  readonly rows: readonly string[]
}

export const PIXEL_PEOPLE: Readonly<Record<string, PixelPerson>> = {
  lead: {
    id: 'lead', color: '#d5682c', role: 'AI总管', name: '乔木', sub: '调度与交办',
    pal: { h: '#593827', s: '#ffd6ae', e: '#33211a', m: '#c9785e', c: '#d5682c', w: '#fff1e2', a: '#ffd27d' },
    rows: ['....hhhh....', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhhssssshh.', '.hhsssssshh.', '..ssessess..', '..sssmmsss..', '...ssssss...', '....ssss....', '..cccccccc..', '.cccwwwwccc.', '.ccwwaawwcc.'],
  },
  product: {
    id: 'product', color: '#21867d', role: '产品营销策划专家', name: '林夏', sub: '卖点与场景',
    pal: { h: '#493326', g: '#2f5350', s: '#ffd6ae', e: '#33211a', m: '#c9785e', c: '#21867d', w: '#eafff8' },
    rows: ['....hhhh....', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhhhssshhh.', '.hhsssssshh.', '.hggeggeggh.', '.hhsssssshh.', '.hhssmmsshh.', '.hh.ssss.hh.', '..cccccccc..', '.cccccccccc.', '.ccccwwcccc.'],
  },
  writer: {
    id: 'writer', color: '#5476bd', role: '内容创作', name: '阿言', sub: '文案与脚本',
    pal: { a: '#8fb8f5', h: '#352d42', s: '#ffd6ae', e: '#2c2438', m: '#c9785e', c: '#5476bd' },
    rows: ['...aaaaaa...', '..aaaaaaaa..', '.aaaaaaaaaa.', '.aaahhhhhhh.', '.hhsssssshh.', '..ssessess..', '..sssmmsss..', '...ssssss...', '....ssss....', '..cccccccc..', '.cccccccccc.', '.cccaaaaccc.'],
  },
  designer: {
    id: 'designer', color: '#ae5788', role: '视觉设计', name: '小满', sub: '海报与主视觉',
    pal: { a: '#d982b6', h: '#5c3047', s: '#ffd6ae', e: '#3a2233', m: '#c9785e', c: '#ae5788', w: '#ffe2f0' },
    rows: ['....aaaa....', '..aaaaaaa...', '.aaaaaaaaa..', '.hhhsssshh..', '.hhsssssshh.', '..ssessess..', '..sssmmsss..', '..hssssssh..', '..hssssssh..', '..cccccccc..', '.cccccccccc.', '.ccccwwcccc.'],
  },
  commerce: {
    id: 'commerce', color: '#ac7225', role: '电商转化', name: '陆川', sub: '详情页与分屏',
    pal: { h: '#4a3222', H: '#77533a', s: '#ffd6ae', e: '#33231a', m: '#c9785e', c: '#ac7225', a: '#ffd27d', w: '#fff0da' },
    rows: ['...hhhhhh...', '..hhhhhhhh..', '.hhhHhhhhhh.', '.hhhssssshh.', '.hhsssssshh.', '..ssessess..', '..sssmmsss..', '...ssssss...', '....ssss....', '..cccaaccc..', '.cccccccccc.', '.ccccwaawcc.'],
  },
  sales: {
    id: 'sales', color: '#23839d', role: '私域销售', name: '苏禾', sub: '社群问答',
    pal: { h: '#2c3f50', s: '#ffd9b5', e: '#22313e', m: '#c9785e', c: '#23839d', a: '#ffd27d' },
    rows: ['...hhhhhh...', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhhssssshh.', '.hhsssssshhh', 'a.ssessess.h', 'a.sssmmsss.h', '..sssssssshh', '...ssssss.hh', '..cccccccchh', '.ccccccccchh', '.cccccccccc.'],
  },
  reviewer: {
    id: 'reviewer', color: '#8064b9', role: '内容合规审核', name: '方舟', sub: '事实与用语',
    pal: { h: '#bdb2d8', g: '#3c2e5b', s: '#ffe0c4', e: '#2f2545', m: '#c9785e', c: '#8064b9', a: '#ffd27d' },
    rows: ['.....hh.....', '....hhhh....', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhsssssshh.', '.hggeggeggh.', '.hhssmmsshh.', '..hssssssh..', '...ssssss...', '..cccccccc..', '.ccccaacccc.', '.cccccccccc.'],
  },
  me: {
    id: 'me', color: '#e0713a', role: '我', name: '我', sub: '本人',
    pal: { h: '#5b3a2a', s: '#ffd6ae', e: '#33221a', m: '#c9785e', c: '#c9673a', w: '#ffe9d9' },
    rows: ['....hhhh....', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhhhssshhh.', '.hhsssssshh.', '..ssessess..', '..sssmmsss..', '...ssssss...', '....ssss....', '..cccccccc..', '.cccccccccc.', '.cccwwwwccc.'],
  },
  ops: {
    id: 'ops', color: '#d5682c', role: '运营策划', name: '周予', sub: '选题与投放节奏',
    pal: { h: '#2f3a4a', s: '#ffd6ae', e: '#1f2630', m: '#c9785e', c: '#d5682c', w: '#fff1e2', a: '#ffd27d' },
    rows: ['....hhhh....', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhhssssshh.', '.hhsssssshh.', '..ssessess..', '..sssmmsss..', '...ssssss...', '....ssss....', '..cccccccc..', '.cccwwwwccc.', '.ccwwaawwcc.'],
  },
  data: {
    id: 'data', color: '#3f6fb5', role: '数据分析', name: '沈知', sub: '复盘与转化',
    pal: { h: '#493326', g: '#3b6a9c', s: '#ffd6ae', e: '#33211a', m: '#c9785e', c: '#3f6fb5', w: '#eaf4ff' },
    rows: ['....hhhh....', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhhhssshhh.', '.hhsssssshh.', '.hggeggeggh.', '.hhsssssshh.', '.hhssmmsshh.', '.hh.ssss.hh.', '..cccccccc..', '.cccccccccc.', '.ccccwwcccc.'],
  },
}

export function getPixelPerson(id: string): PixelPerson {
  return PIXEL_PEOPLE[id] ?? PIXEL_PEOPLE.me!
}

/* ------------------------------------------------------------------ */
/* 团队沟通                                                             */
/* ------------------------------------------------------------------ */

export interface GroupChannel {
  readonly id: string
  readonly label: string
  readonly sub: string
  readonly avatar: string
}

export const GROUP_CHANNELS: readonly GroupChannel[] = [
  { id: 'group', label: '项目群聊', sub: '全员接活 · 8 人', avatar: 'group' },
  { id: 'lead', label: 'AI总管', sub: '乔木 · 调度与交办', avatar: 'lead' },
  { id: 'product', label: '产品营销策划专家', sub: '林夏 · 卖点与场景', avatar: 'product' },
  { id: 'writer', label: '内容创作', sub: '阿言 · 文案与脚本', avatar: 'writer' },
  { id: 'designer', label: '视觉设计', sub: '小满 · 海报与主视觉', avatar: 'designer' },
  { id: 'commerce', label: '电商转化', sub: '陆川 · 详情页与分屏', avatar: 'commerce' },
  { id: 'sales', label: '私域销售', sub: '苏禾 · 社群问答', avatar: 'sales' },
  { id: 'reviewer', label: '内容合规审核', sub: '方舟 · 事实与用语', avatar: 'reviewer' },
]

export interface GroupAttachment {
  readonly name: string
  readonly meta: string
}

export interface GroupMessage {
  readonly id: string
  readonly from: string
  readonly to: string
  readonly time: string
  readonly text: string
  readonly file?: GroupAttachment
}

/** 项目群聊的离线示例交接记录；附件全部是虚构文件。 */
export const GROUP_BASE_MESSAGES: readonly GroupMessage[] = [
  { id: 'g-01', from: 'lead', to: 'me', time: '09:56', text: '今天青柚气泡水上新的物料由你汇总，请在 17:00 前对照清单确认。', file: { name: '上新物料清单.md', meta: '示例附件 · 6 KB' } },
  { id: 'g-02', from: 'lead', to: 'product', time: '10:02', text: '请结合产品母文档、目标用户和消费场景提炼卖点，给四条业务线共用。' },
  { id: 'g-03', from: 'product', to: 'writer', time: '10:08', text: '卖点整理好了。请围绕午后、通勤、朋友聚会，各写一条朋友圈。', file: { name: '产品卖点清单.md', meta: '示例附件 · 18 KB' } },
  { id: 'g-04', from: 'product', to: 'designer', time: '10:09', text: '这份清单也给你一份，海报重点突出青柚和细密气泡。', file: { name: '产品卖点清单.md', meta: '示例附件 · 18 KB' } },
  { id: 'g-05', from: 'writer', to: 'reviewer', time: '10:24', text: '三条朋友圈文案已经写好，请帮我审核。', file: { name: '朋友圈文案 · 3 条.md', meta: '示例附件 · 4 KB' } },
  { id: 'g-06', from: 'reviewer', to: 'writer', time: '10:31', text: '第二条「消除所有疲劳」缺乏依据，建议改成具体的口感描述。', file: { name: '文案审核意见.md', meta: '示例附件 · 3 KB' } },
  { id: 'g-07', from: 'designer', to: 'reviewer', time: '10:38', text: '上新海报排版稿已完成，请核对主视觉和标题。', file: { name: '新品上市海报.png', meta: '示例附件 · 2.8 MB' } },
  { id: 'g-08', from: 'commerce', to: 'reviewer', time: '10:40', text: '详情页已拆成三屏，请核对产品规格与描述。', file: { name: '商品详情页 · 三屏稿.md', meta: '示例附件 · 12 KB' } },
  { id: 'g-09', from: 'sales', to: 'reviewer', time: '10:45', text: '社群问答已整理，请检查有没有不当承诺。', file: { name: '私域产品问答.md', meta: '示例附件 · 9 KB' } },
  { id: 'g-10', from: 'reviewer', to: 'me', time: '10:52', text: '合规复核已完成：第 2、4 条已退回修改，其余可进入汇总确认。' },
]

export const GROUP_FLOW_STEPS: readonly string[] = ['总管派活', '策划提炼卖点', '四条业务线产出', '合规逐项复核', '总管汇总交付']

export const GROUP_MENTION_TARGETS: readonly { label: string; mention: string }[] = [
  { label: '@总管', mention: 'AI总管' },
  { label: '@产品策划', mention: '产品营销策划专家' },
  { label: '@内容创作', mention: '内容创作' },
  { label: '@视觉设计', mention: '视觉设计' },
  { label: '@电商转化', mention: '电商转化' },
  { label: '@私域销售', mention: '私域销售' },
  { label: '@合规审核', mention: '内容合规审核' },
]

export const GROUP_DEMO_ATTACHMENT = '青柚气泡水上新_项目简报.pdf'

/* ------------------------------------------------------------------ */
/* 我的团队 / 岗位预设                                                  */
/* ------------------------------------------------------------------ */

export interface TeamMember {
  readonly id: string
  readonly avatar: string
  readonly role: string
  readonly name: string
  readonly sub: string
  readonly duty: string
  readonly responsibilities: readonly string[]
  readonly relatedPresetIds: readonly string[]
}

export const TEAM_MEMBERS: readonly TeamMember[] = [
  { id: 'lead', avatar: 'lead', role: 'AI总管', name: '乔木', sub: '调度与交办', duty: '任务拆分、指派与进度复核', responsibilities: ['把需求拆成可交付的任务', '按岗位分派并跟进每一次交接', '汇总成果并提示待人工确认的事项'], relatedPresetIds: [] },
  { id: 'product', avatar: 'product', role: '产品营销策划专家', name: '林夏', sub: '卖点与场景', duty: '产品定位与选题', responsibilities: ['阅读产品资料与用户场景', '提炼有依据的卖点', '为内容和设计准备卖点清单'], relatedPresetIds: ['ops'] },
  { id: 'writer', avatar: 'writer', role: '内容创作', name: '阿言', sub: '文案与脚本', duty: '小红书笔记、公众号与脚本', responsibilities: ['按渠道撰写文案与脚本', '保留资料来源与用词边界', '送审前自检并附带修改说明'], relatedPresetIds: ['ops', 'video'] },
  { id: 'designer', avatar: 'designer', role: '视觉设计', name: '小满', sub: '海报与主视觉', duty: '商品主图和上市海报', responsibilities: ['把卖点转成主视觉', '输出海报与主图版式', '配合品牌与商品审核回改'], relatedPresetIds: ['visual'] },
  { id: 'commerce', avatar: 'commerce', role: '电商转化', name: '陆川', sub: '详情页与分屏', duty: '商品详情与卖点梳理', responsibilities: ['组织详情页的信息层级', '校对规格与卖点表达', '跟进审核意见并回改'], relatedPresetIds: ['visual', 'goodsAudit'] },
  { id: 'sales', avatar: 'sales', role: '私域销售', name: '苏禾', sub: '社群问答', duty: '社群问答和朋友圈运营', responsibilities: ['整理高频问题与参考回答', '按人设口吻运营朋友圈', '避免绝对化承诺并主动送审'], relatedPresetIds: ['ops'] },
  { id: 'reviewer', avatar: 'reviewer', role: '内容合规审核', name: '方舟', sub: '事实与用语', duty: '文案与产品信息复核', responsibilities: ['核对事实依据与表述边界', '区分业务审核与工具权限', '退回时写明原因与可执行建议'], relatedPresetIds: ['brandAudit', 'goodsAudit'] },
]

export const TEAM_NOTE = '岗位预设用于选择工作方法，实际成员以运行会话为准；当前成员均为离线示例，未启动任何会话。'

export interface RoleTemplate {
  readonly id: string
  readonly name: string
  readonly avatar: string
  readonly summary: string
  readonly duties: readonly string[]
  readonly deliverables: readonly string[]
}

export const ROLE_TEMPLATES: readonly RoleTemplate[] = [
  { id: 'ops', name: '运营策划', avatar: 'ops', summary: '制定选题方向与投放节奏', duties: ['拆解新品上市节奏与选题方向', '安排内容投放与复盘节点', '把需求对应到合适的执行岗位'], deliverables: ['选题清单', '投放节奏表'] },
  { id: 'visual', name: '视觉设计', avatar: 'designer', summary: '规划商品主图与场景', duties: ['确定主图与海报的视觉方向', '把卖点转成版式与场景提示', '整理可复用的视觉规范'], deliverables: ['主视觉稿', '版式规范'] },
  { id: 'video', name: '视频制作', avatar: 'writer', summary: '脚本与分镜设计', duties: ['拆分短视频结构与镜头', '标注画面、字幕与节奏点', '输出可拍摄或可生成的分镜'], deliverables: ['分镜脚本', '镜头清单'] },
  { id: 'data', name: '数据分析', avatar: 'data', summary: '复盘转化与销售表现', duties: ['整理指标口径与对比周期', '定位转化异常并给出假设', '输出复盘建议与待验证项'], deliverables: ['复盘摘要', '指标看板'] },
  { id: 'brandAudit', name: '品牌审核', avatar: 'reviewer', summary: '校对品牌风格', duties: ['检查用词与品牌口吻是否一致', '核对版式、颜色与标识使用', '给出可执行的修改意见'], deliverables: ['品牌审核意见'] },
  { id: 'goodsAudit', name: '商品审核', avatar: 'commerce', summary: '核实产品事实', duties: ['核对规格、成分与卖点依据', '排查绝对化或未经证实的表述', '标记需要回原岗位修改的条目'], deliverables: ['商品审核意见'] },
]

export const ROLE_PRESET_NOTE = '预设只决定工作方法，派活时再选择项目；不会自动创建成员、预设或会话（当前为离线示例）。'

/* ------------------------------------------------------------------ */
/* 协作架构（平面指挥 / 编辑架构）                                       */
/* ------------------------------------------------------------------ */

export type OrgNodeKind = 'commander' | 'lead' | 'role' | 'audit' | 'delivery'
export type OrgEdgeKind = 'report' | 'handoff' | 'return'

export interface OrgNode {
  readonly id: string
  readonly kind: OrgNodeKind
  readonly label: string
  readonly sub: string
  readonly hint: string
  readonly x: number
  readonly y: number
  readonly avatar?: string
  readonly custom?: boolean
}

export interface OrgEdge {
  readonly id: string
  readonly from: string
  readonly to: string
  readonly kind: OrgEdgeKind
  readonly label?: string
}

export interface OrgGraph {
  readonly nodes: readonly OrgNode[]
  readonly edges: readonly OrgEdge[]
}

export const ORG_REMOVABLE_KINDS: readonly OrgNodeKind[] = ['role', 'audit']

export const ORG_BOARD_VIEWBOX = { width: 1000, height: 560 } as const

export const ORG_NODE_KIND_LABEL: Readonly<Record<OrgNodeKind, string>> = {
  commander: '总指挥',
  lead: '负责人',
  role: '岗位',
  audit: '业务审核',
  delivery: '交付确认',
}

export const DEFAULT_ORG_GRAPH: OrgGraph = {
  nodes: [
    { id: 'commander', kind: 'commander', label: '总大脑 · 总指挥', sub: '交办与汇总', hint: '点击发起指令，或把需求交给总管拆解；所有内容均为示例，不会发送或派出成员。', x: 50, y: 9 },
    { id: 'lead-content', kind: 'lead', label: '内容负责人', sub: '内容方向与复核', hint: '统筹内容方向，连接策划、设计与品牌审核；示例负责人，不是已启动成员。', x: 30, y: 28 },
    { id: 'lead-commerce', kind: 'lead', label: '电商负责人', sub: '转化与上架', hint: '统筹电商转化，连接视频、数据与商品审核；示例负责人，不是已启动成员。', x: 70, y: 28 },
    { id: 'role-ops', kind: 'role', label: '运营策划', sub: '选题与投放节奏', hint: '制定选题方向与投放节奏；当前为岗位占位，未派出任务。', x: 14, y: 52, avatar: 'ops' },
    { id: 'role-visual', kind: 'role', label: '视觉设计', sub: '商品主图与场景', hint: '规划商品主图与场景；当前为岗位占位，未派出任务。', x: 38, y: 52, avatar: 'designer' },
    { id: 'role-video', kind: 'role', label: '视频制作', sub: '脚本与分镜设计', hint: '负责脚本与分镜设计；当前为岗位占位，未派出任务。', x: 62, y: 52, avatar: 'writer' },
    { id: 'role-data', kind: 'role', label: '数据分析', sub: '复盘转化与销售表现', hint: '复盘转化与销售表现；当前为岗位占位，未派出任务。', x: 86, y: 52, avatar: 'data' },
    { id: 'audit-brand', kind: 'audit', label: '品牌审核', sub: '校对品牌风格', hint: '业务审核：校对品牌风格与用词，区别于工具权限审批；当前不会改变真实审核状态。', x: 30, y: 73 },
    { id: 'audit-goods', kind: 'audit', label: '商品审核', sub: '核实产品事实', hint: '业务审核：核实产品事实与规格，区别于工具权限审批；当前不会改变真实审核状态。', x: 70, y: 73 },
    { id: 'delivery', kind: 'delivery', label: '确认交付', sub: '人工确认后归档', hint: '人工确认后才允许交付归档；当前仅示例，不会改变任何真实状态。', x: 50, y: 91 },
  ],
  edges: [
    { id: 'e-01', from: 'commander', to: 'lead-content', kind: 'report' },
    { id: 'e-02', from: 'commander', to: 'lead-commerce', kind: 'report' },
    { id: 'e-03', from: 'lead-content', to: 'role-ops', kind: 'report' },
    { id: 'e-04', from: 'lead-content', to: 'role-visual', kind: 'report' },
    { id: 'e-05', from: 'lead-commerce', to: 'role-video', kind: 'report' },
    { id: 'e-06', from: 'lead-commerce', to: 'role-data', kind: 'report' },
    { id: 'e-07', from: 'role-ops', to: 'audit-brand', kind: 'handoff' },
    { id: 'e-08', from: 'role-visual', to: 'audit-brand', kind: 'handoff' },
    { id: 'e-09', from: 'role-visual', to: 'audit-goods', kind: 'handoff' },
    { id: 'e-10', from: 'role-video', to: 'audit-goods', kind: 'handoff' },
    { id: 'e-11', from: 'role-data', to: 'audit-goods', kind: 'handoff' },
    { id: 'e-12', from: 'audit-brand', to: 'delivery', kind: 'handoff' },
    { id: 'e-13', from: 'audit-goods', to: 'delivery', kind: 'handoff' },
    { id: 'e-14', from: 'audit-goods', to: 'role-data', kind: 'return', label: '退回修改' },
  ],
}

export const ARCH_NOTE = '此页修改只保留在本页内存中，用于预览编辑交互；不会写入正式架构、不创建成员，返回平面指挥后恢复默认示例。'

/* ------------------------------------------------------------------ */
/* 我的项目 / 我的任务                                                  */
/* ------------------------------------------------------------------ */

export type TaskStatus = 'review' | 'revise' | 'deliver' | 'done'

export interface ProjectItem {
  readonly id: string
  readonly name: string
  readonly subtitle: string
  readonly status: 'review' | 'active' | 'archived'
  readonly statusLabel: string
  readonly description: string
  readonly nextStep: string
  readonly materials: readonly string[]
  readonly relatedTaskIds: readonly string[]
}

export const PROJECTS: readonly ProjectItem[] = [
  {
    id: 'qingyou', name: '青柚气泡水上新', subtitle: '上市海报和商品详情待审核', status: 'review', statusLabel: '待审核',
    description: '新品上市物料进入人工复核阶段，海报与详情页分别由品牌审核、商品审核跟进。',
    nextStep: '等待人工确认第 2 版商品文案与海报主视觉。',
    materials: ['产品卖点清单.md', '品牌表达规范', '新品审核清单'],
    relatedTaskIds: ['task-poster', 'task-detail', 'task-qa', 'task-review'],
  },
  {
    id: 'summer', name: '夏季社媒选题', subtitle: '备选主题整理中', status: 'active', statusLabel: '整理中',
    description: '围绕午后、通勤与朋友聚会整理选题，尚未进入派发。',
    nextStep: '补齐三个场景的人群与内容切入点。',
    materials: ['夏季选题池', '人设与写作风格'],
    relatedTaskIds: [],
  },
  {
    id: 'live', name: '直播间脚本梳理', subtitle: '已归档', status: 'archived', statusLabel: '已归档',
    description: '直播分段、互动提示与口播要点已归档为示例资料。',
    nextStep: '归档只读，不参与当前任务列表。',
    materials: ['直播间脚本 v2'],
    relatedTaskIds: [],
  },
]

export interface TaskStep {
  readonly label: string
  readonly state: 'done' | 'active' | 'todo'
}

export interface TaskItem {
  readonly id: string
  readonly title: string
  readonly routeFrom: string
  readonly routeTo: string
  readonly status: TaskStatus
  readonly statusLabel: string
  readonly summary: string
  readonly note: string
  readonly steps: readonly TaskStep[]
}

export const TASKS_PROJECT_NAME = '青柚气泡水上新'
export const TASKS_LEDE = '任务可以由多个岗位共同推进。'

export const TASKS: readonly TaskItem[] = [
  {
    id: 'task-poster', title: '核对新品上市海报', routeFrom: '视觉设计', routeTo: '品牌审核', status: 'review', statusLabel: '待审核',
    summary: '核对主视觉用词、品牌色和标题信息，审核通过后再进入汇总交付。',
    note: '审核中仅展示示例状态，不会催促成员或发送真实提醒。',
    steps: [{ label: '提交海报稿', state: 'done' }, { label: '品牌审核', state: 'active' }, { label: '汇总交付', state: 'todo' }],
  },
  {
    id: 'task-detail', title: '校对商品详情页', routeFrom: '电商转化', routeTo: '商品审核', status: 'review', statusLabel: '待复核',
    summary: '按三屏结构核对规格、卖点依据与描述用词。',
    note: '复核意见只存在于示例数据中，不会写回原稿。',
    steps: [{ label: '详情拆屏', state: 'done' }, { label: '商品审核', state: 'active' }, { label: '归档详情页', state: 'todo' }],
  },
  {
    id: 'task-qa', title: '修改私域产品问答', routeFrom: '内容合规审核', routeTo: '私域销售', status: 'revise', statusLabel: '待修改',
    summary: '按审核意见修改绝对化表述后重新提交，重新提交会保留新版本。',
    note: '已退回原岗位；当前只展示退回示例，不会真的派发修改任务。',
    steps: [{ label: '提交问答初稿', state: 'done' }, { label: '合规退回', state: 'done' }, { label: '原岗位回改中', state: 'active' }],
  },
  {
    id: 'task-review', title: '整理复盘数据', routeFrom: '数据分析', routeTo: '总指挥', status: 'deliver', statusLabel: '待交付',
    summary: '汇总上市首周的转化与互动指标，准备交付给总指挥确认。',
    note: '等待交付只是示例阶段，不会创建真实运行记录或回执。',
    steps: [{ label: '整理指标', state: 'done' }, { label: '等待交付', state: 'active' }, { label: '汇总归档', state: 'todo' }],
  },
]

/* ------------------------------------------------------------------ */
/* 待我审核                                                             */
/* ------------------------------------------------------------------ */

export interface ReviewItem {
  readonly id: string
  readonly title: string
  readonly kind: string
  readonly version: string
  readonly fromRole: string
  readonly avatar: string
  readonly statusLabel: string
  readonly excerptBefore: string
  readonly flagged: string
  readonly excerptAfter: string
  readonly source: string
  readonly note: string
  readonly suggestion: string
  readonly history: readonly string[]
}

export const REVIEW_TASK_LEDE = '青柚气泡水上新 · 以下 3 项为待我复核的离线示例稿件。'

export const REVIEW_ITEMS: readonly ReviewItem[] = [
  {
    id: 'copy-2', title: '商品文案', kind: '文案', version: '文案第 2 版', fromRole: '内容创作', avatar: 'writer', statusLabel: '待复核',
    excerptBefore: '青柚的微苦混着细密气泡。喝一口，', flagged: '消除所有疲劳', excerptAfter: '。',
    source: '团队沟通 · 文案审核意见.md（示例）',
    note: '「消除所有疲劳」缺乏依据，建议改成具体的口感描述。',
    suggestion: '改为「入口清爽，微苦回甘」，只描述可验证的口感。',
    history: ['10:24 内容创作提交初稿', '10:31 内容合规审核退回第二条', '刚刚 修改后重新提交，等待确认'],
  },
  {
    id: 'poster-1', title: '新品上市海报', kind: '海报', version: '主视觉第 1 版', fromRole: '视觉设计', avatar: 'designer', statusLabel: '待复核',
    excerptBefore: '青柚气泡水上新，', flagged: '轻卡零负担', excerptAfter: '，午后给自己一点清爽。',
    source: '团队沟通 · 新品上市海报.png（示例）',
    note: '主视觉未标注「图片示意」，且「轻卡零负担」缺少检测依据。',
    suggestion: '补充「图片示意」说明，删除未经证实的负担描述，保留口感与场景表达。',
    history: ['10:38 视觉设计提交排版稿', '10:42 自动规则提示：疑似绝对化用语', '等待人工复核'],
  },
  {
    id: 'qa-3', title: '私域产品问答', kind: '问答', version: '问答第 3 版', fromRole: '私域销售', avatar: 'sales', statusLabel: '待复核',
    excerptBefore: '关于饮用建议：青柚气泡水口感清爽，', flagged: '所有人都能喝', excerptAfter: '，请放心推荐。',
    source: '团队沟通 · 私域产品问答.md（示例）',
    note: '绝对化表述，未提醒特殊人群按产品标签选择。',
    suggestion: '改为「多数人可日常饮用，特殊人群请按产品标签选择」。',
    history: ['10:45 私域销售提交问答稿', '10:47 送审来源：社群问答整理', '等待人工复核'],
  },
]

export const REVIEW_NOTE = '业务审核只针对内容成果，区别于工具权限审批；当前仅离线示例，退回或通过都不会写回原稿、通知成员或改变真实审核状态。'
