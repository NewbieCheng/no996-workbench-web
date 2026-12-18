import type { LocalReferencePageId } from '@/app/navigation'
import type { RoleTemplate } from './mission-model.ts'

/**
 * 我的员工与能力：把侧栏 18 个能力入口按“员工”的口径登记成一份本地静态花名册。
 * 它和 ROLE_TEMPLATES 一样只是本地说明与入口，不是 DSH 真实成员：
 * - 不建 Agent、不计入「真实成员」数量、没有运行状态；
 * - 「打开能力页」只是跳到对应工作页；
 * - 「带为群留言草稿」只把职责写进工作群输入，不自动发送。
 */
export type CapabilityGroupKey = 'content' | 'av' | 'extension' | 'account'

export interface CapabilityEmployee {
  /** 与 localReferenceNavigation 的页面 ID 一致。 */
  pageId: LocalReferencePageId
  name: string
  group: CapabilityGroupKey
  duty: string
  inputs: string
  outputs: string
  path: string
}

export const CAPABILITY_GROUP_LABELS: Record<CapabilityGroupKey, string> = {
  content: '内容创作',
  av: '音视频',
  extension: '插件拓展',
  account: '账号',
}

export const CAPABILITY_GROUP_ORDER: readonly CapabilityGroupKey[] = [
  'content',
  'av',
  'extension',
  'account',
]

export const CAPABILITY_EMPLOYEES: readonly CapabilityEmployee[] = [
  {
    pageId: 'persona',
    name: '人设账号卡',
    group: 'content',
    duty: '管好一个人设的账号定位、目标人群与账号包装，给其他创作能力当人设底稿。',
    inputs: '账号名、目标人群、风格样例',
    outputs: '人设主档与账号包装说明',
    path: '/workbench/persona',
  },
  {
    pageId: 'product-hub',
    name: '产品中心',
    group: 'content',
    duty: '整理产品资料、基础认知和三份母文档，给卖点和图文提供同一份事实。',
    inputs: '产品资料、规格价格与来源',
    outputs: '产品母文档 · 核心卖点 · 用户洞察',
    path: '/workbench/product-hub',
  },
  {
    pageId: 'product-images',
    name: '产品细节图',
    group: 'content',
    duty: '按白底、场景、卖点标注等用途出图位清单和产品细节图。',
    inputs: '产品实拍原图、输出用途',
    outputs: '图位清单与细节图成品',
    path: '/workbench/product-images',
  },
  {
    pageId: 'template-posters',
    name: '模板海报',
    group: 'content',
    duty: '复用海报模板，换文案、尺寸与主题，出可编辑的海报版式稿。',
    inputs: '海报模板、标题文案、尺寸',
    outputs: '海报版式稿',
    path: '/workbench/template-posters',
  },
  {
    pageId: 'poster-remake',
    name: '海报复刻',
    group: 'content',
    duty: '拆解参考海报的色彩、版式与文案，再用自己的文案做复刻。',
    inputs: '参考海报、替换文案、质检项',
    outputs: '拆解要点与复刻海报',
    path: '/workbench/poster-remake',
  },
  {
    pageId: 'detail-page',
    name: '电商详情页',
    group: 'content',
    duty: '从资料交接卡到五步分屏，出电商详情页的文案与分屏稿。',
    inputs: '产品事实、卖点、参数、图位',
    outputs: '五屏详情页分屏稿',
    path: '/workbench/detail-page',
  },
  {
    pageId: 'product-position',
    name: '产品定位',
    group: 'content',
    duty: '建产品档案，梳理定位、优势与营销表达底稿。',
    inputs: '产品档案、目标人群',
    outputs: '定位报告与营销表达底稿',
    path: '/workbench/product-position',
  },
  {
    pageId: 'titles',
    name: '爆款标题',
    group: 'content',
    duty: '围绕主题与受众，从不同角度出标题候选。',
    inputs: '主题、人群、句式偏好',
    outputs: '多版本标题候选',
    path: '/workbench/titles',
  },
  {
    pageId: 'video-script',
    name: '视频脚本',
    group: 'content',
    duty: '把想法整理成口播、画面与字幕的分镜脚本。',
    inputs: '选题、平台、时长',
    outputs: '分镜脚本与台词',
    path: '/workbench/video-script',
  },
  {
    pageId: 'live-script',
    name: '直播脚本',
    group: 'content',
    duty: '排直播节奏，准备流程、卖点与互动话术。',
    inputs: '货品、时段、促销条款',
    outputs: '直播流程与逐段话术',
    path: '/workbench/live-script',
  },
  {
    pageId: 'xiaohongshu',
    name: '小红书工坊',
    group: 'content',
    duty: '出小红书图文笔记的标题、正文、标签与内页图脚本。',
    inputs: '选题、素材、对标账号',
    outputs: '图文笔记稿与封面内页文案',
    path: '/workbench/xiaohongshu',
  },
  {
    pageId: 'wechat-article',
    name: '公众号工坊',
    group: 'content',
    duty: '出公众号长文的大纲、引文和排版稿。',
    inputs: '选题、资料、风格',
    outputs: '公众号长文排版稿',
    path: '/workbench/wechat-article',
  },
  {
    pageId: 'moments',
    name: '朋友圈运营',
    group: 'content',
    duty: '按周规划朋友圈节奏，逐天出三个版本的文案。',
    inputs: '人设、产品、渠道规则',
    outputs: '一周朋友圈排期与文案',
    path: '/workbench/moments',
  },
  {
    pageId: 'voice',
    name: '配音工坊',
    group: 'av',
    duty: '管理音色样本，把已审稿的文字转成配音。',
    inputs: '已审稿文字、音色样本',
    outputs: '分段配音音频',
    path: '/workbench/voice',
  },
  {
    pageId: 'digital-human',
    name: '数字人',
    group: 'av',
    duty: '准备人物素材与口播内容，合成数字人口播。',
    inputs: '人物素材、口播稿',
    outputs: '数字人口播视频',
    path: '/workbench/digital-human',
  },
  {
    pageId: 'extension',
    name: '采集与素材',
    group: 'extension',
    duty: '从合法来源采集单条笔记，导入素材库与知识引用。',
    inputs: '合法来源链接或笔记',
    outputs: '素材条目与知识引用',
    path: '/workbench/extension',
  },
  {
    pageId: 'account',
    name: '账号与资产',
    group: 'account',
    duty: '查看登录账号、积分余额与账本流水。',
    inputs: '本人业务账号',
    outputs: '账号与资产清单',
    path: '/workbench/account',
  },
  {
    pageId: 'membership',
    name: '会员方案',
    group: 'account',
    duty: '查看会员方案、创作权益与有效期。',
    inputs: '本人会员账号',
    outputs: '权益与方案清单',
    path: '/workbench/membership',
  },
]

export function capabilityEmployee(pageId: string): CapabilityEmployee | null {
  return CAPABILITY_EMPLOYEES.find((item) => item.pageId === pageId) ?? null
}

export function capabilityDraft(employee: CapabilityEmployee): string {
  return [
    `【能力员工】${employee.name}（${CAPABILITY_GROUP_LABELS[employee.group]}）`,
    `职责：${employee.duty}`,
    `需要输入：${employee.inputs}`,
    `交付：${employee.outputs}`,
    '（本地草稿，未发送、未创建成员；是否发送由本人确认。）',
  ].join('\n')
}

/** 复用群留言草稿通路时转成 RoleTemplate 形状。 */
export function capabilityRoleTemplate(employee: CapabilityEmployee): RoleTemplate {
  return {
    key: `capability:${employee.pageId}`,
    title: employee.name,
    duty: employee.duty,
    inputs: employee.inputs,
    handoff: employee.outputs,
  }
}