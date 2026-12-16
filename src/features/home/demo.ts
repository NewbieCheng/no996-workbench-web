// 演示场景与 UI 分开。这里的步骤只是可重播的样例，不是执行计划或调度器。
export const project = '青柚气泡水上新'
export const initialCopy = [
  '一开罐，青柚的清香先到了。午后加几块冰，听气泡慢慢冒出来。',
  '一口就能消除所有疲劳！今天的快乐，是一罐冰镇青柚气泡水。',
  '下班路上带两罐青柚气泡水，和朋友去河边吹吹风。',
]
export const posterTitle = '青柚入夏，气泡正好'
export const sellingPoints = '青柚清香、细密气泡、330 mL 便携罐装'
export const commerceDraft =
  '详情页首屏：青柚入夏，气泡正好。第一屏展示青柚切面与细密气泡，第二屏用手持罐身展示 330 mL 规格，第三屏呈现午后加冰的饮用场景。'
export const salesDraft =
  '顾客：一罐有多大？适合什么时候喝？\n苏禾：一罐是 330 mL，午后加冰喝，青柚的清香和细密的气泡会更突出。想带去聚会，还是自己喝？'

export const members = [
  {
    id: 'lead',
    name: '乔木',
    role: 'AI 总管',
    task: '理解需求 · 调度任务',
    color: '#d5682c',
    skill: '营销策划、任务分工',
  },
  {
    id: 'product',
    name: '林夏',
    role: '产品营销策划专家',
    task: '产品母文档 → 用户洞察 → 消费场景 → 卖点提炼',
    color: '#21867d',
    skill: '产品定位、用户洞察',
  },
  {
    id: 'writer',
    name: '阿言',
    role: '内容创作',
    task: '朋友圈 · 短视频 · 小红书 · 公众号',
    color: '#5476bd',
    skill: '社交写作、语气调整',
  },
  {
    id: 'designer',
    name: '小满',
    role: '视觉设计',
    task: '产品高清图 · 营销海报 · 海报复刻',
    color: '#ae5788',
    skill: '视觉创意、海报排版',
  },
  {
    id: 'commerce',
    name: '陆川',
    role: '电商转化',
    task: '详情页 · 卖货分镜',
    color: '#ac7225',
    skill: '详情页策划、卖货视频分镜',
  },
  {
    id: 'sales',
    name: '苏禾',
    role: '私域销售',
    task: '产品问答 · 话术分析',
    color: '#23839d',
    skill: '产品问答、销售话术分析',
  },
  {
    id: 'reviewer',
    name: '方舟',
    role: '内容合规审核',
    task: '检查宣传用语与事实依据',
    color: '#8064b9',
    skill: '内容合规、事实核查',
  },
] as const

export type Member = (typeof members)[number]
export type Person = Member['id']
export type FileKind = 'selling' | 'copy' | 'poster' | 'commerce' | 'sales' | 'review'
export const filenames: Record<FileKind, string> = {
  selling: '产品卖点清单',
  copy: '朋友圈文案 · 3 条',
  poster: '新品上市海报',
  commerce: '商品详情页',
  sales: '私域产品问答',
  review: '文案审核意见',
}
export const getMember = (id: string) => members.find((member) => member.id === id)!
export type Handoff = { from: Person; to: Person; text: string; file?: FileKind }
export const handoffs: Handoff[] = [
  { from: 'lead', to: 'product', text: '请结合产品母文档、目标用户和消费场景提炼卖点，给四条业务线共用。' },
  {
    from: 'product',
    to: 'writer',
    text: '卖点整理好了。请围绕午后、通勤、朋友聚会，各写一条朋友圈。',
    file: 'selling',
  },
  {
    from: 'product',
    to: 'designer',
    text: '这份清单也给你一份，海报重点突出青柚和细密气泡。',
    file: 'selling',
  },
  { from: 'product', to: 'commerce', text: '请把口感、规格和饮用场景拆成详情页的三屏。', file: 'selling' },
  { from: 'product', to: 'sales', text: '请围绕规格和饮用场景写一组社群问答。', file: 'selling' },
  { from: 'writer', to: 'reviewer', text: '三条朋友圈文案已经写好，请帮我审核。', file: 'copy' },
  { from: 'designer', to: 'reviewer', text: '上新海报已完成，请核对主视觉和标题。', file: 'poster' },
  { from: 'commerce', to: 'reviewer', text: '详情页已拆成三屏，请核对产品规格与描述。', file: 'commerce' },
  { from: 'sales', to: 'reviewer', text: '社群问答已整理，请检查有没有不当承诺。', file: 'sales' },
  {
    from: 'reviewer',
    to: 'writer',
    text: '第二条「消除所有疲劳」缺乏依据，建议改成具体的口感描述。',
    file: 'review',
  },
]

export function memberStatus(id: Person, step: number, revised: boolean) {
  const feedback = step === handoffs.length - 1
  const received = handoffs.slice(0, step + 1).some((h) => h.to === id)
  switch (id) {
    case 'lead':
      return !feedback ? '协调中' : revised ? '待复核' : '待处理'
    case 'product':
      return handoffs.slice(step + 1).some((h) => h.from === id) ? '策划中' : '已交付'
    case 'reviewer':
      return !received ? '待接收' : !feedback ? '审核中' : revised ? '待复核' : '已反馈'
    default:
      if (!received) return '待接收'
      if (id === 'writer' && feedback) return revised ? '待复核' : '待修改'
      if (handoffs.slice(0, step + 1).some((h) => h.from === id)) return id === 'writer' ? '待审核' : '已交付'
      return { writer: '撰写中', designer: '设计中', commerce: '编排中', sales: '整理中' }[id]
  }
}
