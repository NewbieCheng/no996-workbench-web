/**
 * 合规审核表单模型与示例数据。
 * 这里只放纯数据/默认值，不依赖 React、DOM 或宿主。
 */
export const channels = ['小红书', '抖音', '视频号', '未选平台']
export const reminders = [
  '检查封面、正文、评论引导与商业合作标识。',
  '对照视频字幕、口播、商品卡和价格承诺。',
  '核对视频或直播、挂载商品及外部联系方式。',
]
export const products = [
  ['菊花玫瑰花草茶', '普通食品'],
  ['复合维生素片', '保健食品'],
  ['手机摄影入门课', '一般商品或服务'],
]
export const categories = ['类别待确认', '普通食品', '药食同源食品', '保健食品', '营养补充剂', '其他健康产品']
export const groupLabels: Record<string, string> = {
  大健康: '大健康专项审核',
  平台: '平台内容合规',
  通用广告: '广告营销合规',
}
export const initial = {
  title: '',
  body: '',
  notes: '',
  category: categories[0],
  legal: categories[0],
  format: '图文笔记',
  purpose: '产品推广',
  product: null as string[] | null,
  manualHealth: null as boolean | null,
  adCheck: true,
  platformCheck: true,
  selected: [] as number[],
}
export type Form = typeof initial
export type Update = (change: Partial<Form>) => void

const sampleTitles = [
  '办公室里，我常备的那杯花草茶',
  '这款复合维生素片，适合哪些人？',
  '周末，带着手机学拍人像',
]
const sampleBodies = [
  [
    '下午忙完一轮，我会给自己泡一杯花草茶。',
    '每天一杯，帮你增强免疫力。',
    '今天全网最低价。',
    '加我微信，直接转账下单更便宜。',
    '这款里有菊花和玫瑰，配料表就在包装背面。',
  ].join('\n'),
  [
    '选购前，我会先看包装上的营养成分和每日用量。',
    '医生推荐，人人适用。',
    '研究表明，吃了可以增强免疫力。',
    '用户反馈三天见效。',
  ].join('\n'),
  [
    '这节课从找光线开始，练习室内和户外两种拍摄场景。',
    '零基础也保证学会！',
    '今天全网最低价。',
    '加我微信，直接转账报名。',
  ].join('\n'),
]
const sampleNotes = [
  '模拟标签标明普通食品，配料含菊花和玫瑰。',
  '假设标签为保健食品，尚未提供注册或备案凭证、批准功能与广告审查文件。',
  '示例大纲包含取景、构图和人像练习。',
]
const sampleSelected = [[0, 1], [2], [1]]

export function sample(i: number): Form {
  const product = products[i]
  return {
    ...initial,
    title: sampleTitles[i],
    body: sampleBodies[i],
    notes: sampleNotes[i],
    product,
    category: i === 2 ? categories[0] : product[1],
    selected: sampleSelected[i],
    format: i ? '短视频口播' : initial.format,
  }
}
