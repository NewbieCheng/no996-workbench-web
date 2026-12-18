/**
 * U8 产品定位 · UI 参考模型（纯函数、仅当前页面内存）。
 *
 * 约定：
 * - 这里的「AI超级助理」及报告正文按项目产品档案整理，仅用于界面预览；
 * - 不读取旧产品定位服务、浏览器数据库、旧 Agent、真实附件或任何账号数据；
 * - 页面需要的编辑先复制进本模型的 state，所有 reducer 更新都返回新对象，不改共享样例；
 * - 生成 / 优化 / 报告 / 历史都只是确定性的示例状态，不调用模型、不写持久存储、不生成文件。
 */

import {
  createPreviewNotice,
  demoCognition,
  demoDocs,
  demoProduct,
  missingMaterialsProduct,
  previewNotice,
  type UiPreviewNotice,
} from '../../../local/ui-reference/index.ts'

/* -------------------------------------------------------------------------- */
/* 产品记录（页面本地结构）                                                      */
/* -------------------------------------------------------------------------- */

export type ProductAnswerKey = 'usage' | 'current' | 'purchase' | 'delivery'

export type ProductAnswers = Record<ProductAnswerKey, string>

export type ProductAttachmentKind = 'txt' | 'md' | 'docx' | 'other'
export type ProductAttachmentStatus = 'uploading' | 'parsed' | 'unsupported' | 'failed'

export interface ProductAttachment {
  id: string
  fileName: string
  size: number
  kind: ProductAttachmentKind
  status: ProductAttachmentStatus
  text?: string
  error?: string
}

export interface ProductSpecRow {
  id: string
  name: string
  price: string
}

export interface ProductRecord {
  id: string
  name: string
  type: string
  specs: ProductSpecRow[]
  answers: ProductAnswers
  attachments: ProductAttachment[]
  updatedLabel: string
}

export interface ProductFieldErrors {
  name?: string
  type?: string
  specs?: string
}

export const EMPTY_ANSWERS: ProductAnswers = {
  usage: '',
  current: '',
  purchase: '',
  delivery: '',
}

export const TYPE_PRESETS = [
  '实体商品',
  '课程 / 训练营',
  '咨询 / 服务',
  '软件 / 工具',
  '会员 / 订阅',
  '线下活动',
] as const

export const ANSWER_QUESTIONS: ReadonlyArray<{
  key: ProductAnswerKey
  title: string
  hint: string
}> = [
  {
    key: 'usage',
    title: '怎么用？客户最终得到什么？',
    hint: '简述使用或服务过程；计划中的可注明。',
  },
  {
    key: 'current',
    title: '客户现在怎么解决？最不满什么？',
    hint: '其他产品、工具、人工、外包或自行解决均可。',
  },
  {
    key: 'purchase',
    title: '购买前常犹豫什么？有无退款/停用反馈？',
    hint: '尽量写真实问题或原话；暂无填「暂无」。',
  },
  {
    key: 'delivery',
    title: '交付到什么算完成？使用前需什么条件？',
    hint: '交付标准、客户需准备或配合的事项。',
  },
]

/** 补丁 04 的「AI超级助理」培训资料，作为示例入口里的产品第 1 题正文。 */
export const AI_ASSISTANT_USAGE =
  '目前主打内容创作，面向企业老板、创业者、个人 IP 创作者和业务负责人。客户用自己的个人经历、产品资料、客户常见问题和过往作品建立资料库。以写朋友圈为例，提供当天的素材和想传达的观点，让助理参考本人语气和产品信息写出初稿。客户核对事实、修改措辞，把改稿和原因整理成下一次写作的参考。客户经营、销售跟进和经营分析列入后续规划，不在本次交付范围内。'

export const AI_PRODUCT_ID = 'ai-assistant-product'
export const DEMO_ID = demoProduct.id
export const MISSING_ID = missingMaterialsProduct.id

function createAiAssistantProduct(): ProductRecord {
  return {
    id: AI_PRODUCT_ID,
    name: 'AI超级助理',
    type: 'AI 内容创作工作台及本地部署、训练指导服务',
    specs: [{ id: 'spec-ai-1', name: '一台电脑一套', price: '29,800 元 / 套（示例）' }],
    answers: {
      usage: AI_ASSISTANT_USAGE,
      current:
        '待客户访谈验证。可能的做法包括自己写、交给运营同事写，或使用通用 AI 工具。重点了解每次要花多少时间重复介绍业务、核对产品信息，以及把文案改成自己的口吻。',
      purchase:
        '费用说明：每套 29,800 元，限一台电脑。模型调用费由客户自行承担。选择上门部署时，客户另行承担交通和住宿费用。除此之外不另收费。尚未提供真实购买顾虑、退款或停用反馈。',
      delivery:
        '可远程部署，也可上门部署。客户最终获得一套部署完成的 AI 超级助理工作台、一套能独立操作的内容创作流程，以及一套持续训练和优化助理的方法。建议客户准备使用电脑、模型接入条件、个人与业务资料和可使用的内容样稿。建议现场验收时由客户独立完成一次从输入素材、生成初稿到修改定稿的操作，并演示如何补充资料与更新写作要求。具体交付时间、培训和售后安排另行约定。',
    },
    attachments: SAMPLE_ATTACHMENTS.slice(0, 2).map((sample, index) => ({
      id: `att-ai-${index + 1}`,
      fileName: sample.fileName,
      size: 4200 + sample.content.length * 2,
      kind: sample.kind,
      status: 'parsed',
      text: sample.content,
    })),
    updatedLabel: '示例修订 · 2026-12-16（本地预览）',
  }
}

function createDemoProductRecord(): ProductRecord {
  return {
    id: DEMO_ID,
    name: demoProduct.name,
    type: demoProduct.category,
    specs: [{ id: 'spec-demo-1', name: '一台电脑一套', price: '29,800 元 / 套' }],
    answers: {
      usage: demoProduct.description,
      current: '自己写、交给运营同事写，或用通用 AI 工具；担心每次重复介绍业务、初稿不像本人。',
      purchase: demoProduct.sellingPoints.join('；'),
      delivery: `适用场景：${demoProduct.scenarios.join(' / ')}（示例）。`,
    },
    attachments: demoProduct.materials.map((material, index) => ({
      id: `att-demo-${index + 1}`,
      fileName: material.kind === 'document' ? `${material.label}.md` : `${material.label}.txt`,
      size: 1600 + material.content.length * 2,
      kind: material.kind === 'document' ? 'md' : 'txt',
      status: 'parsed',
      text: material.content,
    })),
    updatedLabel: '示例修订 · 2026-12-15（本地预览）',
  }
}

function createMissingProductRecord(): ProductRecord {
  return {
    id: MISSING_ID,
    name: missingMaterialsProduct.name,
    type: missingMaterialsProduct.category,
    specs: [{ id: 'spec-missing-1', name: '企业版（待补资料）', price: '价格待补充' }],
    answers: { ...EMPTY_ANSWERS },
    attachments: [],
    updatedLabel: '待补充资料（本地示例）',
  }
}

/* -------------------------------------------------------------------------- */
/* 示例资料：添加资料弹层只展示这些虚构文档，不读取真实文件                        */
/* -------------------------------------------------------------------------- */

export interface SampleAttachmentOption {
  id: string
  fileName: string
  sizeLabel: string
  kind: ProductAttachmentKind
  content: string
  unsupported?: string
}

export const SAMPLE_ATTACHMENTS: ReadonlyArray<SampleAttachmentOption> = [
  {
    id: 'sample-service',
    fileName: 'AI超级助理 · 服务与交付说明（示例）.txt',
    sizeLabel: '约 6 KB',
    kind: 'txt',
    content:
      '示例资料：服务内容为本地部署 AI 内容创作工作台、内容创作流程与持续训练方法。可远程或上门部署，具体交付时间、培训和售后安排另行约定。（虚构文本，仅用于界面预览）',
  },
  {
    id: 'sample-interview',
    fileName: '客户访谈摘录（示例）.md',
    sizeLabel: '约 4 KB',
    kind: 'md',
    content:
      '示例资料：客户希望减少重复介绍业务，让 AI 先按本人语气写出初稿，再由本人核对事实与措辞。以上为虚构访谈摘录，不代表真实客户反馈。',
  },
  {
    id: 'sample-price',
    fileName: '报价与交付清单（示例）.docx',
    sizeLabel: '约 9 KB',
    kind: 'docx',
    content:
      '示例资料：每套 29,800 元，限一台电脑；模型调用费由客户自行承担；上门部署的交通与住宿由客户另行承担。（虚构报价，仅用于界面预览）',
  },
  {
    id: 'sample-image',
    fileName: '产品包装照片（示例）.png',
    sizeLabel: '约 120 KB',
    kind: 'other',
    content: '',
    unsupported: '仅支持 TXT、Markdown 或 Word(.docx)（示例提示）',
  },
]

/* -------------------------------------------------------------------------- */
/* 报告视图模型（只用于本页示例渲染，结构参考原报告）                            */
/* -------------------------------------------------------------------------- */

export interface ReportField {
  label: string
  value: string
}

export interface ReportTable {
  headers: string[]
  rows: string[][]
}

export interface ReportGroup {
  title?: string
  paragraphs: string[]
  fields: ReportField[]
  bullets: string[]
  quotes: string[]
  tables: ReportTable[]
}

export interface ReportItem {
  id: string
  title: string
  tag?: string
  groups: ReportGroup[]
}

export interface ReportBlock {
  id: string
  heading: string
  groups: ReportGroup[]
  items: ReportItem[]
}

export interface ReportChapter {
  index: number
  title: string
  blocks: ReportBlock[]
}

export interface ProductReportView {
  title: string
  summary: string
  meta: ReportField[]
  chapters: ReportChapter[]
  unrecognized: ReportBlock[]
}

export interface ReportSnapshot {
  id: string
  productId: string
  versionLabel: string
  createdAtLabel: string
  templateVersion: 'v1'
  status: 'succeeded'
  markdown: string
  view: ProductReportView
}

export interface ProductHistoryEntry {
  id: string
  productId: string
  kind: 'report' | 'failure'
  reportId?: string
  title: string
  versionLabel: string
  createdAtLabel: string
  error?: string
}

/* -------------------------------------------------------------------------- */
/* 小工具                                                                      */
/* -------------------------------------------------------------------------- */

function group(init: Partial<ReportGroup> = {}): ReportGroup {
  return {
    title: init.title,
    paragraphs: init.paragraphs ?? [],
    fields: init.fields ?? [],
    bullets: init.bullets ?? [],
    quotes: init.quotes ?? [],
    tables: init.tables ?? [],
  }
}

function fields(...pairs: Array<[string, string]>): ReportField[] {
  return pairs.map(([label, value]) => ({ label, value }))
}

function block(id: string, heading: string, groups: ReportGroup[] = [], items: ReportItem[] = []): ReportBlock {
  return { id, heading, groups, items }
}

function item(id: string, title: string, groups: ReportGroup[], tag?: string): ReportItem {
  return { id, title, tag, groups }
}

/* -------------------------------------------------------------------------- */
/* 示例报告：AI超级助理                                                        */
/* -------------------------------------------------------------------------- */

function createAiReportView(): ProductReportView {
  return {
    title: 'AI超级助理',
    summary:
      '面向企业老板、创业者与个人 IP 创作者的本地 AI 内容创作工作台：把个人经历、产品资料与改稿记录沉淀成专属助理，先解决朋友圈等内容的初稿与口吻统一问题。',
    meta: [
      { label: '产品类别', value: '软件 / 工具 · 本地部署' },
      { label: '当前阶段', value: '示例方案已整理（待客户访谈验证）' },
      { label: '产品价格', value: '29,800 元 / 套（示例）' },
      { label: '交付形式', value: '远程或上门部署 + 训练指导（示例）' },
    ],
    chapters: [
      {
        index: 1,
        title: '产品与定位',
        blocks: [
          block('ai-1-1', '建议优先采用的产品定位', [
            group({
              paragraphs: [
                '面向有稳定业务资料、需要持续产出内容的企业老板、创业者与个人 IP 创作者，用本地部署的 AI 超级助理先解决「每次都要重讲业务、初稿不像本人」的问题：客户提供当天素材与观点，助理结合产品资料和过往改稿写出初稿，再由本人核对事实、调整措辞。',
              ],
            }),
          ]),
          block('ai-1-2', '核心客户价值', [
            group({
              paragraphs: [
                '让客户少重复介绍业务、少从零开头：一条内容从「今天写什么」到「有初稿可改」，并在逐次改稿中形成可复用的写作参考。',
              ],
            }),
          ]),
          block('ai-1-3', '可以优先服务哪些人', [], [
            item(
              'ai-person-1',
              '人群 1：企业老板',
              [
                group({
                  fields: fields(
                    ['服务谁', '目前主打内容创作、由本人或小团队负责对外表达的企业老板'],
                    ['何时需要', '需要持续写朋友圈、客户故事或产品介绍时'],
                    ['带来什么', '初稿更快、更接近本人语气，事实仍由本人把关'],
                    ['为何选择', '本地部署，用自己的业务资料训练，不依赖通用模型的通用话术'],
                  ),
                }),
              ],
              '建议优先聚焦',
            ),
            item('ai-person-2', '人群 2：个人 IP 创作者', [
              group({
                fields: fields(
                  ['服务谁', '有稳定内容更新、但经常卡在开头的个人 IP 创作者'],
                  ['何时需要', '准备连更、复盘过往作品或整理客户案例时'],
                  ['带来什么', '把当天的真实素材写成更像本人的初稿'],
                  ['为何选择', '把改稿与原因沉淀成下一次写作的参考'],
                ),
              }),
            ]),
          ]),
        ],
      },
      {
        index: 2,
        title: '客户与购买动机',
        blocks: [
          block('ai-2-1', '最值得服务的客户', [], [
            item('ai-customer-1', '持续输出的企业老板', [
              group({
                fields: fields(
                  ['关键特征', '有清晰业务与稳定客户来源，需要本人持续对外表达'],
                  ['当前处境', '每次写内容都要重复介绍业务，初稿常像通用广告'],
                  ['购买条件', '愿意准备个人经历、产品资料与过往作品等资料'],
                ),
              }),
              group({
                title: '使用与购买角色',
                fields: fields(
                  ['使用者', '企业老板本人或其内容助理'],
                  ['付费者', '企业老板'],
                  ['决策者', '企业老板'],
                ),
              }),
            ]),
          ]),
          block('ai-2-2', '当前不适合的客户', [
            group({
              bullets: [
                '只想要「一键爆款」、不愿提供真实业务资料的人',
                '暂时没有稳定产品或服务，也没有可公开案例的团队',
              ],
            }),
          ]),
          block('ai-2-3', '客户在什么情况下会想买', [
            group({
              bullets: [
                '连续几天为写一条朋友圈反复开头时',
                '发现通用 AI 写出来的内容「像广告、不像自己」时',
                '需要把过往作品、客户常见问题和改稿整理成可复用资料时',
              ],
            }),
          ]),
          block('ai-2-4', '客户需求如何形成购买理由', [
            group({
              paragraphs: [
                '客户真正想买的不是「更多文案」，而是少花时间重复解释自己的业务，并让初稿有一个可以继续修改的起点；本地部署与资料沉淀让这份信任更容易建立。',
              ],
            }),
          ]),
        ],
      },
      {
        index: 3,
        title: '价值与优势',
        blocks: [
          block('ai-3-1', '最值得主打的产品优势', [], [
            item('ai-edge-1', '优势 1：本地业务资料驱动', [
              group({
                fields: fields(
                  ['优势表达', '用自己的产品资料、过往作品与改稿记录建立助理的工作依据'],
                  ['对应人群与场景', '有稳定业务资料、持续更新的企业老板与个人 IP 创作者'],
                ),
              }),
            ]),
            item('ai-edge-2', '优势 2：先出初稿，再由本人把关', [
              group({
                fields: fields(
                  ['优势表达', '助理写初稿，客户核对事实、措辞与表达边界'],
                  ['对应人群与场景', '对事实准确性和个人口吻有要求的内容创作者'],
                ),
              }),
            ]),
          ]),
          block('ai-3-2', '用户说服逻辑链', [
            group({
              bullets: [
                '重复介绍业务 → 每次从零开始 → 需要可复用的业务资料库',
                '通用 AI 初稿像广告 → 需要参考本人语气与过往改稿',
                '本地部署 → 资料由自己掌握 → 更愿意持续补充和校正',
              ],
            }),
          ]),
          block('ai-3-3', '有什么独特经验与方法', [
            group({
              paragraphs: [
                '示例方法：以「当天素材 + 想表达的观点」为输入，结合产品资料写出初稿；客户核对事实、修改措辞后，把改稿和原因整理进下一次写作参考。',
              ],
            }),
          ]),
        ],
      },
      {
        index: 4,
        title: '信任素材',
        blocks: [
          block('ai-4-1', '可用的信任素材', [], [
            item('ai-trust-1', '可公开的服务与交付说明（示例）', [
              group({
                bullets: [
                  '部署方式：可远程部署，也可上门部署',
                  '交付物：部署完成的工作台、可独立操作的内容创作流程、持续训练与优化方法',
                  '建议验收：客户独立完成一次从输入素材、生成初稿到修改定稿的操作',
                ],
              }),
            ]),
          ]),
          block('ai-4-2', '需要谨慎使用的内容', [
            group({
              bullets: [
                '不得把「尚未提供」的购买顾虑、退款或停用反馈写成客户证言',
                '课程或服务效果不能承诺具体收益，应说明需由本人核对事实',
              ],
            }),
          ]),
        ],
      },
      {
        index: 5,
        title: '购买与表达',
        blocks: [
          block('ai-5-1', '可以直接调用的核心表达', [], [
            item('ai-core-1', '一句话产品定位', [
              group({
                paragraphs: [
                  '一套装在本地电脑里的 AI 内容创作工作台：用你自己的业务资料，先写出更像本人的初稿。',
                ],
              }),
            ]),
            item('ai-core-2', '一句话客户价值', [
              group({ paragraphs: ['少重复介绍业务，每次写内容都快一点开始。'] }),
            ]),
            item('ai-core-3', '核心卖点：把重复介绍业务的时间省下来', [
              group({
                fields: fields(
                  ['卖点表达', '把产品资料、客户常见问题与改稿记录放进助理，下次写内容先有初稿可改'],
                  ['客户利益', '不用每次从零讲业务，把时间留给核对事实和决定表达'],
                  ['对应优势', '本地业务资料驱动 + 每次改稿沉淀'],
                ),
              }),
            ]),
          ]),
          block('ai-5-2', '产品介绍参考', [], [
            item('ai-intro-1', '30 秒产品介绍', [
              group({
                paragraphs: [
                  'AI超级助理是一套本地部署的内容创作工作台。你可以把产品资料、过往作品和改稿记录放进去，再给它当天的素材和想表达的观点，它会先写出一版初稿；你核对事实、修改措辞，再把改稿原因留作下一次的参考。',
                ],
              }),
            ]),
          ]),
          block('ai-5-3', '客户为什么值得买', [], [
            item('ai-reason-1', '购买理由：让每次写内容都有一个可以修改的起点', [
              group({
                paragraphs: ['不用从空白文档开始，也不用每次重新解释业务。'],
                fields: fields(
                  ['对应人群与场景', '需要持续写朋友圈、客户故事或产品介绍的老板与个人 IP 创作者'],
                  ['对应优势', '用本人资料与改稿记录写初稿'],
                ),
              }),
            ]),
          ]),
        ],
      },
      {
        index: 6,
        title: '定位分析详情',
        blocks: [
          block('ai-6-1', '竞争比较', [
            group({
              bullets: [
                '通用 AI 工具：上手快，但需要反复粘贴业务背景，初稿容易「像广告」',
                '自己写 / 运营代写：更贴近本人，但耗时、难以稳定输出',
                'AI超级助理（示例）：以本地资料与改稿沉淀为核心，先出初稿再由本人把关',
              ],
            }),
          ]),
          block('ai-6-2', '其他方向', [
            group({
              bullets: [
                '面向内容助理的「改稿原因整理」流程',
                '按业务场景沉淀「客户常见问题 → 内容选题」的示例模板',
              ],
            }),
          ]),
          block('ai-6-3', '薄弱环节', [
            group({
              bullets: [
                '尚未获得真实购买顾虑与退款 / 停用反馈，购买理由需要访谈验证',
                '本地部署和持续训练需要客户投入时间准备好资料',
              ],
            }),
          ]),
          block('ai-6-4', '验证计划', [
            group({
              bullets: [
                '找 3 位目标客户各完成一次从输入素材到修改定稿的演示',
                '记录每次写内容前重复介绍业务的耗时，验证「少重复讲业务」是否有体感',
              ],
            }),
          ]),
        ],
      },
    ],
    unrecognized: [],
  }
}

/* -------------------------------------------------------------------------- */
/* 示例报告：AI超级助理（读取共享样例与产品档案）                               */
/* -------------------------------------------------------------------------- */

function createDemoReportView(): ProductReportView {
  const firstDoc = demoDocs[0]
  return {
    title: demoProduct.name,
    summary: demoCognition.summary,
    meta: [
      { label: '产品类别', value: demoProduct.category },
      { label: '当前阶段', value: '示例定位已整理' },
      { label: '产品价格', value: '29,800 元 / 套（示例）' },
      { label: '交付形式', value: '一台电脑一套，可远程或上门部署' },
    ],
    chapters: [
      {
        index: 1,
        title: '产品与定位',
        blocks: [
          block('demo-1-1', '建议优先采用的产品定位', [
            group({
              paragraphs: [
                `${demoCognition.positioning}。${demoCognition.targetAudience}主打场景：${demoProduct.scenarios.join('、')}。`,
              ],
            }),
          ]),
          block('demo-1-2', '核心客户价值', [
            group({
              paragraphs: [
                '把本人经历和业务资料变成可长期调用的本地 AI 助理，当前聚焦内容创作：给素材和观点就能先出一版初稿，再由本人核对事实、修改措辞。',
              ],
            }),
          ]),
          block('demo-1-3', '可以优先服务哪些人', [], [
            item('demo-person-1', '人群 1：需要持续输出内容的个人 IP 创作者', [
              group({
                fields: fields(
                  ['服务谁', '自己就是内容和业务出口的个人 IP 创作者'],
                  ['何时需要', '每天要发朋友圈、拍短视频或写公众号时'],
                  ['带来什么', '一份像本人语气、可直接修改的初稿'],
                  ['为何选择', '本地部署，用自己的经历、产品和作品当底稿'],
                ),
              }),
            ], '建议优先聚焦'),
          ]),
        ],
      },
      {
        index: 2,
        title: '客户与购买动机',
        blocks: [
          block('demo-2-1', '最值得服务的客户', [], [
            item('demo-customer-1', '自己就是内容出口的企业老板', [
              group({
                fields: fields(
                  ['关键特征', '围绕本人和产品持续输出内容，对语气和口径要求高'],
                  ['当前处境', '自己写费时间，交给同事或用通用 AI 工具又不像本人'],
                  ['购买条件', '想让助理参考本人语气和产品信息先写初稿'],
                ),
              }),
            ]),
          ]),
          block('demo-2-2', '当前不适合的客户', [
            group({ bullets: ['只想买来试试、没时间整理本人资料的用户；需要客户经营、销售跟进或经营分析的客户'] }),
          ]),
          block('demo-2-3', '客户在什么情况下会想买', [
            group({ bullets: ['每天要发朋友圈却没时间写时', '要拍短视频、要写公众号需要初稿时', '改完稿想让它下次更像本人时'] }),
          ]),
          block('demo-2-4', '客户需求如何形成购买理由', [
            group({ paragraphs: ['每次写内容都要把业务重讲一遍 → 需要一台本地部署、能用本人资料先出初稿的 AI 助理。'] }),
          ]),
        ],
      },
      {
        index: 3,
        title: '价值与优势',
        blocks: [
          block('demo-3-1', '最值得主打的产品优势', [], demoProduct.sellingPoints.map((point, index) =>
            item(`demo-edge-${index + 1}`, `优势 ${index + 1}：${point}`, [
              group({
                fields: fields(
                  ['优势表达', point],
                  ['对应人群与场景', '企业老板 / 创业者 / 个人 IP 创作者 / 业务负责人'],
                ),
              }),
            ]),
          )),
          block('demo-3-2', '用户说服逻辑链', [
            group({
              bullets: ['每次都要重讲业务 → 资料放进本地资料库 → 助理参考本人语气出初稿 → 改稿持续更新要求 → 越用越像本人'],
            }),
          ]),
          block('demo-3-3', '有什么独特经验与方法', [
            group({ paragraphs: [firstDoc?.summary ?? '示例资料：本地部署的 AI 超级助理工作台。'] }),
          ]),
        ],
      },
      {
        index: 4,
        title: '信任素材',
        blocks: [
          block('demo-4-1', '可用的信任素材', [], [
            item('demo-trust-1', '交付与费用说明（示例）', [
              group({
                bullets: [
                  '29,800 元/套，一台电脑一套；客户自行承担模型调用费',
                  '交付：已部署的工作台、一套内容创作流程、一套持续训练和优化助理的方法（示例）',
                ],
              }),
            ]),
          ]),
          block('demo-4-2', '需要谨慎使用的内容', [
            group({ bullets: ['不承诺用了 AI 就一定增长、降本、省人、成交；不把后续规划写成已交付'] }),
          ]),
        ],
      },
      {
        index: 5,
        title: '购买与表达',
        blocks: [
          block('demo-5-1', '可以直接调用的核心表达', [], [
            item('demo-core-1', '一句话产品定位', [
              group({ paragraphs: [demoProduct.tagline] }),
            ]),
            item('demo-core-2', '一句话客户价值', [
              group({ paragraphs: ['本地部署、越用越像本人的 AI 超级助理工作台（当前聚焦内容创作）。'] }),
            ]),
            item('demo-core-3', '核心卖点：本地部署，用自己的资料喂出来', [
              group({
                fields: fields(
                  ['卖点表达', demoProduct.sellingPoints[0] ?? '本地部署，一台电脑一套'],
                  ['客户利益', '资料留在自己电脑上，写出来像本人'],
                  ['对应优势', '本地部署 + 个人经历与业务资料当底稿'],
                ),
              }),
            ]),
          ]),
          block('demo-5-2', '产品介绍参考', [], [
            item('demo-intro-1', '30 秒产品介绍', [
              group({
                paragraphs: [
                  'AI超级助理是一款本地部署的 AI 超级助理工作台：包含工作台工具、本地部署与训练指导，帮企业老板、创业者、个人 IP 创作者把本人经历和业务资料变成可长期调用的本地 AI 助理，当前聚焦内容创作。',
                ],
              }),
            ]),
          ]),
          block('demo-5-3', '客户为什么值得买', [], [
            item('demo-reason-1', '购买理由：想写出像本人的内容，又不想每次重讲业务', [
              group({
                paragraphs: ['用个人经历、产品资料、过往作品建本地资料库，按改稿持续更新写作要求。'],
                fields: fields(
                  ['对应人群与场景', '企业老板 / 创业者 / 个人 IP 创作者 / 业务负责人'],
                  ['对应优势', '本地部署与持续更新的写作要求'],
                ),
              }),
            ]),
          ]),
        ],
      },
      {
        index: 6,
        title: '定位分析详情',
        blocks: [
          block('demo-6-1', '竞争比较', [
            group({ bullets: ['自己写：最像本人但费时间', '交给同事或通用 AI 工具：要反复交代业务，初稿不像本人', 'AI超级助理：本地部署，用自己的资料出初稿，按改稿持续更新要求'] }),
          ]),
          block('demo-6-2', '其他方向', [group({ bullets: ['朋友圈与短视频内容场景的延伸表达', '团队协作场景（后续规划示例）'] })]),
          block('demo-6-3', '薄弱环节', [group({ bullets: ['示例中未提供真实销售数据与用户反馈'] })]),
          block('demo-6-4', '验证计划', [group({ bullets: ['用客户实际改稿反馈验证「初稿是否更像本人」与「改稿原因是否留下」'] })]),
        ],
      },
    ],
    unrecognized: [],
  }
}

/* -------------------------------------------------------------------------- */
/* 示例报告：新填写的产品（通用占位，明确标注为示例）                            */
/* -------------------------------------------------------------------------- */

function createGenericReportView(product: ProductRecord): ProductReportView {
  const name = product.name.trim() || '未命名产品'
  const type = product.type.trim() || '待补充类型'
  const usage = product.answers.usage.trim() || '（示例：第 1 题尚未填写）'
  const current = product.answers.current.trim() || '（示例：客户目前的替代方案尚未填写）'
  const purchase = product.answers.purchase.trim() || '（示例：购买前顾虑尚未填写）'
  const delivery = product.answers.delivery.trim() || '（示例：交付标准尚未填写）'
  const specText = product.specs
    .filter((spec) => spec.name.trim() || spec.price.trim())
    .map((spec) => `${spec.name.trim() || '未命名规格'}：${spec.price.trim() || '未填写价格'}`)
    .join('；') || '（示例：规格与价格尚未填写）'
  return {
    title: name,
    summary: `这是根据当前表单内容生成的虚构示例报告：${name}（${type}）。仅用于 UI 预览，不构成真实定位结论。`,
    meta: [
      { label: '产品类别', value: type },
      { label: '当前阶段', value: '示例草稿（本地预览）' },
      { label: '产品价格', value: specText },
      { label: '交付形式', value: delivery },
    ],
    chapters: [
      {
        index: 1,
        title: '产品与定位',
        blocks: [
          block('gen-1-1', '建议优先采用的产品定位', [group({ paragraphs: [usage] })]),
          block('gen-1-2', '核心客户价值', [
            group({ paragraphs: ['示例：把产品提供的内容说清楚，让目标客户一眼知道自己能得到什么。'] }),
          ]),
          block('gen-1-3', '可以优先服务哪些人', [], [
            item('gen-person-1', '人群 1：待访谈确认', [
              group({
                fields: fields(
                  ['服务谁', '待补充（示例）'],
                  ['何时需要', '待补充（示例）'],
                  ['带来什么', usage],
                  ['为何选择', '待补充（示例）'],
                ),
              }),
            ]),
          ]),
        ],
      },
      {
        index: 2,
        title: '客户与购买动机',
        blocks: [
          block('gen-2-1', '最值得服务的客户', [], [
            item('gen-customer-1', '待验证客户', [
              group({ fields: fields(['当前处境', current], ['购买条件', purchase]) }),
            ]),
          ]),
          block('gen-2-2', '当前不适合的客户', [group({ bullets: ['示例：尚未明确，请结合真实情况填写'] })]),
          block('gen-2-3', '客户在什么情况下会想买', [group({ bullets: [current] })]),
          block('gen-2-4', '客户需求如何形成购买理由', [group({ paragraphs: ['示例：待补充真实客户原话后再判断。'] })]),
        ],
      },
      {
        index: 3,
        title: '价值与优势',
        blocks: [
          block('gen-3-1', '最值得主打的产品优势', [], [
            item('gen-edge-1', '优势 1：待验证', [
              group({ fields: fields(['优势表达', '示例：请补充与同类产品相比的具体做法'], ['对应人群与场景', '待补充（示例）']) }),
            ]),
          ]),
          block('gen-3-2', '用户说服逻辑链', [group({ bullets: ['需求 → 替代方案 → 本产品的做法 → 客户得到的结果（示例）'] })]),
          block('gen-3-3', '有什么独特经验与方法', [group({ paragraphs: [delivery] })]),
        ],
      },
      {
        index: 4,
        title: '信任素材',
        blocks: [
          block('gen-4-1', '可用的信任素材', [
            group({
              bullets: [
                `已添加示例资料：${product.attachments.filter((file) => file.status === 'parsed').length} 份`,
                '示例：待补充可公开、可核验的案例或资质说明',
              ],
            }),
          ]),
          block('gen-4-2', '需要谨慎使用的内容', [group({ bullets: ['不得编造客户反馈、数据与效果承诺'] })]),
        ],
      },
      {
        index: 5,
        title: '购买与表达',
        blocks: [
          block('gen-5-1', '可以直接调用的核心表达', [], [
            item('gen-core-1', '一句话产品定位', [group({ paragraphs: [`${name}：${usage}`] })]),
            item('gen-core-2', '一句话客户价值', [group({ paragraphs: ['示例：把交付结果说具体，让客户知道用完能得到什么。'] })]),
            item('gen-core-3', '核心卖点：待验证', [
              group({
                fields: fields(['卖点表达', '示例：待补充'], ['客户利益', '示例：待补充'], ['对应优势', '示例：待补充']),
              }),
            ]),
          ]),
          block('gen-5-2', '产品介绍参考', [], [
            item('gen-intro-1', '30 秒产品介绍', [group({ paragraphs: [`${name}（${type}）——${specText}。${usage}`] })]),
          ]),
          block('gen-5-3', '客户为什么值得买', [], [
            item('gen-reason-1', '购买理由：待验证', [
              group({
                paragraphs: [purchase],
                fields: fields(['对应人群与场景', '待补充（示例）'], ['对应优势', '待补充（示例）']),
              }),
            ]),
          ]),
        ],
      },
      {
        index: 6,
        title: '定位分析详情',
        blocks: [
          block('gen-6-1', '竞争比较', [group({ bullets: [current] })]),
          block('gen-6-2', '其他方向', [group({ bullets: ['示例：尚未分析，可在真实接入后补充'] })]),
          block('gen-6-3', '薄弱环节', [group({ bullets: ['示例：资料越少，报告越只能停留在占位提示'] })]),
          block('gen-6-4', '验证计划', [group({ bullets: ['示例：先找 3 位目标客户做访谈验证'] })]),
        ],
      },
    ],
    unrecognized: [],
  }
}

export function buildReportView(product: ProductRecord): ProductReportView {
  if (product.id === AI_PRODUCT_ID) return createAiReportView()
  if (product.id === DEMO_ID) return createDemoReportView()
  return createGenericReportView(product)
}

function appendGroupMarkdown(lines: string[], current: ReportGroup): void {
  if (current.title) lines.push(`**${current.title}**`, '')
  for (const paragraph of current.paragraphs) lines.push(paragraph, '')
  for (const field of current.fields) lines.push(`- **${field.label}：** ${field.value}`)
  if (current.fields.length > 0) lines.push('')
  for (const bullet of current.bullets) lines.push(`- ${bullet}`)
  if (current.bullets.length > 0) lines.push('')
  for (const quote of current.quotes) lines.push(`> ${quote}`, '')
  for (const table of current.tables) {
    lines.push(`| ${table.headers.join(' | ')} |`)
    lines.push(`| ${table.headers.map(() => '---').join(' | ')} |`)
    for (const row of table.rows) lines.push(`| ${row.join(' | ')} |`)
    lines.push('')
  }
}

const CHINESE_NUMERALS = ['一', '二', '三', '四', '五', '六']

export function buildReportMarkdown(view: ProductReportView): string {
  const lines: string[] = [`# ${view.title}`, '', `> ${view.summary}`, '']
  for (const field of view.meta) lines.push(`- **${field.label}：** ${field.value}`)
  lines.push('')
  for (const chapter of view.chapters) {
    lines.push(`## ${CHINESE_NUMERALS[chapter.index - 1] ?? chapter.index}、${chapter.title}`, '')
    for (const current of chapter.blocks) {
      lines.push(`### ${current.heading}`, '')
      for (const currentGroup of current.groups) appendGroupMarkdown(lines, currentGroup)
      for (const currentItem of current.items) {
        lines.push(`#### ${currentItem.title}${currentItem.tag ? `｜${currentItem.tag}` : ''}`, '')
        for (const currentGroup of currentItem.groups) appendGroupMarkdown(lines, currentGroup)
      }
    }
  }
  if (view.unrecognized.length > 0) {
    lines.push('## 原文未识别的内容', '')
    for (const current of view.unrecognized) lines.push(current.heading || '未命名段落', '')
  }
  return `${lines.join('\n').trim()}\n`
}

function createReportSnapshot(
  product: ProductRecord,
  id: string,
  versionLabel: string,
  createdAtLabel: string,
): ReportSnapshot {
  const view = buildReportView(product)
  return {
    id,
    productId: product.id,
    versionLabel,
    createdAtLabel,
    templateVersion: 'v1',
    status: 'succeeded',
    markdown: buildReportMarkdown(view),
    view,
  }
}

/* -------------------------------------------------------------------------- */
/* 资料校验与生成前诊断                                                          */
/* -------------------------------------------------------------------------- */

export function validateProductFields(product: ProductRecord): ProductFieldErrors {
  const errors: ProductFieldErrors = {}
  if (!product.name.trim()) errors.name = '请填写产品名称'
  if (!product.type.trim()) errors.type = '请选择或填写产品类型'
  const specs = product.specs.filter((spec) => spec.name.trim() || spec.price.trim())
  if (specs.length === 0) {
    errors.specs = '至少填写一行规格与价格'
  } else if (specs.some((spec) => !spec.name.trim() || !spec.price.trim())) {
    errors.specs = '每一行的规格与价格都要填写'
  }
  return errors
}

export function hasFieldErrors(errors: ProductFieldErrors): boolean {
  return Object.keys(errors).length > 0
}

export interface AdequacyCheck {
  id: 'basic' | 'usage' | 'materials'
  label: string
  ok: boolean
  detail: string
}

export interface AdequacyResult {
  status: 'ok' | 'insufficient'
  code?: 'missing-basic' | 'missing-substance'
  reason: string
  checks: AdequacyCheck[]
  filledAnswers: number
  parsedAttachments: number
}

/**
 * 生成前诊断：完全沿用原页的可解释规则，不按字数阈值冒充语义判断。
 * 必填三项齐全，且至少说明了一处「产品提供什么」（第 1 题或可读附件）。
 */
export function checkProductAdequacy(product: ProductRecord): AdequacyResult {
  const basicsOk = !hasFieldErrors(validateProductFields(product))
  const usageOk = Boolean(product.answers.usage.trim())
  const parsedAttachments = product.attachments.filter(
    (file) => file.status === 'parsed' && Boolean(file.text?.trim()),
  ).length
  const filledAnswers = ANSWER_QUESTIONS.filter((question) => product.answers[question.key].trim()).length
  const checks: AdequacyCheck[] = [
    {
      id: 'basic',
      label: '基本信息',
      ok: basicsOk,
      detail: basicsOk ? '名称、类型与规格价格已填写。' : '还缺少产品名称、类型或规格价格。',
    },
    {
      id: 'usage',
      label: '产品提供什么',
      ok: usageOk,
      detail: usageOk ? '第 1 题已说明产品提供的核心内容。' : '第 1 题还没填写：产品具体提供什么。',
    },
    {
      id: 'materials',
      label: '可读示例资料',
      ok: parsedAttachments > 0,
      detail:
        parsedAttachments > 0
          ? `已有 ${parsedAttachments} 份可读取的示例资料。`
          : '还没有可读取的示例资料；可添加示例资料，无需真实上传。',
    },
  ]
  if (!basicsOk) {
    return {
      status: 'insufficient',
      code: 'missing-basic',
      reason: '还缺少产品名称、类型或规格价格，先补齐这三项再开始分析。',
      checks,
      filledAnswers,
      parsedAttachments,
    }
  }
  if (!usageOk && parsedAttachments === 0) {
    return {
      status: 'insufficient',
      code: 'missing-substance',
      reason: '还没有说明这个产品具体提供什么：补充第 1 题，或添加可读取的产品资料。',
      checks,
      filledAnswers,
      parsedAttachments,
    }
  }
  return {
    status: 'ok',
    reason: '资料已满足示例生成条件。',
    checks,
    filledAnswers,
    parsedAttachments,
  }
}

/* -------------------------------------------------------------------------- */
/* 生成阶段与 AI 优化建议（示例）                                               */
/* -------------------------------------------------------------------------- */

export const PRODUCT_POSITION_STAGES = [
  {
    id: 'prepare-context',
    roleName: '准备资料',
    roleTag: '纯算法',
    principle: '合并产品、补充回答与附件正文，先判断资料是否足以说明产品提供什么。',
  },
  {
    id: 'compose-report',
    roleName: '撰写定位报告',
    roleTag: 'AI 生成',
    principle: '按固定方法论与模板生成整篇 Markdown 报告（UI 预览仅展示示例）。',
  },
  {
    id: 'check-structure',
    roleName: '校验结构',
    roleTag: '纯算法',
    principle: '按模板标题层级校验六章与固定栏目，定位缺章与缺栏目。',
  },
  {
    id: 'repair-report',
    roleName: '按模板修复',
    roleTag: 'AI 修复',
    principle: '只在结构不合格时触发，最多一次；只补结构，不改事实与结论（示例）。',
  },
  {
    id: 'finalize',
    roleName: '整理成果',
    roleTag: '纯算法',
    principle: '把最终 Markdown 解析成页面视图模型，失败也保留原文供排查。',
  },
] as const

export type AssistTarget = 'name' | 'type' | 'usage' | 'current' | 'purchase' | 'delivery' | 'specName' | 'specPrice'

export function assistLabel(target: AssistTarget): string {
  switch (target) {
    case 'name':
      return '产品名称'
    case 'type':
      return '产品类型'
    case 'specName':
      return '规格 / 版本 / 套餐'
    case 'specPrice':
      return '价格与收费方式'
    case 'usage':
      return '怎么用？客户最终得到什么？'
    case 'current':
      return '客户现在怎么解决？最不满什么？'
    case 'purchase':
      return '购买前常犹豫什么？有无退款/停用反馈？'
    case 'delivery':
      return '交付到什么算完成？使用前需什么条件？'
  }
}

const FALLBACK_SUGGESTIONS: Record<AssistTarget, string> = {
  name: 'AI超级助理',
  type: '软件 / 工具',
  specName: '一台电脑一套',
  specPrice: '29,800 元 / 套（示例）',
  usage: '客户获得一套可独立操作的内容创作流程：提供当天素材与观点，助理结合产品资料写出初稿，再由客户核对事实和措辞。',
  current: '客户目前多为自己写、交给运营同事写，或使用通用 AI 工具；主要不满是每次都要重复介绍业务、初稿还要大幅修改。',
  purchase: '客户担心部署后不会用、资料是否安全，以及持续使用是否会产生额外费用。（示例）',
  delivery: '可远程或上门部署；现场由客户独立完成一次从输入素材、生成初稿到修改定稿的操作，并演示如何补充资料。（示例）',
}

/** 字段级「AI 优化」只返回确定性的示例建议，不调用模型。 */
export function suggestFieldText(target: AssistTarget, value: string, instruction: string): string {
  const base = value.trim()
  const fallback = FALLBACK_SUGGESTIONS[target]
  const source = base || fallback
  if (instruction === '更简洁') {
    const first = source.split(/[。！？\n]/)[0]?.trim()
    return `${(first || source).slice(0, 48)}。`
  }
  if (instruction === '更具体') {
    return `${source} 示例补充：写明适用对象、具体做法与客户能得到的结果。`
  }
  if (instruction === '更专业') {
    return `${source} 示例调整：按「适用对象 → 具体做法 → 交付结果」的顺序表达，避免空泛形容词。`
  }
  return source
}

/* -------------------------------------------------------------------------- */
/* 根状态与初始样例                                                             */
/* -------------------------------------------------------------------------- */

export type ProductPositionMode = 'input' | 'diagnosis' | 'report' | 'history'

export interface ProductPositionState {
  items: ProductRecord[]
  selectedId: string | null
  mode: ProductPositionMode
  reports: Record<string, ReportSnapshot>
  latestReportId: Record<string, string | null>
  history: Record<string, ProductHistoryEntry[]>
  activeReportId: string | null
  formErrors: ProductFieldErrors
  analysisError: string | null
  saveState: 'idle' | 'saving' | 'saved'
  generating: boolean
  stageIndex: number
  showOriginal: boolean
  samplePickerOpen: boolean
  samplePickIds: string[]
  deleteConfirmId: string | null
  notice: UiPreviewNotice | null
  nextProductSeq: number
  nextSpecSeq: number
  nextAttachmentSeq: number
  nextReportSeq: number
  nextHistorySeq: number
}

function seedHistoryFor(
  productId: string,
  createdAtLabel: string,
  reportId: string | null,
  versionLabel: string,
): ProductHistoryEntry[] {
  if (productId === AI_PRODUCT_ID) {
    return [
      {
        id: 'ai-history-2',
        productId,
        kind: 'report',
        reportId: 'ai-report-v11',
        title: '定位与优势分析报告',
        versionLabel: '示例版本 v1.1',
        createdAtLabel: '2026-12-16 09:30（示例）',
      },
      {
        id: 'ai-history-1',
        productId,
        kind: 'report',
        reportId: 'ai-report-v10',
        title: '定位与优势分析报告',
        versionLabel: '示例版本 v1.0',
        createdAtLabel: '2026-12-12 16:10（示例）',
      },
      {
        id: 'ai-history-fail',
        productId,
        kind: 'failure',
        title: '定位分析（失败示例）',
        versionLabel: '未生成报告',
        createdAtLabel: '2026-12-11 11:05（示例）',
        error: '示例失败：资料解析超时，未生成报告。可保留输入后重试。',
      },
    ]
  }
  if (productId === MISSING_ID) {
    return [
      {
        id: 'missing-history-fail',
        productId,
        kind: 'failure',
        title: '定位分析（失败示例）',
        versionLabel: '未生成报告',
        createdAtLabel: '2026-12-14 10:15（示例）',
        error: '示例失败：还没有说明这个产品具体提供什么。补齐资料后重试。',
      },
    ]
  }
  if (!reportId) return []
  return [
    {
      id: 'demo-history-1',
      productId,
      kind: 'report',
      reportId,
      title: '定位与优势分析报告',
      versionLabel,
      createdAtLabel,
    },
  ]
}

export function createInitialProductPositionState(): ProductPositionState {
  const ai = createAiAssistantProduct()
  const demo = createDemoProductRecord()
  const missing = createMissingProductRecord()
  const aiV10 = createReportSnapshot(ai, 'ai-report-v10', '示例版本 v1.0', '2026-12-12 16:10（示例）')
  const aiV11 = createReportSnapshot(ai, 'ai-report-v11', '示例版本 v1.1', '2026-12-16 09:30（示例）')
  const demoReport = createReportSnapshot(demo, 'demo-report-v10', '示例版本 v1.0', '2026-12-15 14:20（示例）')
  return {
    items: [ai, demo, missing],
    selectedId: AI_PRODUCT_ID,
    mode: 'input',
    reports: { [aiV10.id]: aiV10, [aiV11.id]: aiV11, [demoReport.id]: demoReport },
    latestReportId: { [AI_PRODUCT_ID]: aiV11.id, [DEMO_ID]: demoReport.id, [MISSING_ID]: null },
    history: {
      [AI_PRODUCT_ID]: seedHistoryFor(AI_PRODUCT_ID, '', aiV11.id, ''),
      [DEMO_ID]: seedHistoryFor(DEMO_ID, '2026-12-15 14:20（示例）', demoReport.id, '示例版本 v1.0'),
      [MISSING_ID]: seedHistoryFor(MISSING_ID, '', null, ''),
    },
    activeReportId: null,
    formErrors: {},
    analysisError: null,
    saveState: 'idle',
    generating: false,
    stageIndex: 0,
    showOriginal: false,
    samplePickerOpen: false,
    samplePickIds: [],
    deleteConfirmId: null,
    notice: null,
    nextProductSeq: 1,
    nextSpecSeq: 1,
    nextAttachmentSeq: 1,
    nextReportSeq: 1,
    nextHistorySeq: 1,
  }
}

/* -------------------------------------------------------------------------- */
/* 选择器                                                                      */
/* -------------------------------------------------------------------------- */

export function selectedProduct(state: ProductPositionState): ProductRecord | null {
  return state.items.find((product) => product.id === state.selectedId) ?? null
}

export function latestReportFor(state: ProductPositionState, productId: string): ReportSnapshot | null {
  const reportId = state.latestReportId[productId]
  return reportId ? state.reports[reportId] ?? null : null
}

export function activeReportFor(state: ProductPositionState): ReportSnapshot | null {
  const product = selectedProduct(state)
  if (!product) return null
  const reportId = state.activeReportId ?? state.latestReportId[product.id]
  return reportId ? state.reports[reportId] ?? null : null
}

export function viewingHistoryVersion(state: ProductPositionState): boolean {
  const product = selectedProduct(state)
  if (!product) return false
  return Boolean(state.activeReportId) && state.activeReportId !== state.latestReportId[product.id]
}

export function historyFor(state: ProductPositionState, productId: string): ProductHistoryEntry[] {
  return state.history[productId] ?? []
}

export function statusOfProduct(state: ProductPositionState, productId: string): { text: string; tone: 'empty' | 'running' | 'ready' | 'failed' } {
  if (state.generating && state.selectedId === productId) return { text: '分析中', tone: 'running' }
  if (state.latestReportId[productId]) return { text: '已生成', tone: 'ready' }
  if (historyFor(state, productId).some((entry) => entry.kind === 'failure')) return { text: '上次失败', tone: 'failed' }
  return { text: '待分析', tone: 'empty' }
}

export function latestReportLabel(state: ProductPositionState, productId: string): string {
  return state.latestReportId[productId] ? state.reports[state.latestReportId[productId] as string]?.versionLabel ?? '示例报告' : '暂无报告'
}

/* -------------------------------------------------------------------------- */
/* Reducer                                                                     */
/* -------------------------------------------------------------------------- */

export type ProductPositionAction =
  | { type: 'select-product'; id: string; notice?: UiPreviewNotice }
  | { type: 'create-product' }
  | { type: 'restore-samples' }
  | { type: 'update-product'; patch: Partial<Pick<ProductRecord, 'name' | 'type'>> }
  | { type: 'update-answer'; key: ProductAnswerKey; value: string }
  | { type: 'update-spec'; specId: string; patch: Partial<Pick<ProductSpecRow, 'name' | 'price'>> }
  | { type: 'add-spec' }
  | { type: 'remove-spec'; specId: string }
  | { type: 'save-finish' }
  | { type: 'set-mode'; mode: ProductPositionMode }
  | { type: 'start-analyze' }
  | { type: 'advance-stage' }
  | { type: 'complete-analysis' }
  | { type: 'fail-analysis'; error?: string }
  | { type: 'dismiss-error' }
  | { type: 'open-sample-picker' }
  | { type: 'close-sample-picker' }
  | { type: 'toggle-sample-pick'; id: string }
  | { type: 'confirm-sample-picker' }
  | { type: 'remove-attachment'; id: string }
  | { type: 'request-delete'; id: string }
  | { type: 'cancel-delete' }
  | { type: 'confirm-delete' }
  | { type: 'open-history-entry'; id: string }
  | { type: 'activate-latest-report' }
  | { type: 'clear-history'; productId: string }
  | { type: 'restore-sample-history'; productId: string }
  | { type: 'set-show-original'; open: boolean }
  | { type: 'apply-field-suggestion'; target: AssistTarget; specId?: string; value: string }
  | { type: 'notify'; notice: UiPreviewNotice }
  | { type: 'dismiss-notice' }

function patchSelected(
  state: ProductPositionState,
  updater: (product: ProductRecord) => ProductRecord,
  save = true,
): ProductPositionState {
  const product = selectedProduct(state)
  if (!product) return state
  return {
    ...state,
    items: state.items.map((candidate) => (candidate.id === product.id ? updater(candidate) : candidate)),
    ...(save ? { saveState: 'saving' as const } : {}),
  }
}

function clearError(errors: ProductFieldErrors, key: keyof ProductFieldErrors): ProductFieldErrors {
  if (!errors[key]) return errors
  const next = { ...errors }
  delete next[key]
  return next
}

function omitKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record }
  delete next[key]
  return next
}

function bumpMinorVersion(versionLabel: string | undefined): string {
  if (!versionLabel) return '示例版本 v1.0'
  const matched = /v(\d+)\.(\d+)/.exec(versionLabel)
  if (!matched) return `${versionLabel} · 修订`
  return `示例版本 v${matched[1]}.${Number(matched[2]) + 1}`
}

function displayName(product: ProductRecord): string {
  return product.name.trim() || '未命名产品'
}

export function productPositionReducer(state: ProductPositionState, action: ProductPositionAction): ProductPositionState {
  switch (action.type) {
    case 'select-product': {
      if (action.id === state.selectedId) return state
      const target = state.items.find((product) => product.id === action.id)
      if (!target) return state
      const label = displayName(target)
      return {
        ...state,
        selectedId: target.id,
        mode: state.latestReportId[target.id] ? 'report' : 'input',
        activeReportId: null,
        formErrors: {},
        analysisError: null,
        saveState: 'idle',
        generating: false,
        stageIndex: 0,
        samplePickerOpen: false,
        samplePickIds: [],
        deleteConfirmId: null,
        showOriginal: false,
        notice:
          action.notice ??
          previewNotice('select-product', {
            target: label,
            effect: `已切换到「${label}」的本地示例。`,
          }),
      }
    }
    case 'create-product': {
      const seq = state.nextProductSeq
      const id = `local-product-${seq}`
      const product: ProductRecord = {
        id,
        name: '',
        type: '',
        specs: [{ id: `spec-local-${seq}-1`, name: '', price: '' }],
        answers: { ...EMPTY_ANSWERS },
        attachments: [],
        updatedLabel: '新建草稿（本地预览）',
      }
      return {
        ...state,
        items: [product, ...state.items],
        selectedId: id,
        mode: 'input',
        activeReportId: null,
        formErrors: {},
        analysisError: null,
        saveState: 'saved',
        generating: false,
        stageIndex: 0,
        samplePickerOpen: false,
        samplePickIds: [],
        deleteConfirmId: null,
        nextProductSeq: seq + 1,
        nextSpecSeq: state.nextSpecSeq + 1,
        notice: previewNotice('create-product', {
          target: '未命名产品',
          effect: '已新建本地示例产品，不会写入真实档案。',
        }),
      }
    }
    case 'restore-samples': {
      const fresh = createInitialProductPositionState()
      return {
        ...fresh,
        notice: createPreviewNotice('恢复示例产品', {
          effect: '已恢复全部虚构示例（仅本地预览）。',
        }),
      }
    }
    case 'update-product': {
      const next = patchSelected(state, (product) => ({
        ...product,
        ...(action.patch.name !== undefined ? { name: action.patch.name } : {}),
        ...(action.patch.type !== undefined ? { type: action.patch.type } : {}),
      }))
      let nextErrors = state.formErrors
      if (action.patch.name !== undefined) nextErrors = clearError(nextErrors, 'name')
      if (action.patch.type !== undefined) nextErrors = clearError(nextErrors, 'type')
      return { ...next, formErrors: nextErrors }
    }
    case 'update-answer':
      return patchSelected(state, (product) => ({
        ...product,
        answers: { ...product.answers, [action.key]: action.value },
      }))
    case 'update-spec':
      return {
        ...patchSelected(state, (product) => ({
          ...product,
          specs: product.specs.map((spec) => (spec.id === action.specId ? { ...spec, ...action.patch } : spec)),
        })),
        formErrors: clearError(state.formErrors, 'specs'),
      }
    case 'add-spec': {
      const seq = state.nextSpecSeq
      return {
        ...patchSelected(state, (product) => ({
          ...product,
          specs: [...product.specs, { id: `spec-local-new-${seq}`, name: '', price: '' }],
        })),
        nextSpecSeq: seq + 1,
      }
    }
    case 'remove-spec': {
      const product = selectedProduct(state)
      if (!product) return state
      const remaining = product.specs.filter((spec) => spec.id !== action.specId)
      if (remaining.length === product.specs.length) return state
      if (remaining.length > 0) {
        return patchSelected(state, (current) => ({ ...current, specs: remaining }))
      }
      const seq = state.nextSpecSeq
      return {
        ...patchSelected(state, (current) => ({
          ...current,
          specs: [{ id: `spec-local-new-${seq}`, name: '', price: '' }],
        })),
        nextSpecSeq: seq + 1,
      }
    }
    case 'save-finish':
      return state.saveState === 'saving' ? { ...state, saveState: 'saved' } : state
    case 'set-mode': {
      const product = selectedProduct(state)
      if (!product) return state
      if (action.mode === 'report' && !state.latestReportId[product.id]) return state
      if (action.mode === state.mode && (action.mode !== 'report' || state.activeReportId === null)) return state
      return {
        ...state,
        mode: action.mode,
        ...(action.mode === 'report' ? { activeReportId: null } : {}),
        analysisError: action.mode === 'input' || action.mode === 'diagnosis' ? state.analysisError : null,
      }
    }
    case 'start-analyze': {
      const product = selectedProduct(state)
      if (!product || state.generating) return state
      const label = displayName(product)
      const errors = validateProductFields(product)
      if (hasFieldErrors(errors)) {
        return {
          ...state,
          mode: 'input',
          formErrors: errors,
          analysisError: `还差必填信息：${Object.values(errors).join('；')}。`,
          notice: createPreviewNotice('生成定位分析', {
            target: label,
            effect: '请先补齐必填信息，尚未开始生成。',
          }),
        }
      }
      const adequacy = checkProductAdequacy(product)
      if (adequacy.status === 'insufficient') {
        return {
          ...state,
          mode: 'diagnosis',
          formErrors: {},
          analysisError: adequacy.reason,
          notice: createPreviewNotice('生成前诊断', {
            target: label,
            effect: '资料不足，已停留在诊断步骤。',
          }),
        }
      }
      return {
        ...state,
        generating: true,
        stageIndex: 0,
        mode: 'diagnosis',
        formErrors: {},
        analysisError: null,
        notice: createPreviewNotice('生成定位分析', {
          target: label,
          effect: '正在展示示例分析进度（不调用模型）。',
        }),
      }
    }
    case 'advance-stage': {
      if (!state.generating) return state
      if (state.stageIndex >= PRODUCT_POSITION_STAGES.length - 1) return state
      return { ...state, stageIndex: state.stageIndex + 1 }
    }
    case 'complete-analysis': {
      const product = selectedProduct(state)
      if (!product || !state.generating) return state
      const latest = latestReportFor(state, product.id)
      const reportId = `local-report-${state.nextReportSeq}`
      const versionLabel = bumpMinorVersion(latest?.versionLabel)
      const createdAtLabel = '示例生成 · 刚刚（本地预览）'
      const snapshot = createReportSnapshot(product, reportId, versionLabel, createdAtLabel)
      const entryId = `local-history-${state.nextHistorySeq}`
      const entry: ProductHistoryEntry = {
        id: entryId,
        productId: product.id,
        kind: 'report',
        reportId,
        title: '定位与优势分析报告',
        versionLabel,
        createdAtLabel,
      }
      const label = displayName(product)
      return {
        ...state,
        reports: { ...state.reports, [reportId]: snapshot },
        latestReportId: { ...state.latestReportId, [product.id]: reportId },
        history: { ...state.history, [product.id]: [entry, ...historyFor(state, product.id)] },
        activeReportId: null,
        mode: 'report',
        generating: false,
        stageIndex: 0,
        saveState: 'saved',
        analysisError: null,
        nextReportSeq: state.nextReportSeq + 1,
        nextHistorySeq: state.nextHistorySeq + 1,
        notice: createPreviewNotice('生成定位分析', {
          target: label,
          effect: '已切换到示例定位报告；内容为虚构样例，未调用模型。',
        }),
      }
    }
    case 'fail-analysis': {
      const product = selectedProduct(state)
      if (!product) return state
      const error =
        action.error ?? '示例失败：分析服务没有返回可用结果，已保留输入，可重试或查看失败说明。'
      const entryId = `local-history-${state.nextHistorySeq}`
      const entry: ProductHistoryEntry = {
        id: entryId,
        productId: product.id,
        kind: 'failure',
        title: '定位分析（失败示例）',
        versionLabel: '未生成报告',
        createdAtLabel: '示例失败 · 刚刚（本地预览）',
        error,
      }
      return {
        ...state,
        generating: false,
        stageIndex: 0,
        mode: 'input',
        analysisError: error,
        activeReportId: null,
        history: { ...state.history, [product.id]: [entry, ...historyFor(state, product.id)] },
        nextHistorySeq: state.nextHistorySeq + 1,
        notice: createPreviewNotice('查看失败示例', {
          target: displayName(product),
          effect: '已展示失败状态与错误提示，没有生成报告。',
        }),
      }
    }
    case 'dismiss-error':
      return state.analysisError === null ? state : { ...state, analysisError: null }
    case 'open-sample-picker':
      return {
        ...state,
        samplePickerOpen: true,
        notice: createPreviewNotice('查看示例资料', {
          effect: '仅展示本地虚构资料，不读取真实文件。',
        }),
      }
    case 'close-sample-picker':
      return { ...state, samplePickerOpen: false, samplePickIds: [] }
    case 'toggle-sample-pick': {
      if (!SAMPLE_ATTACHMENTS.some((sample) => sample.id === action.id)) return state
      const picked = state.samplePickIds.includes(action.id)
        ? state.samplePickIds.filter((id) => id !== action.id)
        : [...state.samplePickIds, action.id]
      return { ...state, samplePickIds: picked }
    }
    case 'confirm-sample-picker': {
      const product = selectedProduct(state)
      if (!product) return state
      const existingNames = new Set(product.attachments.map((file) => file.fileName))
      let seq = state.nextAttachmentSeq
      let added = 0
      let skipped = 0
      const created: ProductAttachment[] = []
      for (const sample of SAMPLE_ATTACHMENTS) {
        if (!state.samplePickIds.includes(sample.id)) continue
        if (existingNames.has(sample.fileName)) {
          skipped += 1
          continue
        }
        existingNames.add(sample.fileName)
        created.push({
          id: `att-local-${seq}`,
          fileName: sample.fileName,
          size: 1200 + sample.content.length * 2,
          kind: sample.kind,
          status: sample.unsupported ? 'unsupported' : 'parsed',
          ...(sample.unsupported ? { error: sample.unsupported } : { text: sample.content }),
        })
        seq += 1
        added += 1
      }
      const targetName = displayName(product)
      const effect =
        added > 0
          ? `已加入 ${added} 份示例资料${skipped > 0 ? `，跳过 ${skipped} 份已存在资料` : ''}（未读取真实文件）。`
          : skipped > 0
            ? `所选 ${skipped} 份示例资料已存在，没有重复添加。`
            : '还没有选择示例资料。'
      return {
        ...state,
        items:
          added > 0
            ? state.items.map((candidate) =>
                candidate.id === product.id
                  ? { ...candidate, attachments: [...candidate.attachments, ...created] }
                  : candidate,
              )
            : state.items,
        nextAttachmentSeq: seq,
        saveState: added > 0 ? 'saving' : state.saveState,
        samplePickerOpen: false,
        samplePickIds: [],
        notice: previewNotice('upload-material', { target: targetName, effect }),
      }
    }
    case 'remove-attachment': {
      const product = selectedProduct(state)
      if (!product) return state
      const target = product.attachments.find((file) => file.id === action.id)
      if (!target) return state
      const next = patchSelected(state, (current) => ({
        ...current,
        attachments: current.attachments.filter((file) => file.id !== action.id),
      }))
      return {
        ...next,
        notice: previewNotice('remove-material', {
          target: target.fileName,
          effect: '仅从当前页面的示例资料中移除。',
        }),
      }
    }
    case 'request-delete': {
      if (!state.items.some((product) => product.id === action.id)) return state
      return { ...state, deleteConfirmId: action.id }
    }
    case 'cancel-delete':
      return state.deleteConfirmId === null ? state : { ...state, deleteConfirmId: null }
    case 'confirm-delete': {
      const id = state.deleteConfirmId
      if (!id) return state
      const target = state.items.find((product) => product.id === id)
      if (!target) return { ...state, deleteConfirmId: null }
      const remaining = state.items.filter((product) => product.id !== id)
      const wasSelected = state.selectedId === id
      const nextSelected = wasSelected ? remaining[0] ?? null : selectedProduct(state)
      const nextSelectedId = wasSelected ? nextSelected?.id ?? null : state.selectedId
      const nextMode: ProductPositionMode = wasSelected
        ? nextSelectedId && state.latestReportId[nextSelectedId]
          ? 'report'
          : 'input'
        : state.mode
      const label = displayName(target)
      return {
        ...state,
        items: remaining,
        selectedId: nextSelectedId,
        mode: nextMode,
        activeReportId: wasSelected ? null : state.activeReportId,
        latestReportId: omitKey(state.latestReportId, id),
        history: omitKey(state.history, id),
        formErrors: {},
        analysisError: null,
        generating: false,
        samplePickerOpen: false,
        samplePickIds: [],
        deleteConfirmId: null,
        saveState: 'idle',
        notice: previewNotice('delete-product', {
          target: label,
          effect: nextSelectedId
            ? `已切换到「${displayName(nextSelected as ProductRecord)}」。删除仅影响当前页面的预览，不删除任何真实档案。`
            : '已删除全部示例产品；刷新页面或点「恢复示例产品」可回到初始样例。',
        }),
      }
    }
    case 'open-history-entry': {
      const product = selectedProduct(state)
      if (!product) return state
      const entry = historyFor(state, product.id).find((row) => row.id === action.id)
      if (!entry) return state
      if (entry.kind === 'report' && entry.reportId && state.reports[entry.reportId]) {
        return {
          ...state,
          mode: 'report',
          activeReportId: entry.reportId,
          analysisError: null,
          notice: createPreviewNotice('打开历史报告', {
            target: entry.versionLabel,
            effect: '正在查看示例历史版本，可回到最新版本。',
          }),
        }
      }
      return {
        ...state,
        mode: 'input',
        activeReportId: null,
        analysisError: entry.error ?? '示例失败记录：没有生成报告。',
        notice: createPreviewNotice('查看失败记录', {
          target: entry.title,
          effect: '已把失败说明带回资料页，未生成报告。',
        }),
      }
    }
    case 'activate-latest-report': {
      const product = selectedProduct(state)
      if (!product) return state
      const latestId = state.latestReportId[product.id]
      if (!latestId) return state
      return {
        ...state,
        mode: 'report',
        activeReportId: null,
        notice: createPreviewNotice('回到最新版本', {
          target: state.reports[latestId]?.versionLabel ?? '示例报告',
          effect: '已切回最新示例报告。',
        }),
      }
    }
    case 'clear-history': {
      if (!(state.history[action.productId] ?? []).length) return state
      return {
        ...state,
        history: { ...state.history, [action.productId]: [] },
        notice: createPreviewNotice('清空示例历史', {
          effect: '仅清空当前页面的示例历史，不影响真实数据；可恢复示例历史。',
        }),
      }
    }
    case 'restore-sample-history': {
      const seed = createInitialProductPositionState()
      const restored = seed.history[action.productId] ?? []
      if (restored.length === 0) return state
      return {
        ...state,
        history: { ...state.history, [action.productId]: restored },
        notice: createPreviewNotice('恢复示例历史', {
          effect: '已恢复该产品的虚构示例历史（仅本地预览）。',
        }),
      }
    }
    case 'set-show-original':
      return state.showOriginal === action.open ? state : { ...state, showOriginal: action.open }
    case 'apply-field-suggestion': {
      const product = selectedProduct(state)
      if (!product) return state
      const label = assistLabel(action.target)
      let next: ProductPositionState
      switch (action.target) {
        case 'name':
          next = patchSelected(state, (current) => ({ ...current, name: action.value }))
          next = { ...next, formErrors: clearError(state.formErrors, 'name') }
          break
        case 'type':
          next = patchSelected(state, (current) => ({ ...current, type: action.value }))
          next = { ...next, formErrors: clearError(state.formErrors, 'type') }
          break
        case 'usage':
        case 'current':
        case 'purchase':
        case 'delivery':
          next = patchSelected(state, (current) => ({
            ...current,
            answers: { ...current.answers, [action.target]: action.value },
          }))
          break
        case 'specName':
        case 'specPrice': {
          if (!action.specId) return state
          const specId = action.specId
          const key = action.target === 'specName' ? 'name' : 'price'
          next = patchSelected(state, (current) => ({
            ...current,
            specs: current.specs.map((spec) => (spec.id === specId ? { ...spec, [key]: action.value } : spec)),
          }))
          next = { ...next, formErrors: clearError(state.formErrors, 'specs') }
          break
        }
      }
      return {
        ...next,
        notice: createPreviewNotice('采用 AI 优化建议', {
          target: label,
          effect: '已把示例建议写回本地表单，未调用模型。',
        }),
      }
    }
    case 'notify':
      return { ...state, notice: action.notice }
    case 'dismiss-notice':
      return state.notice === null ? state : { ...state, notice: null }
    default:
      return state
  }
}
