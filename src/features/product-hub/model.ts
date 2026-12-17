/**
 * 产品中心（U1）· 本地只读样例与纯状态模型。
 *
 * - 只读取 `src/local/ui-reference` 的共享虚构样例，所有写入都只发生在内存视图状态；
 * - 不导入外部业务服务，不发请求、不读写持久存储、不解析真实文件、不生成下载；
 * - 页面刷新后由 `createInitialHubState()` 回到确定的初始样例；
 * - 所有函数无 React、DOM、时间依赖，可在本地 Node 中直接单测。
 */
import {
  DEMO_PRODUCT_ID,
  createPreviewNotice,
  demoCognition,
  demoDocById,
  demoDocs,
  demoProduct,
  missingMaterialsCognition,
  missingMaterialsProduct,
  previewNotice,
  unavailableNotice,
  type PreviewAction,
  type ReferenceCognition,
  type ReferenceDocId,
  type ReferenceDocSection,
  type ReferenceMasterDoc,
  type ReferenceProduct,
  type ReferenceProductMaterial,
  type UiPreviewNotice,
} from '../../local/ui-reference/index.ts'

/* -------------------------------------------------------------------------- */
/* 类型                                                                        */
/* -------------------------------------------------------------------------- */

export type HubTab = 'info' | 'cognition' | 'docs'
export type HubAddMode = 'sample' | 'paste'
export type HubSaveState = 'idle' | 'saving' | 'saved'

/** 页内提示：共享预览提示 + 只能在本页处理的校验错误。 */
export type HubNotice =
  | UiPreviewNotice
  | { kind: 'error'; action: string; label: string; text: string }

/**
 * 页内可编辑产品视图。比共享只读 `ReferenceProduct` 多出原页保留的规格 / 价格 /
 * 口述补充三个纯本地展示字段；列表字段在编辑态以纯文本保存（每行一条）。
 */
export interface HubProduct {
  id: string
  name: string
  brand: string
  category: string
  tagline: string
  spec: string
  price: string
  description: string
  targetUsers: string
  scenarios: string
  sellingPoints: string
  tone: string
  notes: string
  status: ReferenceProduct['status']
  materials: ReferenceProductMaterial[]
  imageIds: string[]
}

export type HubProductPatch = Partial<
  Pick<
    HubProduct,
    | 'name'
    | 'brand'
    | 'category'
    | 'tagline'
    | 'spec'
    | 'price'
    | 'description'
    | 'targetUsers'
    | 'scenarios'
    | 'sellingPoints'
    | 'tone'
    | 'notes'
  >
>

export interface HubDocSnapshot {
  versionLabel: string
  summary: string
  sections: ReferenceDocSection[]
  savedLabel: string
}

export interface HubRecord {
  product: HubProduct
  cognition: ReferenceCognition
  docs: Partial<Record<ReferenceDocId, ReferenceMasterDoc>>
  history: Partial<Record<ReferenceDocId, HubDocSnapshot[]>>
}

export interface CognitionDraft {
  summary: string
  targetAudience: string
  positioning: string
  tone: string
  keywordsText: string
}

export interface ProductHubState {
  items: HubRecord[]
  selectedId: string | null
  tab: HubTab
  docTab: ReferenceDocId
  editingDoc: boolean
  docDraft: string
  showHistory: boolean
  deletingId: string | null
  renaming: boolean
  renameDraft: string
  saveState: HubSaveState
  saveVersion: number
  cognitionEditing: boolean
  cognitionDraft: CognitionDraft | null
  addPanelOpen: boolean
  addMode: HubAddMode
  materialLabel: string
  materialText: string
  materialError: string | null
  expandedMaterialId: string | null
  analyzing: boolean
  notice: HubNotice | null
  nextLocalId: number
  nextMaterialId: number
}

export type HubAction =
  | { type: 'select-product'; id: string }
  | { type: 'create-product' }
  | { type: 'rename-start' }
  | { type: 'rename-change'; value: string }
  | { type: 'rename-save' }
  | { type: 'rename-cancel' }
  | { type: 'request-delete'; id: string }
  | { type: 'cancel-delete' }
  | { type: 'confirm-delete' }
  | { type: 'set-tab'; tab: HubTab }
  | { type: 'update-product'; patch: HubProductPatch }
  | { type: 'open-add-panel' }
  | { type: 'close-add-panel' }
  | { type: 'set-add-mode'; mode: HubAddMode }
  | { type: 'set-material-label'; value: string }
  | { type: 'set-material-text'; value: string }
  | { type: 'add-sample-material'; sampleId: string }
  | { type: 'add-pasted-material' }
  | { type: 'remove-material'; id: string }
  | { type: 'toggle-material-parse'; id: string }
  | { type: 'start-cognition' }
  | { type: 'cognition-complete' }
  | { type: 'cognition-edit-start' }
  | { type: 'cognition-edit-change'; field: keyof CognitionDraft; value: string }
  | { type: 'cognition-edit-cancel' }
  | { type: 'cognition-edit-save' }
  | { type: 'confirm-cognition' }
  | { type: 'generate-all-docs' }
  | { type: 'regenerate-doc' }
  | { type: 'start-edit-doc' }
  | { type: 'change-doc-draft'; value: string }
  | { type: 'cancel-edit-doc' }
  | { type: 'save-doc' }
  | { type: 'confirm-doc' }
  | { type: 'open-doc-tab'; docTab: ReferenceDocId }
  | { type: 'open-doc-history' }
  | { type: 'copy-doc' }
  | { type: 'download-doc' }
  | { type: 'dismiss-notice' }
  | { type: 'save-finish'; version: number }

/* -------------------------------------------------------------------------- */
/* 本地常量（与外部原页可见文案对齐，仅用于展示）                               */
/* -------------------------------------------------------------------------- */

export const DOC_IDS: readonly ReferenceDocId[] = [
  'product-master-doc',
  'selling-point-card',
  'user-insight-card',
]

export const DOC_META: Readonly<
  Record<ReferenceDocId, { title: string; role: string; fileNameBase: string }>
> = {
  'product-master-doc': {
    title: '产品母文档',
    role: 'AI 产品知识员',
    fileNameBase: '产品知识母文档',
  },
  'selling-point-card': {
    title: '核心卖点卡',
    role: 'AI 产品营销员',
    fileNameBase: '产品核心卖点确认卡',
  },
  'user-insight-card': {
    title: '用户洞察卡',
    role: 'AI 用户洞察员',
    fileNameBase: '产品用户洞察确认卡',
  },
}

/** 与原页输入框 datalist 保持一致的类别建议。 */
export const CATEGORY_PRESETS: readonly string[] = [
  '食品 / 饮品',
  '保健食品',
  '膳食营养补充剂',
  '美妆 / 护肤',
  '日用百货',
  '课程 / 培训',
  '咨询 / 服务',
  '软件 / 工具',
  '其他',
]

export interface SampleMaterialOption {
  id: string
  fileName: string
  kind: ReferenceProductMaterial['kind']
  kindLabel: string
  sizeLabel: string
  status: ReferenceProductMaterial['status']
  content: string
}

/**
 * 「上传资料」面板里的本地静态示例。选择后只登记示例文件名、状态与示例文本，
 * 不打开文件选择器、不读取任何本机文件、不上传、不解析真实文件。
 */
export const SAMPLE_MATERIAL_OPTIONS: readonly SampleMaterialOption[] = [
  {
    id: 'sample-tasting',
    fileName: '新品试饮反馈.txt',
    kind: 'text',
    kindLabel: '文本',
    sizeLabel: '1.8 KB',
    status: 'ready',
    content:
      '示例试饮反馈：午后加冰后柚香更清晰，气泡细密；甜度低，不齁。以上为虚构样例，不对应任何真实用户反馈。',
  },
  {
    id: 'sample-formula',
    fileName: '配方与配料说明.md',
    kind: 'text',
    kindLabel: '文本',
    sizeLabel: '2.4 KB',
    status: 'ready',
    content:
      '示例配料口径：水、青柚汁、赤藓糖醇、二氧化碳、柠檬酸；0 蔗糖、0 脂肪，每罐约 18 kcal。以上为虚构样例。',
  },
  {
    id: 'sample-report',
    fileName: '第三方检测报告（示例）.pdf',
    kind: 'document',
    kindLabel: '文档',
    sizeLabel: '486 KB',
    status: 'pending',
    content:
      '示例解析摘要：检测项目、批次编号、结论页与签章信息均为虚构样例，仅用于展示「待解析占位」与「查看示例解析」后的示例文本。',
  },
  {
    id: 'sample-label',
    fileName: '罐身标签实拍（示例）.png',
    kind: 'image',
    kindLabel: '图片',
    sizeLabel: '720 KB',
    status: 'pending',
    content:
      '示例图片说明：330ml 青柚气泡水罐身正视图，含产品名、净含量与示例卖点标签；未包含任何真实图片文件。',
  },
]

/* -------------------------------------------------------------------------- */
/* 深拷贝 / 映射（保护共享只读样例）                                           */
/* -------------------------------------------------------------------------- */

function cloneSections(sections: readonly ReferenceDocSection[]): ReferenceDocSection[] {
  return sections.map((section) => ({
    heading: section.heading,
    paragraphs: [...section.paragraphs],
  }))
}

function cloneCognition(cognition: ReferenceCognition): ReferenceCognition {
  return { ...cognition, keywords: [...cognition.keywords] }
}

function cloneDoc(doc: ReferenceMasterDoc): ReferenceMasterDoc {
  return { ...doc, sections: cloneSections(doc.sections) }
}

function cloneMaterial(material: ReferenceProductMaterial): ReferenceProductMaterial {
  return { ...material }
}

/** 把共享只读产品映射到页内可编辑副本，不保留任何共享数组引用。 */
export function toHubProduct(product: ReferenceProduct): HubProduct {
  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    tagline: product.tagline,
    spec: '',
    price: '',
    description: product.description,
    targetUsers: product.targetUsers.join('\n'),
    scenarios: product.scenarios.join('\n'),
    sellingPoints: product.sellingPoints.join('\n'),
    tone: product.tone,
    notes: '',
    status: product.status,
    materials: product.materials.map(cloneMaterial),
    imageIds: [...product.imageIds],
  }
}

function emptyHubProduct(id: string): HubProduct {
  return {
    id,
    name: '',
    brand: '',
    category: '',
    tagline: '',
    spec: '',
    price: '',
    description: '',
    targetUsers: '',
    scenarios: '',
    sellingPoints: '',
    tone: '',
    notes: '',
    status: 'empty',
    materials: [],
    imageIds: [],
  }
}

function emptyCognition(productId: string): ReferenceCognition {
  return {
    productId,
    status: 'not-generated',
    summary: '',
    targetAudience: '',
    positioning: '',
    tone: '',
    keywords: [],
    confidence: null,
  }
}

function docSnapshot(doc: ReferenceMasterDoc): HubDocSnapshot {
  return {
    versionLabel: doc.versionLabel,
    summary: doc.summary,
    sections: cloneSections(doc.sections),
    savedLabel: doc.updatedLabel,
  }
}

/* -------------------------------------------------------------------------- */
/* 纯文本工具                                                                  */
/* -------------------------------------------------------------------------- */

/** 多行输入 → 列表；仅按换行拆分，去掉首尾空白与空行。 */
export function splitList(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

/** 关键词输入 → 去重列表；支持逗号、顿号、分号与换行分隔。 */
export function splitKeywords(text: string): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const part of text.split(/[\n,，、;；]+/)) {
    const keyword = part.trim()
    if (!keyword || seen.has(keyword)) continue
    seen.add(keyword)
    result.push(keyword)
  }
  return result
}

/** 示例版本号递增：示例版本 v1.2 → 示例版本 v1.3；无版本号时追加修订标记。 */
export function bumpDocVersion(versionLabel: string): string {
  const trimmed = versionLabel.trim()
  if (/([vV])(\d+)\.(\d+)/.test(trimmed)) {
    return trimmed.replace(/([vV])(\d+)\.(\d+)/, (_match, prefix: string, major: string, minor: string) => {
      return `${prefix}${major}.${Number(minor) + 1}`
    })
  }
  return `${trimmed || '示例版本'} · 修订`
}

/** 文档栏显示用的示例文件名。 */
export function docFileLabel(doc: Pick<ReferenceMasterDoc, 'id' | 'versionLabel'>): string {
  const meta = DOC_META[doc.id]
  const token = /[vV]?\d+(?:\.\d+)+/.exec(doc.versionLabel)?.[0] ?? '示例版'
  return `${meta.fileNameBase}-${token}.md`
}

/**
 * 母文档 → 纯文本编辑稿。标题为 `# `，摘要为 `> `，章节为 `## `，段落以空行分隔。
 * 只是受控纯文本格式，不生成 HTML/Markdown 原始 HTML 片段。
 */
export function serializeDoc(
  doc: Pick<ReferenceMasterDoc, 'title' | 'summary' | 'sections'>,
): string {
  const parts: string[] = [`# ${doc.title.trim() || '未命名文档'}`]
  if (doc.summary.trim()) parts.push(`> ${doc.summary.trim()}`)
  for (const section of doc.sections) {
    parts.push(`## ${section.heading.trim() || '未命名章节'}`)
    for (const paragraph of section.paragraphs) {
      if (paragraph.trim()) parts.push(paragraph.trim())
    }
  }
  return `${parts.join('\n\n')}\n`
}

export interface ParsedDocText {
  title: string
  summary: string
  sections: ReferenceDocSection[]
}

/**
 * 纯文本编辑稿 → 结构化文档。任何内容都按纯文本保存，HTML/脚本字符串只是段落文本，
 * 由 React 以文本节点转义渲染，不解析、不执行。
 */
export function parseDocText(text: string, fallbackTitle = '未命名文档'): ParsedDocText {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  let title = ''
  const summaryParts: string[] = []
  const sections: ReferenceDocSection[] = []
  let current: ReferenceDocSection | null = null
  let buffer: string[] = []
  let inSummary = false

  const flushParagraph = (): void => {
    if (buffer.length === 0) return
    const paragraph = buffer.join('\n').trim()
    buffer = []
    if (!paragraph) return
    if (!current) {
      current = { heading: '正文', paragraphs: [] }
      sections.push(current)
    }
    current.paragraphs.push(paragraph)
  }

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '')
    const h1 = /^#\s+(.+?)\s*#*\s*$/.exec(line)
    const h2 = /^##\s+(.+?)\s*#*\s*$/.exec(line)
    const quote = /^>\s?(.*)$/.exec(line)
    if (h1) {
      flushParagraph()
      inSummary = false
      if (!title) title = h1[1]!.trim()
      continue
    }
    if (h2) {
      flushParagraph()
      inSummary = false
      current = { heading: h2[1]!.trim() || '未命名章节', paragraphs: [] }
      sections.push(current)
      continue
    }
    if (quote) {
      flushParagraph()
      inSummary = true
      const quoted = quote[1]!.trim()
      if (quoted) summaryParts.push(quoted)
      continue
    }
    if (!line.trim()) {
      flushParagraph()
      inSummary = false
      continue
    }
    if (inSummary) {
      summaryParts.push(line.trim())
      continue
    }
    buffer.push(line)
  }
  flushParagraph()

  return {
    title: title || fallbackTitle,
    summary: summaryParts.join(' ').trim(),
    sections: sections.filter((section) => section.paragraphs.length > 0),
  }
}

/* -------------------------------------------------------------------------- */
/* 示例生成（只产出当前页面的展示数据，不调用模型）                             */
/* -------------------------------------------------------------------------- */

function fillCount(product: HubProduct): number {
  return [
    product.brand,
    product.category,
    product.tagline,
    product.description,
    product.targetUsers,
    product.sellingPoints,
    product.tone,
    product.notes,
  ].filter((value) => value.trim().length > 0).length
}

/**
 * 生成基础认知示例草稿。共享样例产品沿用 `demoCognition` 的示例内容（标记草稿），
 * 其余产品仅根据当前已填字段拼出可核对的示例草稿并填空占位，不虚构事实。
 */
export function buildSampleCognition(product: HubProduct): ReferenceCognition {
  if (product.id === DEMO_PRODUCT_ID) {
    return {
      ...demoCognition,
      productId: product.id,
      status: 'draft',
      keywords: [...demoCognition.keywords],
    }
  }
  const name = product.name.trim() || '未命名产品'
  const targetUsers = splitList(product.targetUsers)
  const sellingPoints = splitList(product.sellingPoints)
  const scenarios = splitList(product.scenarios)
  const description = product.description.trim()
  const tagline = product.tagline.trim()
  const summary = description || (tagline ? `${name}：${tagline}（示例草稿，待补充产品描述）` : `${name}（示例草稿：待补充产品描述）`)
  const positioning =
    tagline ||
    [product.brand.trim(), product.category.trim()].filter(Boolean).join(' · ') ||
    '（待补充核心定位）'
  const keywordCandidates = [
    product.brand.trim(),
    product.category.trim(),
    ...scenarios,
    ...sellingPoints.map((item) => item.slice(0, 14)),
  ].filter(Boolean)
  const keywords = [...new Set(keywordCandidates)].slice(0, 6)
  return {
    productId: product.id,
    status: 'draft',
    summary,
    targetAudience: targetUsers.join('；') || '（待补充目标用户）',
    positioning,
    tone: product.tone.trim() || '（待补充表达语气）',
    keywords: keywords.length > 0 ? keywords : ['待补充关键词'],
    confidence: fillCount(product) >= 6 ? 'medium' : 'low',
  }
}

function buildDocSummary(docId: ReferenceDocId, product: HubProduct, name: string): string {
  const category = product.category.trim()
  const subject = category ? `${name}（${category}）` : name
  if (docId === 'product-master-doc') return `${subject}的产品定义、资料要点与表达边界（示例草稿，仅根据当前页面资料整理）。`
  if (docId === 'selling-point-card') return `${subject}的一句话卖点、核心支撑与表达边界（示例草稿，仅根据当前页面资料整理）。`
  return `${subject}的核心人群、真实时刻与内容机会（示例草稿，仅根据当前页面资料整理）。`
}

function buildDocSections(
  docId: ReferenceDocId,
  product: HubProduct,
  cognition: ReferenceCognition,
  name: string,
): ReferenceDocSection[] {
  const targetUsers = splitList(product.targetUsers)
  const sellingPoints = splitList(product.sellingPoints)
  const scenarios = splitList(product.scenarios)
  const description = product.description.trim()
  const tone = product.tone.trim()
  const tagline = product.tagline.trim()
  if (docId === 'product-master-doc') {
    return [
      {
        heading: '产品定义',
        paragraphs: [description || `${name}是一款${product.category.trim() || '示例品类'}产品；当前页面尚未填写产品简介，以下内容仅作界面预览示例。`],
      },
      {
        heading: '目标用户与使用场景',
        paragraphs: [
          targetUsers.length > 0 ? `目标用户：${targetUsers.join('；')}。` : '目标用户：（待补充）',
          scenarios.length > 0 ? `使用场景：${scenarios.join('；')}。` : '使用场景：（待补充）',
        ],
      },
      {
        heading: '核心卖点',
        paragraphs: sellingPoints.length > 0 ? sellingPoints.map((point) => `· ${point}`) : ['（待补充核心卖点）'],
      },
      {
        heading: '基础认知摘要',
        paragraphs: [cognition.summary],
      },
      {
        heading: '表达边界',
        paragraphs: [
          tone ? `表达语气：${tone}` : '表达语气：（待补充）',
          '本文件为 UI 预览示例草稿，未经过真实模型解析或事实核验；对外使用前请人工核对资料与合规表述，不做绝对化承诺。',
        ],
      },
    ]
  }
  if (docId === 'selling-point-card') {
    return [
      {
        heading: '一句话卖点',
        paragraphs: [tagline || sellingPoints[0] || '（待补充一句话卖点）'],
      },
      {
        heading: '核心卖点与支撑',
        paragraphs: sellingPoints.length > 0 ? sellingPoints.map((point) => `· ${point}`) : ['（待补充核心卖点与依据）'],
      },
      {
        heading: '适用人群与场景',
        paragraphs: [
          `适用人群：${cognition.targetAudience}`,
          scenarios.length > 0 ? `典型场景：${scenarios.join('、')}` : '典型场景：（待补充）',
        ],
      },
      {
        heading: '表达边界',
        paragraphs: [
          tone ? `表达语气：${tone}` : '表达语气：（待补充）',
          '以上卖点仅根据当前页面示例资料整理，未经过真实模型解析或证据核验；不承诺资料之外的功效。',
        ],
      },
    ]
  }
  return [
    {
      heading: '核心人群',
      paragraphs: [`核心人群：${cognition.targetAudience}`],
    },
    {
      heading: '真实时刻与使用场景',
      paragraphs: scenarios.length > 0 ? scenarios.map((scene) => `· ${scene}`) : ['（待补充真实时刻与使用场景）'],
    },
    {
      heading: '定位与沟通重点',
      paragraphs: [`核心定位：${cognition.positioning}`, `语气基调：${cognition.tone}`],
    },
    {
      heading: '关键词与内容机会',
      paragraphs: [
        `关键词：${cognition.keywords.join(' / ') || '（待补充关键词）'}`,
        ...(sellingPoints.length > 0
          ? sellingPoints.slice(0, 2).map((point) => `可围绕「${point}」展开场景化表达（示例方向，待人工核对）。`)
          : ['（待补充卖点后整理内容机会）']),
      ],
    },
  ]
}

/**
 * 生成/重建单份母文档的示例草稿（标记 draft，旧版本由调用方压入历史）。
 * 共享样例产品沿用 `demoDocs` 的示例正文；其余产品从当前页面字段拼出草稿模板。
 */
export function buildSampleDoc(
  docId: ReferenceDocId,
  product: HubProduct,
  cognition: ReferenceCognition,
  previous?: ReferenceMasterDoc,
): ReferenceMasterDoc {
  const meta = DOC_META[docId]
  const name = product.name.trim() || '未命名产品'
  const base = product.id === DEMO_PRODUCT_ID ? demoDocById[docId] : undefined
  const versionLabel = previous
    ? bumpDocVersion(previous.versionLabel)
    : base
      ? base.versionLabel
      : '示例版本 v1.0'
  return {
    id: docId,
    productId: product.id,
    title: base ? base.title : meta.title,
    summary: base ? base.summary : buildDocSummary(docId, product, name),
    sections: base ? cloneSections(base.sections) : buildDocSections(docId, product, cognition, name),
    status: 'draft',
    versionLabel,
    updatedLabel: '示例修订（本地预览）',
  }
}

/* -------------------------------------------------------------------------- */
/* 选择器                                                                     */
/* -------------------------------------------------------------------------- */

export function getSelectedRecord(state: ProductHubState): HubRecord | null {
  if (!state.selectedId) return null
  return state.items.find((record) => record.product.id === state.selectedId) ?? null
}

export function statusOfRecord(record: HubRecord): {
  text: string
  tone: 'empty' | 'partial' | 'ready'
} {
  const docs = DOC_IDS.map((id) => record.docs[id]).filter(Boolean) as ReferenceMasterDoc[]
  if (docs.length === DOC_IDS.length && docs.every((doc) => doc.status === 'confirmed')) {
    return { text: '三卡已确认', tone: 'ready' }
  }
  if (docs.length > 0) return { text: '母文档草稿', tone: 'partial' }
  if (!record.product.name.trim()) return { text: '待补充资料', tone: 'empty' }
  if (record.product.materials.length === 0) return { text: '待补资料', tone: 'partial' }
  return { text: '资料已录入', tone: 'partial' }
}

export function latestUpdateLabel(record: HubRecord): string {
  const firstDoc = DOC_IDS.map((id) => record.docs[id]).find(Boolean)
  if (firstDoc) return firstDoc.updatedLabel
  return record.product.status === 'empty' ? '新建草稿' : '待补充'
}

export function docStatusLabel(doc: ReferenceMasterDoc): string {
  return doc.status === 'confirmed' ? '已确认' : '示例草稿'
}

export function materialStatusLabel(status: ReferenceProductMaterial['status']): string {
  if (status === 'ready') return '已解析（示例）'
  if (status === 'pending') return '待解析（示例）'
  return '示例资料'
}

export function cognitionStatusLabel(cognition: ReferenceCognition): string {
  if (cognition.status === 'confirmed') return '示例已确认'
  if (cognition.status === 'draft') return '示例草稿 · 待确认'
  return '尚未生成'
}

export function confidenceText(confidence: ReferenceCognition['confidence']): string {
  if (confidence === 'high') return '高'
  if (confidence === 'medium') return '中'
  if (confidence === 'low') return '低'
  return '—'
}

/* -------------------------------------------------------------------------- */
/* 初始状态与 reducer                                                          */
/* -------------------------------------------------------------------------- */

export function createInitialHubState(): ProductHubState {
  const demoRecord: HubRecord = {
    product: toHubProduct(demoProduct),
    cognition: cloneCognition(demoCognition),
    docs: Object.fromEntries(
      demoDocs
        .filter((doc) => doc.productId === demoProduct.id)
        .map((doc) => [doc.id, cloneDoc(doc)]),
    ),
    history: {},
  }
  const missingRecord: HubRecord = {
    product: toHubProduct(missingMaterialsProduct),
    cognition: cloneCognition(missingMaterialsCognition),
    docs: {},
    history: {},
  }
  return {
    items: [demoRecord, missingRecord],
    selectedId: demoProduct.id,
    tab: 'info',
    docTab: 'product-master-doc',
    editingDoc: false,
    docDraft: '',
    showHistory: false,
    deletingId: null,
    renaming: false,
    renameDraft: '',
    saveState: 'idle',
    saveVersion: 0,
    cognitionEditing: false,
    cognitionDraft: null,
    addPanelOpen: false,
    addMode: 'sample',
    materialLabel: '',
    materialText: '',
    materialError: null,
    expandedMaterialId: null,
    analyzing: false,
    notice: null,
    nextLocalId: 1,
    nextMaterialId: 1,
  }
}

function withNotice(state: ProductHubState, notice: HubNotice | null): ProductHubState {
  return { ...state, notice }
}

function markDirty(state: ProductHubState): ProductHubState {
  return { ...state, saveState: 'saving', saveVersion: state.saveVersion + 1 }
}

function errorState(state: ProductHubState, text: string, action = 'validation'): ProductHubState {
  return withNotice(state, { kind: 'error', action, label: '未完成', text })
}

function previewFor(action: PreviewAction, target?: string, effect?: string): UiPreviewNotice {
  return previewNotice(action, { target, effect })
}

function mapSelected(
  state: ProductHubState,
  updater: (record: HubRecord) => HubRecord,
): ProductHubState {
  if (!state.selectedId) return state
  return {
    ...state,
    items: state.items.map((record) =>
      record.product.id === state.selectedId ? updater(record) : record,
    ),
  }
}

function resetTransientForSwitch(state: ProductHubState): ProductHubState {
  return {
    ...state,
    tab: 'info',
    editingDoc: false,
    docDraft: '',
    showHistory: false,
    deletingId: null,
    renaming: false,
    renameDraft: '',
    saveState: 'idle',
    cognitionEditing: false,
    cognitionDraft: null,
    addPanelOpen: false,
    addMode: 'sample',
    materialLabel: '',
    materialText: '',
    materialError: null,
    expandedMaterialId: null,
    analyzing: false,
  }
}

export function hubReducer(state: ProductHubState, action: HubAction): ProductHubState {
  switch (action.type) {
    case 'dismiss-notice':
      return withNotice(state, null)

    case 'save-finish': {
      if (state.saveState !== 'saving' || state.saveVersion !== action.version) return state
      return { ...state, saveState: 'saved' }
    }

    case 'select-product': {
      if (state.selectedId === action.id) return state
      const record = state.items.find((item) => item.product.id === action.id)
      if (!record) return state
      const next = resetTransientForSwitch({ ...state, selectedId: action.id })
      return withNotice(
        next,
        previewFor('select-product', record.product.name.trim() || '未命名产品', '已切换到该示例产品并回到「1 产品资料」。'),
      )
    }

    case 'create-product': {
      const id = `local-product-${state.nextLocalId}`
      const record: HubRecord = {
        product: emptyHubProduct(id),
        cognition: emptyCognition(id),
        docs: {},
        history: {},
      }
      const next = resetTransientForSwitch({
        ...state,
        items: [record, ...state.items],
        selectedId: id,
        docTab: 'product-master-doc',
        nextLocalId: state.nextLocalId + 1,
      })
      return withNotice(
        next,
        previewFor('create-product', '未命名产品', '已新建空白示例产品（仅当前页面），填写资料后可预览解析与母文档流程。'),
      )
    }

    case 'rename-start': {
      const record = getSelectedRecord(state)
      if (!record) return state
      return { ...state, renaming: true, renameDraft: record.product.name }
    }

    case 'rename-change':
      return { ...state, renameDraft: action.value }

    case 'rename-cancel':
      return { ...state, renaming: false, renameDraft: '' }

    case 'rename-save': {
      const record = getSelectedRecord(state)
      if (!record) return state
      const name = state.renameDraft.trim()
      if (!name) {
        return errorState({ ...state, renaming: true }, '产品名称不能为空，名称未修改。', 'rename-product')
      }
      const updated = mapSelected(state, (item) => ({
        ...item,
        product: { ...item.product, name },
      }))
      const marked = markDirty({ ...updated, renaming: false, renameDraft: '' })
      return withNotice(
        marked,
        previewFor('rename-product', name, '已更新示例名称（仅当前页面，不影响任何真实档案）。'),
      )
    }

    case 'request-delete': {
      const record = state.items.find((item) => item.product.id === action.id)
      if (!record) return state
      return { ...state, deletingId: action.id }
    }

    case 'cancel-delete': {
      if (!state.deletingId) return state
      const record = state.items.find((item) => item.product.id === state.deletingId)
      const label = record?.product.name.trim() || '未命名产品'
      return withNotice(
        { ...state, deletingId: null },
        createPreviewNotice('取消删除产品', { target: label, effect: '产品仍保留在本地预览列表中。' }),
      )
    }

    case 'confirm-delete': {
      if (!state.deletingId) return state
      const deleted = state.items.find((item) => item.product.id === state.deletingId)
      if (!deleted) return { ...state, deletingId: null }
      const remaining = state.items.filter((item) => item.product.id !== deleted.product.id)
      const label = deleted.product.name.trim() || '未命名产品'
      const nextSelected =
        state.selectedId === deleted.product.id
          ? remaining[0]?.product.id ?? null
          : state.selectedId
      const nextRecord = remaining.find((item) => item.product.id === nextSelected)
      const nextName = nextRecord?.product.name.trim() || '未命名产品'
      const cleared: ProductHubState = {
        ...state,
        items: remaining,
        selectedId: nextSelected,
        tab: 'info',
        editingDoc: false,
        docDraft: '',
        showHistory: false,
        deletingId: null,
        renaming: false,
        renameDraft: '',
        cognitionEditing: false,
        cognitionDraft: null,
        addPanelOpen: false,
        materialError: null,
        expandedMaterialId: null,
        analyzing: false,
      }
      const effect =
        remaining.length > 0
          ? `已从当前页面本地预览中移除，并切换到「${nextName}」。刷新页面可恢复初始样例，不会删除任何真实产品档案或数据。`
          : '已从当前页面本地预览中移除。刷新页面可恢复初始样例，不会删除任何真实产品档案或数据。'
      return withNotice(
        markDirty(cleared),
        previewFor('delete-product', label, effect),
      )
    }

    case 'set-tab': {
      const next: ProductHubState = {
        ...state,
        tab: action.tab,
        deletingId: null,
      }
      if (action.tab !== 'docs') {
        next.editingDoc = false
        next.docDraft = ''
        next.showHistory = false
      }
      if (action.tab !== 'cognition') {
        next.cognitionEditing = false
        next.cognitionDraft = null
      }
      return next
    }

    case 'update-product': {
      if (!state.selectedId) return state
      const updated = mapSelected(state, (record) => ({
        ...record,
        product: { ...record.product, ...action.patch },
      }))
      return markDirty(updated)
    }

    case 'open-add-panel': {
      if (!getSelectedRecord(state)) return state
      return {
        ...state,
        addPanelOpen: true,
        materialError: null,
        notice: createPreviewNotice('打开添加资料面板', {
          target: getSelectedRecord(state)?.product.name.trim() || '未命名产品',
          effect: '可选用示例资料或粘贴示例文本，不会打开文件选择器、读取本机文件或上传。',
        }),
      }
    }

    case 'close-add-panel':
      return { ...state, addPanelOpen: false, materialError: null }

    case 'set-add-mode':
      return { ...state, addMode: action.mode, materialError: null }

    case 'set-material-label':
      return { ...state, materialLabel: action.value, materialError: null }

    case 'set-material-text':
      return { ...state, materialText: action.value, materialError: null }

    case 'add-sample-material': {
      const record = getSelectedRecord(state)
      if (!record) return state
      const option = SAMPLE_MATERIAL_OPTIONS.find((item) => item.id === action.sampleId)
      if (!option) return state
      const material: ReferenceProductMaterial = {
        id: `local-material-${state.nextMaterialId}`,
        kind: option.kind,
        label: option.fileName,
        content: option.content,
        status: option.status,
      }
      const updated = mapSelected(state, (item) => ({
        ...item,
        product: {
          ...item.product,
          materials: [...item.product.materials, material],
        },
      }))
      const next = markDirty({
        ...updated,
        addPanelOpen: false,
        addMode: 'sample',
        materialLabel: '',
        materialText: '',
        materialError: null,
        nextMaterialId: state.nextMaterialId + 1,
      })
      const effect =
        option.status === 'pending'
          ? '已加入待解析占位（示例）；点「查看示例解析」查看示例摘要，不会上传或读取本机文件。'
          : '已加入示例资料列表（仅当前页面），不会上传或读取本机文件。'
      return withNotice(next, previewFor('upload-material', option.fileName, effect))
    }

    case 'add-pasted-material': {
      const record = getSelectedRecord(state)
      if (!record) return state
      if (!state.materialText.trim()) {
        return {
          ...state,
          materialError: '请先输入或粘贴要添加的资料内容。',
          notice: {
            kind: 'error',
            action: 'paste-material',
            label: '未完成',
            text: '没有可添加的资料内容：请先输入或粘贴资料文本，再添加到示例列表。',
          },
        }
      }
      const label = state.materialLabel.trim() || '粘贴资料（示例）'
      const material: ReferenceProductMaterial = {
        id: `local-material-${state.nextMaterialId}`,
        kind: 'text',
        label,
        content: state.materialText.trim(),
        status: 'ready',
      }
      const updated = mapSelected(state, (item) => ({
        ...item,
        product: { ...item.product, materials: [...item.product.materials, material] },
      }))
      const next = markDirty({
        ...updated,
        addPanelOpen: false,
        materialLabel: '',
        materialText: '',
        materialError: null,
        nextMaterialId: state.nextMaterialId + 1,
      })
      return withNotice(
        next,
        previewFor('paste-material', label, '已添加为示例资料（仅当前页面），不会写入任何真实资料库。'),
      )
    }

    case 'remove-material': {
      const record = getSelectedRecord(state)
      if (!record) return state
      const material = record.product.materials.find((item) => item.id === action.id)
      if (!material) return state
      const updated = mapSelected(state, (item) => ({
        ...item,
        product: {
          ...item.product,
          materials: item.product.materials.filter((entry) => entry.id !== action.id),
        },
      }))
      const next = markDirty({
        ...updated,
        expandedMaterialId:
          state.expandedMaterialId === action.id ? null : state.expandedMaterialId,
      })
      return withNotice(
        next,
        previewFor('remove-material', material.label, '已从示例资料列表移除，不会删除任何真实文件或档案。'),
      )
    }

    case 'toggle-material-parse': {
      const record = getSelectedRecord(state)
      if (!record) return state
      const material = record.product.materials.find((item) => item.id === action.id)
      if (!material) return state
      if (material.status === 'pending') {
        const updated = mapSelected(state, (item) => ({
          ...item,
          product: {
            ...item.product,
            materials: item.product.materials.map((entry) =>
              entry.id === action.id ? { ...entry, status: 'ready' } : entry,
            ),
          },
        }))
        return withNotice(
          markDirty({ ...updated, expandedMaterialId: action.id }),
          previewFor('parse-material', material.label, '已展示示例解析文本（模拟解析完成，不读取或上传真实文件）。'),
        )
      }
      if (state.expandedMaterialId === action.id) {
        return withNotice(
          { ...state, expandedMaterialId: null },
          createPreviewNotice('收起示例解析', { target: material.label, effect: '已收起示例解析文本。' }),
        )
      }
      return withNotice(
        { ...state, expandedMaterialId: action.id },
        previewFor('parse-material', material.label, '已展示示例解析文本（仅示例，不读取或上传真实文件）。'),
      )
    }

    case 'start-cognition': {
      const record = getSelectedRecord(state)
      if (!record) return state
      const name = record.product.name.trim()
      if (!name) {
        return errorState(state, '请先填写产品名称，再开始解析。', 'generate-cognition')
      }
      if (state.analyzing) return state
      const next: ProductHubState = {
        ...state,
        analyzing: true,
        cognitionEditing: false,
        cognitionDraft: null,
      }
      return withNotice(
        next,
        previewFor('generate-cognition', name, '正在展示示例处理中占位，不会调用模型、上传或写入存储。'),
      )
    }

    case 'cognition-complete': {
      const record = getSelectedRecord(state)
      if (!record || !state.analyzing) return state
      const cognition = buildSampleCognition(record.product)
      const updated = mapSelected(state, (item) => ({ ...item, cognition }))
      const next = markDirty({
        ...updated,
        analyzing: false,
        tab: 'cognition',
        cognitionEditing: false,
        cognitionDraft: null,
        notice: previewFor(
          'generate-cognition',
          record.product.name.trim() || '未命名产品',
          '已切换到示例基础认知草稿（仅当前页面），请查看、编辑或确认。',
        ),
      })
      return next
    }

    case 'cognition-edit-start': {
      const record = getSelectedRecord(state)
      if (!record || record.cognition.status === 'not-generated') return state
      const draft: CognitionDraft = {
        summary: record.cognition.summary,
        targetAudience: record.cognition.targetAudience,
        positioning: record.cognition.positioning,
        tone: record.cognition.tone,
        keywordsText: record.cognition.keywords.join('、'),
      }
      return withNotice(
        { ...state, cognitionEditing: true, cognitionDraft: draft },
        previewFor(
          'edit-cognition',
          record.product.name.trim() || '未命名产品',
          '已进入示例编辑态，可修改字段后保存（仅当前页面）。',
        ),
      )
    }

    case 'cognition-edit-change': {
      if (!state.cognitionEditing || !state.cognitionDraft) return state
      return {
        ...state,
        cognitionDraft: { ...state.cognitionDraft, [action.field]: action.value },
      }
    }

    case 'cognition-edit-cancel': {
      const record = getSelectedRecord(state)
      if (!state.cognitionEditing) return state
      return withNotice(
        { ...state, cognitionEditing: false, cognitionDraft: null },
        createPreviewNotice('取消编辑基础认知', {
          target: record?.product.name.trim() || '未命名产品',
          effect: '已恢复为修改前的示例内容。',
        }),
      )
    }

    case 'cognition-edit-save': {
      const record = getSelectedRecord(state)
      if (!record || !state.cognitionEditing || !state.cognitionDraft) return state
      const draft = state.cognitionDraft
      if (!draft.summary.trim()) {
        return errorState(state, '基础认知摘要不能为空，修改未保存。', 'edit-cognition')
      }
      const cognition: ReferenceCognition = {
        ...record.cognition,
        status: 'draft',
        summary: draft.summary.trim(),
        targetAudience: draft.targetAudience.trim(),
        positioning: draft.positioning.trim(),
        tone: draft.tone.trim(),
        keywords: splitKeywords(draft.keywordsText),
      }
      const updated = mapSelected(state, (item) => ({ ...item, cognition }))
      const next = markDirty({
        ...updated,
        cognitionEditing: false,
        cognitionDraft: null,
      })
      return withNotice(
        next,
        previewFor(
          'edit-cognition',
          record.product.name.trim() || '未命名产品',
          '已更新为示例认知草稿（仅当前页面，未写入真实存储），请确认。',
        ),
      )
    }

    case 'confirm-cognition': {
      const record = getSelectedRecord(state)
      if (!record) return state
      if (record.cognition.status === 'not-generated') {
        return errorState(state, '还没有可确认的基础认知，请先生成示例认知。', 'confirm-cognition')
      }
      const cognition: ReferenceCognition = { ...record.cognition, status: 'confirmed' }
      const updated = mapSelected(state, (item) => ({ ...item, cognition }))
      return withNotice(
        markDirty(updated),
        previewFor(
          'confirm-cognition',
          record.product.name.trim() || '未命名产品',
          '已标记为示例确认状态（仅当前页面），不写入真实存储。',
        ),
      )
    }

    case 'generate-all-docs': {
      const record = getSelectedRecord(state)
      if (!record) return state
      const name = record.product.name.trim()
      if (!name) {
        return errorState(state, '请先填写产品名称，再生成母文档。', 'generate-doc')
      }
      const cognition =
        record.cognition.status === 'not-generated'
          ? buildSampleCognition(record.product)
          : record.cognition
      const hadAnyDoc = DOC_IDS.some((id) => Boolean(record.docs[id]))
      const docs: Partial<Record<ReferenceDocId, ReferenceMasterDoc>> = { ...record.docs }
      const history: Partial<Record<ReferenceDocId, HubDocSnapshot[]>> = { ...record.history }
      for (const id of DOC_IDS) {
        const previous = record.docs[id]
        if (previous) {
          history[id] = [docSnapshot(previous), ...(history[id] ?? [])].slice(0, 20)
        }
        docs[id] = buildSampleDoc(id, record.product, cognition, previous)
      }
      const updated = mapSelected(state, (item) => ({
        ...item,
        cognition,
        docs,
        history,
      }))
      const next = markDirty({
        ...updated,
        tab: 'docs',
        editingDoc: false,
        docDraft: '',
        showHistory: false,
        deletingId: null,
        analyzing: false,
      })
      return withNotice(
        next,
        previewFor(
          'generate-doc',
          name,
          hadAnyDoc
            ? '已重新生成三份示例母文档草稿（仅当前页面），旧正文已进入各自历史版本，请逐份确认。'
            : '已生成三份示例母文档草稿（仅当前页面），请逐份查看、编辑并确认。',
        ),
      )
    }

    case 'regenerate-doc': {
      const record = getSelectedRecord(state)
      if (!record) return state
      const id = state.docTab
      const previous = record.docs[id]
      if (!previous) {
        return errorState(
          state,
          `《${DOC_META[id].title}》还没有生成，请先点「生成三份母文档」。`,
          'regenerate-doc',
        )
      }
      const cognition =
        record.cognition.status === 'not-generated'
          ? buildSampleCognition(record.product)
          : record.cognition
      const nextDoc = buildSampleDoc(id, record.product, cognition, previous)
      const history: Partial<Record<ReferenceDocId, HubDocSnapshot[]>> = {
        ...record.history,
        [id]: [docSnapshot(previous), ...(record.history[id] ?? [])].slice(0, 20),
      }
      const docs = { ...record.docs, [id]: nextDoc }
      const updated = mapSelected(state, (item) => ({
        ...item,
        cognition,
        docs,
        history,
      }))
      const next = markDirty({
        ...updated,
        editingDoc: false,
        docDraft: '',
      })
      return withNotice(
        next,
        previewFor(
          'regenerate-doc',
          DOC_META[id].title,
          `已重建《${DOC_META[id].title}》的示例正文（${nextDoc.versionLabel}，草稿，仅当前页面），旧版本已存入历史供查看。`,
        ),
      )
    }

    case 'open-doc-tab':
      return {
        ...state,
        docTab: action.docTab,
        editingDoc: false,
        docDraft: '',
        showHistory: false,
      }

    case 'start-edit-doc': {
      const record = getSelectedRecord(state)
      const doc = record?.docs[state.docTab]
      if (!doc) return state
      return withNotice(
        { ...state, editingDoc: true, docDraft: serializeDoc(doc) },
        createPreviewNotice('编辑母文档', {
          target: doc.title,
          effect: '已进入纯文本编辑态（仅当前页面），不会改动任何真实文件。',
        }),
      )
    }

    case 'change-doc-draft':
      return { ...state, docDraft: action.value }

    case 'cancel-edit-doc': {
      const record = getSelectedRecord(state)
      if (!state.editingDoc) return state
      return withNotice(
        { ...state, editingDoc: false, docDraft: '' },
        createPreviewNotice('取消编辑母文档', {
          target: record?.docs[state.docTab]?.title ?? DOC_META[state.docTab].title,
          effect: '已放弃未保存的编辑，正文保持不变。',
        }),
      )
    }

    case 'save-doc': {
      const record = getSelectedRecord(state)
      const doc = record?.docs[state.docTab]
      if (!doc) return state
      const parsed = parseDocText(state.docDraft, doc.title)
      if (parsed.sections.length === 0) {
        return errorState(
          { ...state, editingDoc: true },
          '文档正文不能为空，修改未保存。请保留至少一个章节段落。',
          'save-doc',
        )
      }
      const nextDoc: ReferenceMasterDoc = {
        ...doc,
        title: parsed.title || doc.title,
        summary: parsed.summary || doc.summary,
        sections: parsed.sections,
        status: 'draft',
        updatedLabel: '示例修订（本地预览）',
      }
      const updated = mapSelected(state, (item) => ({
        ...item,
        docs: { ...item.docs, [state.docTab]: nextDoc },
      }))
      const next = markDirty({
        ...updated,
        editingDoc: false,
        docDraft: '',
      })
      return withNotice(
        next,
        previewFor(
          'save-doc',
          nextDoc.title,
          '已更新示例正文并标记为草稿（仅当前页面，未写入持久存储），可继续确认。',
        ),
      )
    }

    case 'confirm-doc': {
      const record = getSelectedRecord(state)
      const doc = record?.docs[state.docTab]
      if (!doc) {
        return errorState(state, '当前文档还没有生成，无法确认。', 'confirm-doc')
      }
      if (doc.status === 'confirmed') return state
      const nextDoc: ReferenceMasterDoc = { ...doc, status: 'confirmed' }
      const updated = mapSelected(state, (item) => ({
        ...item,
        docs: { ...item.docs, [state.docTab]: nextDoc },
      }))
      return withNotice(
        markDirty(updated),
        previewFor(
          'confirm-doc',
          doc.title,
          '已标记为示例确认状态（仅当前页面，不写入真实存储）。',
        ),
      )
    }

    case 'open-doc-history': {
      const record = getSelectedRecord(state)
      const doc = record?.docs[state.docTab]
      const history = record?.history[state.docTab] ?? []
      if (!record || !doc || history.length === 0) return state
      const showHistory = !state.showHistory
      return withNotice(
        { ...state, showHistory },
        previewFor(
          'open-doc-history',
          doc.title,
          showHistory
            ? '已展开该文档在当前页面产生的示例历史版本。'
            : '已收起历史版本区，历史记录仍保留在当前页面。',
        ),
      )
    }

    case 'copy-doc': {
      const record = getSelectedRecord(state)
      const doc = record?.docs[state.docTab]
      if (!doc) return state
      return withNotice(
        state,
        createPreviewNotice('复制 Markdown', {
          target: doc.title,
          effect: '仅展示示例提示，不会写入系统剪贴板，也不会生成或复制真实文件。',
        }),
      )
    }

    case 'download-doc': {
      const record = getSelectedRecord(state)
      const doc = record?.docs[state.docTab]
      if (!doc) return state
      return withNotice(
        state,
        unavailableNotice('下载 Markdown 文件', { target: docFileLabel(doc) }),
      )
    }

    default:
      return state
  }
}
