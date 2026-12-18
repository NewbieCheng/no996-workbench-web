// 演示场景与 UI 分开。这里的步骤只是可重播的样例，不是执行计划或调度器。
export const project = 'AI超级助理 · 内容创作'
export const initialCopy = [
  '每天写内容前，先把今天真实发生的一件事写下来，交给本地的 AI超级助理 出一版初稿。',
  '每次写内容都要把业务重讲一遍！自从把资料放进自己电脑上，先出一版初稿，省下的时间用来想观点。',
  '老板用 AI，第一步先梳理业务：用户从哪里来、如何转化、怎么经营。业务是核心，AI 是辅助工具。',
]
export const posterTitle = '把本人和业务，装进自己的 AI 工作台'
export const sellingPoints = '本地部署、一台电脑一套、用自己的经历资料、按改稿持续更新要求'
export const commerceDraft =
  '详情页首屏：把本人和业务，装进自己的 AI 工作台。第一屏展示本地部署和资料留在自己电脑上，第二屏展示个人经历、产品资料、客户常见问题和过往作品，第三屏呈现给素材、出初稿、改措辞的过程。'
export const salesDraft =
  '顾客：这个助理装在哪？适合什么人用？\n苏禾：本地部署，一台电脑一套，29,800 元/套，可远程或上门部署。当前聚焦内容创作，适合企业老板、创业者、个人 IP 创作者和业务负责人。模型调用费由客户自行承担。'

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
    name: '青禾',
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
    text: '卖点整理好了。请围绕朋友圈、短视频口播、公众号，各写一条内容。',
    file: 'selling',
  },
  {
    from: 'product',
    to: 'designer',
    text: '这份清单也给你一份，海报重点突出本地部署和用本人资料出初稿。',
    file: 'selling',
  },
  { from: 'product', to: 'commerce', text: '请把本地部署、交付内容和内容创作流程拆成详情页的三屏。', file: 'selling' },
  { from: 'product', to: 'sales', text: '请围绕价格、交付内容和适用人群写一组社群问答。', file: 'selling' },
  { from: 'writer', to: 'reviewer', text: '三条朋友圈文案已经写好，请帮我审核。', file: 'copy' },
  { from: 'designer', to: 'reviewer', text: '上新海报已完成，请核对主视觉和标题。', file: 'poster' },
  { from: 'commerce', to: 'reviewer', text: '详情页已拆成三屏，请核对产品规格与描述。', file: 'commerce' },
  { from: 'sales', to: 'reviewer', text: '社群问答已整理，请检查有没有不当承诺。', file: 'sales' },
  {
    from: 'reviewer',
    to: 'writer',
    text: '第二条「每次写内容都要把业务重讲一遍」说法偏绝对，建议改成具体的个人体验。',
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
